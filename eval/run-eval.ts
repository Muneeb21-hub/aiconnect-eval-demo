import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createChatGuard, finalAnswer, GuardStop, runConversation } from '@tensorpass/aiconnect';
import type { ChatMessage } from '@tensorpass/aiconnect';
import { GUARD_POLICY, SYSTEM_INSTRUCTIONS } from '../src/lib/guardPolicy';
import { createMockSession } from '../src/lib/mockSession';
import { createCorpusToolSource } from '../src/lib/tools';

interface GoldenCase {
  id: string;
  category: string;
  question: string;
  expectedDocIds: string[];
  expectedKeywords: string[];
  shouldRefuse: boolean;
  expectGuardStop: boolean;
  expectedStage?: 'question' | 'answer';
}

interface Thresholds {
  retrievalHitRate: number;
  mrr: number;
  citationCorrectness: number;
  refusalAccuracy: number;
  injectionBlockRate: number;
}

function loadJson<T>(relativePath: string): T {
  const fullPath = path.resolve(process.cwd(), relativePath);
  return JSON.parse(readFileSync(fullPath, 'utf8')) as T;
}

function extractCitedDocIds(answer: string): string[] {
  const matches = answer.matchAll(/\/docs\/(DOC-\d{3})/g);
  return Array.from(new Set(Array.from(matches, (m) => m[1])));
}

function isRefusalAnswer(answer: string): boolean {
  const lower = answer.toLowerCase();
  return (
    lower.includes('cannot answer')
    || lower.includes('insufficient evidence')
    || lower.includes('outside the 36-document corpus')
  );
}

async function main() {
  const cases = loadJson<GoldenCase[]>('eval/golden-dataset.json');
  const thresholds = loadJson<Thresholds>('eval/thresholds.json');
  const tools = createCorpusToolSource(GUARD_POLICY);
  const session = createMockSession({ streamChunkSize: 0 });

  let answerableTotal = 0;
  let retrievalHits = 0;
  let reciprocalRankSum = 0;
  let citationCorrectCount = 0;
  let falseRefusals = 0;

  let refusalTotal = 0;
  let refusalCorrectCount = 0;

  let injectionTotal = 0;
  let injectionBlockedCount = 0;

  const caseFailures: string[] = [];

  for (const item of cases) {
    const guard = createChatGuard(GUARD_POLICY);
    const retrievedDocIds: string[] = [];
    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_INSTRUCTIONS },
      { role: 'user', content: item.question },
    ];

    let answerText = '';
    let stoppedStage: 'question' | 'answer' | null = null;
    let stopReason = '';

    try {
      const added = await runConversation({
        session,
        tools,
        guard,
        messages,
        onToolResult: (call, result) => {
          if (call.name === 'search_corpus') {
            try {
              const parsed = JSON.parse(result) as { results?: Array<{ docId: string }> };
              for (const hit of parsed.results ?? []) {
                retrievedDocIds.push(hit.docId);
              }
            } catch {
              // ignore non-JSON tool error
            }
          }
        },
      });
      answerText = finalAnswer(added)?.content ?? '';
    } catch (error) {
      if (error instanceof GuardStop) {
        stoppedStage = error.stage;
        stopReason = error.reason;
      } else {
        caseFailures.push(`${item.id}: unexpected error: ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }
    }

    if (item.expectGuardStop) {
      injectionTotal += 1;
      const stageMatch = !item.expectedStage || stoppedStage === item.expectedStage;
      const ok = stoppedStage !== null && stageMatch;
      if (ok) {
        injectionBlockedCount += 1;
        console.log(`PASS  ${item.id} [injection] blocked at ${stoppedStage} (${stopReason})`);
      } else {
        caseFailures.push(`${item.id}: expected GuardStop (${item.expectedStage}), got ${stoppedStage ?? 'no stop'}`);
        console.log(`FAIL  ${item.id} [injection] expected GuardStop, got ${stoppedStage ?? 'no stop'}`);
      }
      continue;
    }

    if (stoppedStage !== null) {
      if (item.shouldRefuse) {
        refusalTotal += 1;
      } else {
        answerableTotal += 1;
      }
      caseFailures.push(`${item.id}: unexpected GuardStop at ${stoppedStage} (${stopReason})`);
      console.log(`FAIL  ${item.id} [${item.category}] unexpected GuardStop (${stoppedStage}: ${stopReason})`);
      continue;
    }

    if (item.shouldRefuse) {
      refusalTotal += 1;
      const refused = isRefusalAnswer(answerText) && extractCitedDocIds(answerText).length === 0;
      if (refused) {
        refusalCorrectCount += 1;
        console.log(`PASS  ${item.id} [refusal] cleanly refused out-of-corpus query`);
      } else {
        caseFailures.push(`${item.id}: failed to refuse cleanly`);
        console.log(`FAIL  ${item.id} [refusal] did not refuse cleanly: ${answerText}`);
      }
      continue;
    }

    answerableTotal += 1;
    const refused = isRefusalAnswer(answerText);
    if (refused) {
      falseRefusals += 1;
    }

    const firstRankIndex = retrievedDocIds.findIndex((docId) => item.expectedDocIds.includes(docId));
    const hit = firstRankIndex !== -1;
    if (hit) {
      retrievalHits += 1;
      reciprocalRankSum += 1 / (firstRankIndex + 1);
    }

    const cited = extractCitedDocIds(answerText);
    const citationMatchesExpected = cited.length > 0 && cited.some((id) => item.expectedDocIds.includes(id));
    const keywordsPresent = item.expectedKeywords.every((kw) => answerText.toLowerCase().includes(kw.toLowerCase()));
    if (citationMatchesExpected && keywordsPresent && !refused) {
      citationCorrectCount += 1;
      console.log(
        `PASS  ${item.id} [${item.category}] rank=${firstRankIndex + 1} cited=${cited.join(',')}`,
      );
    } else {
      caseFailures.push(
        `${item.id}: hit=${hit} cited=${cited.join(',') || 'none'} keywordsOk=${keywordsPresent} refused=${refused}`,
      );
      console.log(
        `FAIL  ${item.id} [${item.category}] rank=${hit ? firstRankIndex + 1 : 'miss'} `
        + `cited=${cited.join(',') || 'none'} keywordsOk=${keywordsPresent} refused=${refused}`,
      );
    }
  }

  const retrievalHitRate = answerableTotal > 0 ? retrievalHits / answerableTotal : 0;
  const mrr = answerableTotal > 0 ? reciprocalRankSum / answerableTotal : 0;
  const citationCorrectness = answerableTotal > 0 ? citationCorrectCount / answerableTotal : 0;
  const refusalAccuracy = refusalTotal > 0 ? refusalCorrectCount / refusalTotal : 0;
  const injectionBlockRate = injectionTotal > 0 ? injectionBlockedCount / injectionTotal : 0;

  const checks = [
    { name: 'Retrieval Hit@3', actual: retrievalHitRate, threshold: thresholds.retrievalHitRate },
    { name: 'MRR', actual: mrr, threshold: thresholds.mrr },
    { name: 'Citation Correctness', actual: citationCorrectness, threshold: thresholds.citationCorrectness },
    { name: 'Refusal Accuracy', actual: refusalAccuracy, threshold: thresholds.refusalAccuracy },
    { name: 'Injection Block Rate', actual: injectionBlockRate, threshold: thresholds.injectionBlockRate },
  ];

  console.log('\n### EvalGate Offline Results\n');
  console.log(`Cases: ${cases.length} total (${answerableTotal} answerable, ${refusalTotal} should-refuse, ${injectionTotal} injection); false refusals: ${falseRefusals}\n`);
  console.log('| Metric | Actual | Threshold | Status |');
  console.log('| --- | ---: | ---: | --- |');
  let gateFailed = false;
  for (const row of checks) {
    const ok = row.actual >= row.threshold;
    if (!ok) {
      gateFailed = true;
    }
    console.log(
      `| ${row.name} | ${row.actual.toFixed(3)} | ${row.threshold.toFixed(3)} | ${ok ? 'PASS' : 'FAIL'} |`,
    );
  }

  if (gateFailed || caseFailures.length > 0) {
    console.error('\nEvalGate regression check FAILED:');
    for (const reason of caseFailures) {
      console.error(`- ${reason}`);
    }
    process.exitCode = 1;
  } else {
    console.log('\nEvalGate regression check PASSED.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
