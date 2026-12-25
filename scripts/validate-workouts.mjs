import assert from "node:assert/strict";
import {
  equipment,
  exercise,
  exercises,
  splitGroups,
  prescription,
  shuffle,
  plans,
  target,
  dateKey,
  loggedSet,
  formatSet,
} from "../app/training.ts";

assert.deepEqual(
  plans.slice(0, 5).map((p) => p.name),
  ["Push Pull Legs", "Upper Lower", "Full Body", "Bro Split", "Minimalist"],
);
assert.equal(splitGroups.filter((g) => plans[g.ids[0]].variant).length, 14);
exercises.forEach((e, i) => assert.equal(e.id, i + 1));
for (const plan of plans) {
  if (plan.variant) assert.ok(Object.keys(plan.sources).length);
  if (plan.blocks) assert.equal(plan.days.length % plan.blocks.length, 0);
  for (const { lifts, fixed } of plan.days) {
    assert.ok(lifts.length);
    for (const lift of lifts) {
      assert.ok(exercise(lift.id));
      assert.ok(
        lift.sets > 0 && (lift.open || lift.min > 0) && lift.max >= lift.min,
      );
      if (lift.targets) assert.equal(lift.targets.length, lift.sets);
    }
    if (fixed) {
      assert.ok(lifts.every((l) => l.pinned));
      assert.deepEqual(shuffle(lifts, equipment), lifts);
      continue;
    }
    assert.ok(lifts.some((l) => !l.pinned));
    const pinned = lifts.map((l) => ({ ...l, pinned: true }));
    assert.deepEqual(shuffle(pinned, equipment), pinned);
    assert.deepEqual(shuffle(lifts, []), lifts);
    const input = [pinned[0], ...lifts.slice(1)];
    for (const gear of [equipment, ...equipment.map((item) => [item])]) {
      const result = shuffle(input, gear);
      assert.equal(result[0], pinned[0]);
      assert.equal(new Set(result.map((l) => l.id)).size, lifts.length);
      result.forEach((lift, i) => {
        const original = input[i];
        assert.deepEqual({ ...lift, id: original.id }, original);
        assert.equal(target(lift.id), target(original.id));
        if (lift.id !== original.id)
          assert.ok(gear.includes(exercise(lift.id).equipment));
      });
    }
  }
}
const variant = (name) => plans.find((p) => p.variant === name).days;
const classic = variant("Classic split");
assert.equal(prescription(classic[0].lifts[0]), "3–4 × 10");
assert.equal(classic[4].lifts.at(-1).id, 333);
assert.deepEqual(
  variant("Barbell routine")[0].lifts.map((l) => l.min),
  [8, 12, 8, 6, 8, 8],
);
assert.deepEqual(variant("Two-day minimalist")[0].lifts[0].targets, [
  "4–6",
  "8–10",
]);
assert.deepEqual(
  variant("Creed")[3]
    .lifts.filter((l) => l.id === 43)
    .map((l) => l.min),
  [15, 10],
);
assert.deepEqual(variant("Creed")[0].lifts[3].targets, [
  "10",
  "9",
  "8",
  "7",
  "6",
  "5",
  "4",
  "3",
  "2",
  "1",
]);
const weeks = variant("Three-week progression");
assert.deepEqual(
  [0, 4, 8].map((i) => prescription(weeks[i].lifts[0])),
  ["4 × 8", "5 × 6", "6 × 5"],
);
assert.ok(
  variant("Muscle-building series").every((day) =>
    day.video?.startsWith("https://www.youtube.com/"),
  ),
);
const push = plans[0].days[0].lifts;
assert.notDeepEqual(shuffle(push, equipment), push);
const partial = { weight: "10", reps: "", done: false, entered: true };
assert.ok(!loggedSet({ weight: "", reps: "", done: false }));
assert.ok(!loggedSet({ ...partial, weight: "" }));
assert.ok(loggedSet(partial));
assert.equal(formatSet(partial, "reps"), "10 kg");
assert.ok(!loggedSet({ reps: "8", weight: "", done: false }));
assert.equal(dateKey(new Date(2026, 0, 1, 0, 1)), "2026-01-01");
console.log(
  "Workout shuffle, pins, equipment, partial sets and calendar checks passed.",
);
