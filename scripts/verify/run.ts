// Verify gate entry point.
//   npm run verify            every step ticked in PLAN.md or with implemented checks;
//                             stubs only get their PLAN row checked
//   npm run verify:step2      one step (also: tsx scripts/verify/run.ts step2 step3)
// Exits non-zero if any criterion FAILs, or if a named step has no checks yet.
import { planSyncOnly, runStep, type StepDefinition } from "./lib/harness";
import { readPlan } from "./lib/plan";
import { installCleanupHandlers, killAll } from "./lib/proc";
import step2 from "./step2";
import step3 from "./step3";
import step4a from "./step4a";
import step4b from "./step4b";
import step5a from "./step5a";
import step5b from "./step5b";
import step6 from "./step6";

const STEPS: StepDefinition[] = [step2, step3, step4a, step4b, step5a, step5b, step6];

/** Steps merged before the gate existed. Their checks live in later steps and `npm run check`. */
const PRE_GATE = new Set(["step1"]);

function selectDefault(plan: ReturnType<typeof readPlan>): StepDefinition[] {
  const ticked = new Set(plan.filter((p) => p.ticked).map((p) => p.id));
  for (const id of ticked) {
    if (STEPS.some((s) => s.id === id)) continue;
    if (PRE_GATE.has(id)) console.log(`${id}: merged before the verify gate, no checks.`);
    else {
      console.error(`${id} is ticked in PLAN.md but has no verify script.`);
      process.exitCode = 1;
    }
  }
  // Ticked steps, plus steps whose checks exist but aren't ticked yet (a branch's own step).
  // Stubs that aren't ticked still get their PLAN row checked.
  return STEPS;
}

async function main() {
  installCleanupHandlers();
  const args = process.argv.slice(2).map((a) => a.toLowerCase());
  const plan = readPlan();
  const ticked = new Set(plan.filter((p) => p.ticked).map((p) => p.id));
  const named = args.length > 0;
  let selected: StepDefinition[];

  if (!named) {
    selected = selectDefault(plan);
    console.log(
      `Verifying ticked or implemented steps: ${
        selected
          .filter((s) => s.implemented || ticked.has(s.id))
          .map((s) => s.id)
          .join(", ") || "none"
      }`,
    );
  } else {
    selected = args.map((id) => {
      const step = STEPS.find((s) => s.id === id);
      if (!step) {
        console.error(`Unknown step "${id}". Known: ${STEPS.map((s) => s.id).join(", ")}`);
        process.exit(2);
      }
      return step;
    });
  }

  const summary: [string, string][] = [];
  for (const step of selected) {
    if (!step.implemented) {
      const sync = planSyncOnly(step);
      // A stub fails when it is asked for by name, when it is ticked, or when it is out of sync.
      const mustRun = named || ticked.has(step.id);
      console.log(
        `\nverify:${step.id}: ${mustRun ? "not implemented yet" : "stub"} (PLAN row: ${sync.ok ? "PASS" : "FAIL"}, ${sync.detail})`,
      );
      if (mustRun)
        console.log(`  The ${step.id} builder writes these checks (criteria are in PLAN.md).`);
      const ok = sync.ok && !mustRun;
      summary.push([
        step.id,
        mustRun ? "NOT IMPLEMENTED" : sync.ok ? "STUB (PLAN in sync)" : "FAIL (PLAN out of sync)",
      ]);
      if (!ok) process.exitCode = 1;
      continue;
    }
    const ok = await runStep(step);
    summary.push([step.id, ok ? "PASS" : "FAIL"]);
    if (!ok) process.exitCode = 1;
  }

  if (summary.length > 1) {
    console.log("\nSummary");
    for (const [id, status] of summary) console.log(`  ${id.padEnd(8)} ${status}`);
  }
}
main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await killAll();
    // Playwright or a keep-alive socket could hold the event loop open.
    process.exit(process.exitCode ?? 0);
  });
