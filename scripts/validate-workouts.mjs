import assert from "node:assert/strict";
import {
  equipment,
  exercise,
  shuffle,
  plans,
  target,
  dateKey,
  loggedSet,
  formatSet,
} from "../app/training.ts";

for (const plan of plans) {
  for (const { lifts } of plan.days) {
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
