import { stubStep } from "./stubs";

// TODO(Step 6): replace this stub with real checks for every criterion below (see step2.ts
// for an API step and step3.ts for a UI step). Until then `npm run verify` only checks that
// this list matches PLAN.md (the PLAN row), and `npm run verify:step6` fails.
export default stubStep("step6", "Integration and end-to-end tests", [
  { id: "S6-01", title: "The buyer test passes" },
  { id: "S6-02", title: "The admin test passes" },
  {
    id: "S6-03",
    title:
      "Both tests pass again on a second run against a freshly re-seeded database (no leftover…",
  },
  { id: "S6-04", title: "No app page imports `lib/mock-data.ts`" },
  {
    id: "S6-05",
    title: "A production build made without `SHOW_STYLEGUIDE=1` serves `/styleguide` as a 404",
  },
  { id: "S6-06", title: "`npm run verify` passes for every earlier step on the same commit" },
]);
