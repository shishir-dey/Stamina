import library from "./exercises.json" with { type: "json" };

import { profileExercises, profilePlans } from "./profiles.ts";

export type Exercise = (typeof library)[number];
export const exercises = [...library, ...profileExercises];
export function exercise(id: number) {
  return exercises[id - 1];
}
const titles: Record<number, string> = {
  2: "Barbell Bench Press",
  4: "Dumbbell Bench Press",
  7: "Pec Deck Fly",
  8: "Cable Fly",
  17: "Machine Chest Press",
  29: "Incline Barbell Press",
  30: "Incline Dumbbell Press",
  33: "Incline Chest Press",
  57: "Lat Pulldown",
  59: "Close-Grip Pulldown",
  71: "Barbell Row",
  73: "Chest-Supported Row",
  83: "Reverse Cable Fly",
  85: "Reverse Pec Deck",
  90: "Seated Cable Row",
  93: "Machine Row",
  103: "Dumbbell Shrug",
  118: "Cable Lateral Raise",
  119: "Dumbbell Lateral Raise",
  121: "Barbell Overhead Press",
  128: "Seated Dumbbell Press",
  129: "Machine Shoulder Press",
  130: "Dumbbell Shoulder Press",
  141: "Dumbbell Curl",
  150: "Hammer Curl",
  157: "Machine Preacher Curl",
  163: "Incline Dumbbell Curl",
  169: "Close-Grip Bench Press",
  180: "Dumbbell Skull Crusher",
  185: "Cable Triceps Extension",
  192: "Triceps Pushdown",
  193: "Rope Pushdown",
  208: "Hack Squat",
  216: "Leg Extension",
  217: "Leg Press",
  233: "Barbell Squat",
  255: "Lying Leg Curl",
  258: "Romanian Deadlift",
  260: "Seated Leg Curl",
  276: "Barbell Hip Thrust",
  295: "Standing Calf Raise",
};
export function title(id: number) {
  return titles[id] || exercise(id).name;
}
export function target(id: number) {
  if ([74, 83, 84, 85, 87, 110].includes(id)) return "Shoulders";
  return exercise(id).muscle;
}
export type Lift = {
  pinned?: boolean;
  minSets?: number;
  targets?: string[];
  note?: string;
  open?: boolean;
  label?: string;
  id: number;
  sets: number;
  min: number;
  max: number;
  rest: number;
  unit: "reps" | "sec" | "min";
};
export type Day = {
  name: string;
  lifts: Lift[];
  back: boolean;
  fixed?: boolean;
  tab?: string;
  note?: string;
  video?: string;
};
export type Plan = {
  name: string;
  days: Day[];
  schedule: string;
  variant?: string;
  blocks?: string[];
  sources?: Record<string, string>;
};
function lift(id: number, sets = 3, min = 8, max = 12, rest = 120): Lift {
  return { id, sets, min, max, rest, unit: "reps" };
}
export function defaults(id: number): Lift {
  if (exercise(id).part === "Cardio" || [379, 390, 391, 413].includes(id))
    return { ...lift(id, 1, 10, 20, 60), unit: "min" };
  if (
    [75, 246, 317, 326, 332, 334, 339, 361, 363, 383, 422, 423, 425].includes(
      id,
    )
  )
    return { ...lift(id, 3, 20, 40, 60), unit: "sec" };
  return lift(id);
}
const heavy = (id: number, sets = 3) => lift(id, sets, 6, 8, 180);
const accessory = (id: number, sets = 3) => lift(id, sets, 10, 15, 90);
const raise = (id: number, sets = 3) => lift(id, sets, 12, 20, 90);
function day(name: string, lifts: Lift[], back = false): Day {
  return { name, lifts, back };
}
export const plans: Plan[] = [
  {
    name: "Push Pull Legs",
    schedule:
      "Train three days, rest one day, then repeat with the B sessions. Take another rest day whenever recovery needs it.",
    days: [
      day("Push A", [
        heavy(2),
        lift(30, 3, 8, 10),
        lift(130),
        raise(119),
        accessory(8, 2),
        accessory(192),
      ]),
      day(
        "Pull A",
        [
          lift(57),
          lift(73),
          accessory(68, 2),
          raise(85),
          accessory(163),
          accessory(150, 2),
        ],
        true,
      ),
      day("Legs A", [
        heavy(233),
        lift(258, 3, 8, 10, 180),
        accessory(216),
        accessory(260),
        raise(295),
        accessory(304),
      ]),
      day("Push B", [
        heavy(121),
        lift(33),
        lift(17),
        raise(118),
        accessory(185),
        accessory(193, 2),
      ]),
      day(
        "Pull B",
        [
          heavy(61),
          lift(90),
          accessory(110),
          accessory(103),
          lift(157),
          accessory(140, 2),
        ],
        true,
      ),
      day(
        "Legs B",
        [
          lift(208, 3, 8, 10, 180),
          lift(276),
          lift(201),
          accessory(255, 4),
          raise(287),
          accessory(319),
        ],
        true,
      ),
    ],
  },
  {
    name: "Upper Lower",
    schedule:
      "Train upper and lower body on consecutive days, rest, then repeat with the B sessions. Rest two days before starting again.",
    days: [
      day("Upper A", [
        heavy(2),
        lift(57),
        lift(30, 2),
        lift(90),
        raise(119),
        accessory(192, 2),
        accessory(141, 2),
      ]),
      day("Lower A", [
        heavy(233),
        lift(258, 3, 8, 10, 180),
        lift(217),
        accessory(260),
        raise(295),
        accessory(304),
      ]),
      day(
        "Upper B",
        [
          heavy(29),
          lift(73),
          lift(129),
          lift(59),
          accessory(8, 2),
          accessory(185, 2),
          accessory(163, 2),
        ],
        true,
      ),
      day(
        "Lower B",
        [
          lift(208, 3, 8, 10, 180),
          lift(276),
          lift(201),
          accessory(255, 4),
          raise(287),
          accessory(319),
        ],
        true,
      ),
    ],
  },
  {
    name: "Full Body",
    schedule:
      "Leave a rest day between sessions. Monday, Wednesday and Friday work well.",
    days: [
      day("Full A", [
        heavy(233),
        heavy(2),
        lift(90),
        accessory(260),
        raise(119),
        accessory(141, 2),
      ]),
      day(
        "Full B",
        [
          lift(258, 3, 8, 10, 180),
          lift(57),
          lift(30),
          lift(201),
          raise(295),
          accessory(192, 2),
        ],
        true,
      ),
      day("Full C", [
        lift(217, 4),
        lift(17, 4),
        lift(73),
        accessory(255),
        lift(129),
        accessory(304),
      ]),
    ],
  },
  {
    name: "Bro Split",
    schedule:
      "Train one focus area each day for five sessions, then rest two days. This split puts most direct work for each area into one session.",
    days: [
      day("Chest", [heavy(2, 4), lift(30), accessory(8), accessory(304)]),
      day(
        "Back",
        [heavy(61), lift(73), lift(57), lift(90), accessory(103)],
        true,
      ),
      day("Legs", [
        heavy(233),
        lift(258, 3, 8, 10, 180),
        lift(217),
        accessory(260),
        accessory(216),
        raise(295, 4),
      ]),
      day("Delts", [
        lift(129),
        raise(118, 4),
        raise(85),
        accessory(110),
        accessory(319),
      ]),
      day("Arms", [
        lift(147),
        lift(169),
        accessory(163),
        accessory(185),
        accessory(150, 2),
        accessory(192, 2),
      ]),
    ],
  },
  {
    name: "Minimalist",
    schedule:
      "Choose two nonconsecutive days. This lower-volume routine is a starting point for busy weeks.",
    days: [
      day("Full A", [
        lift(217),
        lift(4),
        lift(90),
        accessory(260, 2),
        raise(119, 2),
      ]),
      day(
        "Full B",
        [lift(258), lift(30), lift(57), lift(201, 2), accessory(304, 2)],
        true,
      ),
    ],
  },
  // Plan indexes are persisted in edits, active sessions and history. Append only.
  ...profilePlans(defaults),
];
export const splitGroups = Array.from(
  new Set(plans.map((p) => p.name)),
  (name) => ({
    name,
    ids: plans.flatMap((p, i) => (p.name === name ? [i] : [])),
  }),
);
export function planTitle(p: Plan) {
  return p.variant ? p.name + " · " + p.variant : p.name;
}
export function prescription(l: Lift) {
  if (l.label) return l.label;
  if (l.open) return "Open";
  if (l.targets)
    return l.targets.length === 2
      ? l.targets.join(" / ")
      : l.targets[0] + " → " + l.targets.at(-1);
  const sets = l.minSets ? l.minSets + "–" + l.sets : l.sets;
  return sets + " × " + range(l);
}
export function range(lift: Lift) {
  return (
    String(lift.min) +
    (lift.max !== lift.min ? "–" + lift.max : "") +
    (lift.unit === "reps" ? "" : " " + lift.unit)
  );
}
export function time(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
export type SetEntry = {
  weight: string;
  reps: string;
  done: boolean;
  entered?: boolean;
};
// Legacy sessions prefilled unchecked sets with targets, not actual results.
export function loggedSet(s: SetEntry) {
  return s.done || (s.entered && !!(s.weight || s.reps));
}
export type Session = {
  plan: number;
  day: number;
  started: number;
  lifts: Lift[];
  entries: SetEntry[][];
  restEnd: number;
};
export type State = {
  plan: number;
  days: Record<number, number>;
  variants?: Record<string, number>;
  edits: Record<string, Lift[]>;
  active?: Session;
  equipment?: string[];
  history: (Session & { finished: number; date?: string })[];
};
export const storageKey = "stamina.workouts.v1";
export function emptyState(): State {
  return { plan: 0, days: {}, edits: {}, history: [] };
}
// Reject snapshots from incompatible app versions before rendering or saving
// anything back to the account. Optional settings may be absent on older rows.
export function isWorkoutState(value: unknown): value is State {
  const state = value as State | null;
  const map = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  const validLifts = (list: Lift[]) =>
    Array.isArray(list) &&
    list.every(
      (l) =>
        Number.isInteger(l?.id) &&
        exercise(l.id) &&
        Number.isInteger(l.sets) &&
        l.sets > 0,
    );
  const validSession = (s: Session) =>
    !!plans[s?.plan]?.days[s.day] &&
    validLifts(s.lifts) &&
    s.lifts.length > 0 &&
    Array.isArray(s.entries) &&
    s.entries.length === s.lifts.length &&
    s.entries.every((row) => Array.isArray(row) && row.every(map));
  return (
    !!state &&
    Number.isInteger(state.plan) &&
    !!plans[state.plan] &&
    map(state.days) &&
    Object.entries(state.days).every(
      ([plan, day]) =>
        Number.isInteger(day) && !!plans[Number(plan)]?.days[day],
    ) &&
    map(state.edits) &&
    Object.values(state.edits).every(validLifts) &&
    (state.variants === undefined || map(state.variants)) &&
    (state.equipment === undefined ||
      (Array.isArray(state.equipment) &&
        state.equipment.every((e) => typeof e === "string"))) &&
    (!state.active || validSession(state.active)) &&
    Array.isArray(state.history) &&
    state.history.every(validSession)
  );
}
export function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (isWorkoutState(saved)) return saved;
  } catch {
    /* Storage can be unavailable in private mode. */
  }
  return emptyState();
}
export function previous(history: State["history"], id: number) {
  for (const session of history) {
    const index = session.lifts.findIndex((l) => l.id === id);
    if (index >= 0 && session.entries[index].some((s) => s.done))
      return session.entries[index];
  }
}
export const equipment = [...new Set(exercises.map((e) => e.equipment))].sort();

function pattern(id: number) {
  const name = exercise(id).name;
  return [
    /fly|butterfly|crossover/i,
    /press|push ?up/i,
    /row/i,
    /pull ?up|pulldown|chin ?up/i,
    /squat|lunge|leg press/i,
    /deadlift|good morning/i,
    /curl/i,
    /raise/i,
    /extension|pushdown/i,
  ].findIndex((re) => re.test(name));
}

// Keep each slot's training target, prescription and position. Reserve all
// original IDs so an unchanged or pinned lift can never appear twice.
export function shuffle(lifts: Lift[], allowed: string[]) {
  const taken = new Set(lifts.map((l) => l.id));
  const available = exercises.filter((e) => allowed.includes(e.equipment));
  return lifts.map((l) => {
    if (l.pinned) return l;
    const matches = available.filter(
      (e) =>
        !taken.has(e.id) &&
        target(e.id) === target(l.id) &&
        defaults(e.id).unit === l.unit &&
        e.movement === exercise(l.id).movement,
    );
    if (!matches.length) return l;
    const similar = matches.filter((e) => pattern(e.id) === pattern(l.id));
    const pool = similar.length ? similar : matches;
    const { id } = pool[Math.floor(Math.random() * pool.length)];
    taken.add(id);
    return { ...l, id };
  });
}
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function formatSet(s: SetEntry, unit: Lift["unit"]) {
  return (
    [s.weight && s.weight + " kg", s.reps && s.reps + " " + unit]
      .filter(Boolean)
      .join(" × ") || "Done"
  );
}
