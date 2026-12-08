// Verify gate entry point.
//   npm run verify            every step whose PLAN.md checkbox is ticked
//   npm run verify:step2      one step (also: tsx scripts/verify/run.ts step2 step3)
// Exits non-zero if any criterion FAILs, or if a named step has no checks yet.
import { runStep, type StepDefinition } from "./lib/harness";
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

async function main() {
  installCleanupHandlers();
  const args = process.argv.slice(2).map((a) => a.toLowerCase());
  const plan = readPlan();
  let selected: StepDefinition[];

  if (args.length === 0) {
    const ticked = plan.filter((p) => p.ticked).map((p) => p.id);
    selected = [];
    for (const id of ticked) {
      const step = STEPS.find((s) => s.id === id);
      if (step) selected.push(step);
      else if (PRE_GATE.has(id)) console.log(`${id}: merged before the verify gate, no checks.`);
      else {
        console.error(`${id} is ticked in PLAN.md but has no verify script.`);
        process.exitCode = 1;
      }
    }
    console.log(`Verifying ticked steps: ${selected.map((s) => s.id).join(", ") || "none"}`);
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
      console.log(`\nverify:${step.id}: not implemented yet.`);
      console.log(`  The ${step.id} builder writes these checks (criteria are in PLAN.md).`);
      summary.push([step.id, "NOT IMPLEMENTED"]);
      process.exitCode = 1;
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
