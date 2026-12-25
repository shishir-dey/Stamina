import assert from "node:assert/strict";
import { emptyState, plans, isWorkoutState } from "../app/training.ts";
import { createWorkoutSync, mergeChanges } from "../app/workout-sync.ts";

const plan = plans.findIndex((p) => p.variant === "Double split");
const initial = emptyState();
const programme = {
  ...initial,
  plan,
  variants: { [plans[plan].name]: plan },
  days: { [plan]: 7 },
};
const pinned = { ...plans[0].days[0].lifts[0], pinned: true };
const edits = { "0-0": [pinned] };
const active = {
  plan: 0,
  day: 0,
  started: 1,
  restEnd: 0,
  lifts: [pinned],
  entries: [[{ done: true, weight: "20", reps: "7" }]],
};
const history = [{ ...active, finished: 2 }];
const gear = { ...initial, equipment: ["Barbell"], edits, history };
assert.ok(isWorkoutState(initial));
assert.ok(isWorkoutState({ ...programme, edits, active, history }));
for (const invalid of [
  null,
  {},
  { ...initial, days: { 0: 900 } },
  { ...initial, plan: -1 },
  { ...initial, edits: { "0-1": [{}] } },
  { ...initial, active: { ...active, entries: [] } },
])
  assert.ok(!isWorkoutState(invalid));

let row = null;
let beforeRead, beforeSave, afterSave;
const store = {
  async load(unless) {
    const current = structuredClone(row);
    await beforeRead?.();
    return current?.revision === unless ? null : current;
  },
  async save(next, expected) {
    await beforeSave?.();
    if (row?.revision !== expected) return false;
    row = JSON.parse(JSON.stringify(next));
    await afterSave?.();
    return true;
  },
};
function device() {
  const view = { data: null, status: null, paused: false };
  view.sync = createWorkoutSync(
    store,
    (d) => (view.data = d),
    (s) => (view.status = s),
    () => view.paused,
  );
  view.edit = (next) => {
    view.data = next;
    return view.sync.change(next);
  };
  return view;
}
const a = device(),
  b = device();
await Promise.all([a.sync.refresh(), b.sync.refresh()]);
assert.deepEqual(a.data, initial);
await a.edit(programme);
await b.edit(gear); // stale insert, different settings
await a.sync.refresh();
assert.deepEqual(a.data, { ...gear, ...programme, edits, history });
assert.deepEqual(a.data, JSON.parse(JSON.stringify(b.data)));
assert.equal(a.status, "ready");
await a.edit({ ...a.data, active });
b.paused = true;
await b.sync.refresh();
assert.equal(b.data.active, undefined);
b.paused = false;
await b.sync.refresh();
assert.deepEqual(b.data.active, active);

// A slow refresh must never undo an edit, even after its save has completed.
let release;
beforeRead = () =>
  new Promise((resolve) => {
    release = resolve;
  });
const stale = b.sync.refresh();
beforeRead = null;
await b.edit({ ...b.data, equipment: ["Machine"] });
release();
await stale;
assert.deepEqual(b.data.equipment, ["Machine"]);
assert.equal(b.status, "ready");

// Rapid input is coalesced. Reconnecting retries only the newest pending value.
beforeSave = () =>
  new Promise((resolve) => {
    release = resolve;
  });
const save = b.edit({ ...b.data, days: { [plan]: 1 } });
await b.edit({ ...b.data, days: { [plan]: 2 } });
beforeSave = null;
release();
await save;
assert.equal(row.data.days[plan], 2);
beforeSave = () => {
  throw Error("offline");
};
await b.edit({ ...b.data, days: { [plan]: 3 } });
assert.equal(b.status, "saveError");
beforeSave = null;
await b.sync.refresh();
assert.equal(row.data.days[plan], 3);
afterSave = () => {
  throw Error("lost response");
};
await b.edit({ ...b.data, days: { [plan]: 4 } });
afterSave = null;
await b.edit({ ...b.data, days: { [plan]: 5 } });
assert.equal(row.data.days[plan], 5);
assert.equal(b.status, "ready");

// A day reset must survive an unrelated edit made elsewhere.
assert.deepEqual(
  mergeChanges(
    gear,
    { ...gear, edits: {} },
    { ...gear, edits: { ...edits, "0-1": [pinned] } },
  ).edits,
  { "0-1": [pinned] },
);
await a.sync.refresh();
await a.edit({ ...a.data, days: { [plan]: 6 } });
await b.edit({ ...b.data, days: { [plan]: 7 } });
assert.equal(b.status, "settingsConflict");
assert.equal(row.data.days[plan], 6);
await b.sync.resolve("local");
assert.equal(b.status, "ready");
assert.equal(row.data.days[plan], 7);
await a.edit({ ...a.data, days: { [plan]: 8 }, equipment: ["Cable"] });
assert.equal(a.status, "settingsConflict");
await a.sync.resolve("remote");
assert.equal(row.data.days[plan], 7);
assert.deepEqual(row.data.equipment, ["Cable"]);
await a.edit({ ...a.data, active: undefined });
await b.edit({ ...b.data, active: { ...active, restEnd: 123 } });
assert.equal(b.status, "conflict");
await b.sync.resolve("local");
assert.equal(row.data.active, undefined);
const c = device();
beforeRead = () =>
  new Promise((resolve) => {
    release = resolve;
  });
const loading = c.sync.refresh();
c.sync.stop();
release();
await loading;
assert.equal(c.data, null);
console.log(
  "Settings, profile sessions, pins, concurrent saves, retries and account isolation passed.",
);
