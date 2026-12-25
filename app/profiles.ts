import type { Day, Exercise, Lift, Plan } from "./training";
import sources from "./profile-sources.json" with { type: "json" };

// The workbook ends at 413. Keep IDs stable for saved workouts and history.
function extra(
  id: number,
  name: string,
  muscle: string,
  equipment: string,
  movement: string,
): Exercise {
  return {
    id,
    name,
    muscle,
    equipment,
    movement,
    part: muscle,
    secondary: "",
    media: "",
  };
}
export const profileExercises = [
  extra(414, "Barbell Pullover", "Chest", "Barbell", "Push"),
  extra(415, "Band Triceps Pushdown", "Triceps", "Resistance Band", "Push"),
  extra(416, "Single-Leg Hip Extension", "Glutes", "Bodyweight", "Legs"),
  extra(417, "Swiss-Ball Leg Curl", "Hamstrings", "Other", "Legs"),
  extra(418, "Sprinter Sit-Up", "Abdominals", "Bodyweight", "Core"),
  extra(419, "Dive-Bomber Push-Up", "Chest", "Bodyweight", "Push"),
  extra(420, "Kneeling Lat Pulldown", "Lats", "Cable", "Pull"),
  extra(421, "Towel Pulldown", "Lats", "Other", "Pull"),
  extra(422, "Sled Pull", "Full Body", "Other", "Full Body"),
  extra(423, "Sled Drag", "Full Body", "Other", "Full Body"),
  extra(
    424,
    "Banded Romanian Deadlift",
    "Hamstrings",
    "Resistance Band",
    "Legs",
  ),
  extra(425, "Oblique Hold", "Abdominals", "Bodyweight", "Core"),
  extra(426, "Neutral-Grip Pulldown", "Lats", "Cable", "Pull"),
  extra(427, "Seated Dumbbell Curl", "Biceps", "Dumbbell", "Pull"),
  extra(428, "High-Incline Smith Press", "Chest", "Smith Machine", "Push"),
  extra(429, "Single-Arm Low Row", "Upper Back", "Machine", "Pull"),
  extra(430, "Alternating Dumbbell Curl", "Biceps", "Dumbbell", "Pull"),
  extra(431, "Alternating Hammer Curl", "Biceps", "Dumbbell", "Pull"),
  extra(432, "Overhead Cable Triceps Extension", "Triceps", "Cable", "Push"),
];

// Ranged prescriptions provide space to log up to the upper bound.
function work(
  id: number,
  sets: number | [number, number],
  min: number,
  max = min,
  note?: string,
): Lift {
  return {
    id,
    sets: typeof sets === "number" ? sets : sets[1],
    minSets: typeof sets === "number" ? undefined : sets[0],
    min,
    max,
    unit: "reps",
    rest: 0,
    note,
  };
}
function timed(id: number, sets: number, seconds: number, note: string): Lift {
  return { ...work(id, sets, seconds, seconds, note), unit: "sec" };
}
function open(id: number, note?: string): Lift {
  return {
    ...work(id, 1, 0, 0, note),
    open: true,
    unit: [383, 422, 423].includes(id) ? "sec" : "reps",
  };
}
function fixed(name: string, lifts: Lift[], back = false, note?: string): Day {
  return {
    name,
    back,
    note,
    fixed: true,
    lifts: lifts.map((l) => ({ ...l, pinned: true })),
  };
}
function plan(
  name: keyof typeof sources,
  variant: string,
  schedule: string,
  days: Day[],
  blocks?: string[],
  tabs?: string[],
): Plan {
  const size = days.length / (blocks?.length ?? 1);
  const sessions = days.map((d, i) => {
    const weekday = d.name.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w+ · /)?.[1];
    const slot = i % size;
    return { ...d, tab: tabs?.[slot] ?? weekday ?? "Day " + (slot + 1) };
  });
  return {
    name,
    variant,
    schedule,
    days: sessions,
    blocks,
    sources: sources[name],
  };
}

const arnold = "Arnold Schwarzenegger";
const ronnie = "Ronnie Coleman";
const jeff = "Jeff Nippard";
const jeremy = "Jeremy Ethier";
const patty = "LeanBeefPatty";
const cavill = "Henry Cavill";
const jay = "Jay Cutler";
const dwayne = "Dwayne Johnson";
const classic = (ids: number[], abs = 307) => [
  ...ids.map((id) =>
    work(
      id,
      [3, 4],
      10,
      10,
      id === 184 ? "Standing barbell triceps extension." : undefined,
    ),
  ),
  work(abs, 5, 25),
];
const lee = [
  work(357, 2, 8),
  work(233, 2, 12),
  work(414, 2, 8),
  work(2, 2, 6),
  work(254, 2, 8),
  work(139, 2, 8),
];
const drop = "Drop the weight by 30–40% and continue after the working set.";
const topSet = (id: number): Lift => ({
  ...work(id, 2, 4, 10, "Start heavier, then lighten the second set."),
  targets: ["4–6", "8–10"],
});
const fullA = fixed("Full body A", [
  topSet(4),
  work(259, 2, 8, 10, "Lower under control."),
  work(57, 2, 10, 12, "Overhand on set one, close underhand on set two."),
  work(203, 1, 8, 10, "Per leg, one side at a time."),
  work(432, 1, 12, 15, drop),
  work(120, 1, 12, 15, drop),
  work(286, 1, 12, 15, "Use the leg press. " + drop),
]);
const fullB = [
  topSet(208),
  work(428, 2, 10, 12, "Alternate with T-bar rows."),
  work(95, 2, 10, 12, "Alternate with the Smith press."),
  work(260, 1, 10, 12, drop),
  work(
    147,
    1,
    12,
    15,
    "Keep the weight. Rest 3–4 seconds between groups of four until you can’t complete four.",
  ),
  work(304, 1, 12, 15, "Kneel and finish with two successive drops in weight."),
];
function descending(id: number, end = 1): Lift {
  return {
    ...work(id, 11 - end, end, 10, "Reduce the target by one rep each set."),
    targets: Array.from({ length: 11 - end }, (_, i) => String(10 - i)),
  };
}
const run: Lift = {
  ...open(403, "Start with a moderate one-mile run (about 1.6 km)."),
  unit: "min",
  label: "1 mile",
};
const creed = [
  fixed("Chest, back & arms", [
    run,
    work(30, 3, 12),
    work(13, 3, 12),
    descending(43),
    work(190, 3, 15),
    work(415, 2, 20),
    descending(168),
  ]),
  fixed(
    "Biceps, triceps & lats",
    [run, ...[76, 426, 71, 430, 139, 150].map((id) => work(id, 3, 12))],
    true,
  ),
  fixed("Legs & abs", [
    run,
    timed(221, 3, 30, "Per leg."),
    work(416, 3, 15, 15, "Per leg."),
    work(417, 3, 12),
    work(258, 3, 12),
    descending(234),
    ...[307, 330, 333, 343, 418].map((id) =>
      work(
        id,
        3,
        25,
        25,
        "Abs circuit. Complete all five movements once per round for three rounds.",
      ),
    ),
  ]),
  fixed(
    "Chest, arms & abs",
    [
      run,
      descending(4, 6),
      work(43, 5, 15),
      descending(13, 6),
      work(43, 5, 10),
      work(141, 4, 12),
      work(190, 4, 15),
      work(168, 4, 20),
    ],
    false,
    "Finish with 25 reps per abdominal exercise. The movements aren’t specified.",
  ),
];
function tennyson(week: number): Day[] {
  const first = (id: number) => work(id, [4, 5, 6][week], [8, 6, 5][week]);
  const second = (id: number) => work(id, 4, [12, 10, 8][week]);
  const session = (name: string, lifts: Lift[], back = false) =>
    fixed("Week " + (week + 1) + " · " + name, lifts, back);
  return [
    session("Chest, back & biceps A", [
      first(2),
      second(82),
      second(30),
      work(57, 3, 12, 15),
      work(90, 3, 12, 15),
      work(139, 4, 8, 10, "Barbell or dumbbells."),
    ]),
    session("Shoulders, legs & triceps A", [
      first(233),
      second(128),
      second(258),
      work(119, 4, 12, 15),
      work(231, 3, 10, 10, "Per leg. Pair with reverse pec deck."),
      work(85, 3, 20, 20, "Pair with split squats."),
      work(180, 4, 10, 12),
    ]),
    session(
      "Chest, back & biceps B",
      [
        first(61),
        second(29),
        second(73),
        second(11),
        work(17, 3, 12, 15, "Machine press or fly."),
        work(163, 4, 12, 15),
      ],
      true,
    ),
    session("Shoulders, legs & triceps B", [
      first(121),
      second(252),
      work(119, 4, 10, 12),
      work(217, 4, 12, 15),
      work(255, 3, 12, 15),
      work(192, 4, 12, 15),
    ]),
  ];
}

export function profilePlans(defaults: (id: number) => Lift): Plan[] {
  // These sessions supply a focus only. The app's starting exercises remain editable.
  const suggest = (
    name: string,
    ids: number[],
    back = false,
    note?: string,
  ): Day => ({ name, back, note, lifts: ids.map(defaults) });
  const chest = [2, 30, 8],
    back = [61, 71, 90, 57],
    arms = [139, 150, 169, 192],
    shoulders = [121, 119, 85];
  const legs = [233, 258, 217, 260, 295],
    upper = [2, 57, 30, 90, 119, 192, 141],
    lower = [233, 258, 217, 260, 295, 304];
  const push = [2, 30, 130, 119, 8, 192],
    pull = [57, 73, 68, 85, 163, 150];
  const upperB = [29, 73, 129, 59, 8, 185, 163],
    lowerB = [208, 276, 201, 255, 287, 319];
  const ronnieBack = [61, 71, 90, 139, 150],
    ronnieChest = [2, 30, 13, 169, 192];
  const classicDays = () => [
    fixed("Chest & back", classic([2, 29, 41, 48, 71, 249])),
    fixed(
      "Shoulders & arms",
      classic([357, 119, 106, 135, 139, 427, 169, 184, 195, 196], 333),
    ),
    fixed("Legs & lower back", classic([233, 219, 255, 264, 254, 295]), true),
  ];
  const core = [307, 330, 333];
  const rotations = ["A", "B"].flatMap((v, i) => [
    suggest("Pull " + v, i ? [61, 90, 110, 103, 157, 140] : pull, true),
    suggest("Push " + v, i ? [121, 33, 17, 118, 185, 193] : push),
    suggest("Legs " + v, i ? lowerB : legs),
    suggest("Arms & weak points " + v, arms),
  ]);
  return [
    plan(
      arnold,
      "Classic split",
      "Repeat the first three sessions in order, then rest on day seven. Do 3–4 sets of 10 for each lift and 5 sets of 25 for abs.",
      [...classicDays(), ...classicDays()],
    ),
    plan(
      arnold,
      "Double split",
      "Two sessions per day for six days. Alternate the two daily pairings, then rest on day seven.",
      Array.from({ length: 6 }, (_, i) => [
        suggest(
          "Day " +
            (i + 1) +
            " AM · " +
            (i % 2 ? "Shoulders & arms" : "Chest & back"),
          i % 2 ? [121, 119, 139, 169, 192] : [2, 29, 48, 71],
        ),
        suggest(
          "Day " +
            (i + 1) +
            " PM · " +
            (i % 2 ? "Calves & abs" : "Legs, calves & abs"),
          i % 2 ? [295, 287, 307, 333] : [233, 219, 255, 295, 307],
        ),
      ]).flat(),
      Array.from({ length: 6 }, (_, i) => "Day " + (i + 1)),
      ["AM", "PM"],
    ),
    plan(
      "Bruce Lee",
      "Barbell routine",
      "Lift Tuesday, Thursday and Saturday. In the 1970 schedule, abs and flexibility ran from 7–8 am, running or lifting from noon–1 pm and martial arts from 5:30–6:30 pm. Run and practise punches on Monday, Wednesday and Friday. Practise kicks on lifting days. Sunday is off. The separate recorded barbell routine takes about 20 minutes.",
      ["Tuesday", "Thursday", "Saturday"].map((day) =>
        fixed(day + " · Full body", lee),
      ),
    ),
    plan(
      ronnie,
      "Six-day split",
      "Train Monday to Saturday and rest Sunday. The two archived back sessions have no confirmed weekday assignment.",
      [
        suggest("Monday · Back & biceps", ronnieBack, true),
        suggest("Tuesday · Chest & triceps", ronnieChest),
        suggest("Wednesday · Legs", legs),
        suggest("Thursday · Shoulders", shoulders),
        suggest("Friday · Back & biceps", ronnieBack, true),
        suggest("Saturday · Chest & triceps", ronnieChest),
      ],
    ),
    plan(
      ronnie,
      "Archived back workouts",
      "Rotate these two back sessions through the week. The archive doesn’t specify which came first.",
      [
        fixed(
          "Back thickness",
          [
            work(249, 4, 6, 12),
            work(71, 3, 10, 12),
            work(95, 3, 10, 12),
            work(76, 3, 10, 12, "One arm at a time."),
          ],
          true,
        ),
        fixed(
          "Back width",
          [
            work(71, 5, 10, 12),
            work(90, 4, 10, 12),
            work(58, 3, 10, 12, "Use a lever machine."),
            work(88, 3, 10, 12, "Underhand grip, pull to the front."),
          ],
          true,
        ),
      ],
    ),
    plan(
      jeff,
      "Two-day minimalist",
      "Two full-body workouts under 45 minutes each. Exercise details include drop sets, grips and pairings.",
      [fullA, fixed("Full body B", fullB)],
    ),
    plan(
      jeff,
      "Three-day minimalist",
      "Keep workout A and divide workout B between upper and lower body. The core exercise is grouped with lower body here.",
      [
        fullA,
        fixed("Upper body", [fullB[1], fullB[2], fullB[4]]),
        fixed("Lower body & abs", [fullB[0], fullB[3], fullB[5]]),
      ],
    ),
    plan(
      jeff,
      "Bodybuilding Transformation",
      "Five sessions in order. The 12-week programme gradually increases volume. Only the split was supplied.",
      [
        suggest("Upper body", upper),
        suggest("Lower body", lower),
        suggest("Pull", pull, true),
        suggest("Push", push),
        suggest("Legs", lowerB, true),
      ],
    ),
    plan(
      jeff,
      "Pure Bodybuilding",
      "Phase 1 spans ten days. Rest after each arms and weak points session.",
      rotations,
      ["Rotation A", "Rotation B"],
    ),
    plan(
      jeremy,
      "Upper / lower",
      "Train Monday, Tuesday, Thursday and Friday. Rest Wednesday and at the weekend.",
      [
        suggest("Monday · Upper A", upper),
        suggest("Tuesday · Lower A", lower),
        suggest("Thursday · Upper B", upperB, true),
        suggest("Friday · Lower B", lowerB, true),
      ],
    ),
    plan(
      jeremy,
      "Five-day hybrid",
      "Rest Thursday after legs and Sunday after lower body.",
      [
        suggest("Monday · Push", push),
        suggest("Tuesday · Pull", pull, true),
        suggest("Wednesday · Legs", legs),
        suggest("Friday · Upper body", upper),
        suggest("Saturday · Lower body", lowerB, true),
      ],
    ),
    plan(
      jeremy,
      "Lower-body sample",
      "A standalone lower-body session. Log as many sets as you perform within each range.",
      [
        fixed("Lower body", [
          work(233, [3, 5], 6, 8),
          work(258, [2, 4], 8, 10),
          work(201, [2, 4], 6, 10),
          work(253, [2, 4], 8, 12),
          work(288, [2, 4], 6, 10),
          work(287, [2, 4], 10, 15),
        ]),
      ],
    ),
    plan(
      "Hrithik Roshan",
      "Fighter",
      "Four lifting mornings with 60–70 minutes of strength work and 30–45 minutes of cardio. The coach paired compounds and isolation work with supersets and drop sets. Day six is dance or pool work. Day seven is cardio or a fifth lifting session for chest.",
      [
        suggest("Chest", chest),
        suggest("Shoulders, biceps & calves", [...shoulders, 139, 150, 295]),
        suggest("Intervals & abs", [399, ...core]),
        suggest("Back & triceps", [...back, 169, 192], true),
        suggest("Legs", legs),
        suggest(
          "Dance or pool",
          [410],
          false,
          "Dance rehearsal or pool work, depending on the filming schedule.",
        ),
        suggest(
          "Cardio or chest",
          [403],
          false,
          "Optional fifth lifting session. Repeat the chest workout instead of cardio.",
        ),
      ],
    ),
    plan(
      "Michael B. Jordan",
      "Creed",
      "Four sessions, each starting with a moderate one-mile run. Descending sets lose one rep per set. The third workout ends with a three-round abs circuit.",
      creed,
    ),
    plan(
      "Will Tennyson",
      "Three-week progression",
      "Four sessions a week. Increase the first lift’s weight each week as reps fall. When repeating the block, aim to add 2.5–5 lb (1.1–2.3 kg) to the starting load.",
      [0, 1, 2].flatMap(tennyson),
      ["Week 1", "Week 2", "Week 3"],
    ),
    plan(
      cavill,
      "Four on, one off",
      "Rest on day five, then start with legs again. The cycle shifts across weekdays. Cavill also described about 30 minutes of morning cardio six days a week around filming and stunts.",
      [
        suggest("Legs", legs),
        suggest("Chest, triceps & calves", [...chest, 192, 295]),
        suggest("Back", back, true),
        suggest("Shoulders & biceps", [...shoulders, 139, 150]),
      ],
    ),
    plan(cavill, "The Witcher", "A separate demonstration from The Witcher.", [
      fixed(
        "Posterior chain & core",
        [work(424, 3, 10), work(96, 3, 10), timed(425, 3, 30, "Per side.")],
        true,
      ),
    ]),
    plan(
      patty,
      "Playbook week 73",
      "Three lifting sessions of about 60 minutes each, plus a separate stretching and core session. The lifting workouts are listed here.",
      [
        fixed("Push", [
          work(2, 4, 8),
          work(128, 4, 8),
          work(13, 3, 12),
          work(114, 3, 12),
          work(193, 3, 12, 12, "Superset with dive-bomber push-ups."),
          work(419, 3, 8, 8, "Superset with rope pushdowns."),
        ]),
        fixed(
          "Pull",
          [
            work(62, 4, 15),
            work(420, 4, 12),
            work(71, 4, 15),
            work(421, 3, 10),
            work(145, 3, 10, 10, "Superset with hammer curls."),
            work(431, 3, 10, 10, "Superset with cross-body curls."),
          ],
          true,
        ),
        fixed("Legs", [
          work(233, 4, 10),
          work(217, 4, 12, 12, "Middle foot position."),
          work(259, 4, 12),
          work(201, 4, 10, 10, "With dumbbells."),
          work(216, 3, 15, 15, "Superset with lying leg curls."),
          work(255, 3, 15, 15, "Superset with leg extensions."),
          work(295, 4, 20),
        ]),
      ],
    ),
    plan(
      patty,
      "October 2024",
      "Train on days 1, 2, 3 and 5. Rest on days 4 and 6. Day 7 was not shown.",
      [
        suggest("Legs A", legs),
        suggest("Back & biceps", ronnieBack, true),
        suggest("Legs B", lowerB, true),
        suggest("Push", push),
      ].map((d, i) => ({
        ...d,
        video: sources[patty][(["1:18", "3:26", "5:48", "9:10"] as const)[i]],
      })),
      undefined,
      ["Day 1", "Day 2", "Day 3", "Day 5"],
    ),
    plan(
      "Chris Hemsworth",
      "Five-day split",
      "Lift on weekdays. Saturday is surfing or stretching, Sunday is rest or surfing. Open targets mean the source gives no set or rep count.",
      [
        fixed(
          "Monday · Chest",
          [2, 29, 8, 383].map((id) => open(id)),
        ),
        fixed(
          "Tuesday · Back",
          [249, 90, 61, 422].map((id) => open(id)),
          true,
        ),
        suggest(
          "Wednesday · Arms",
          [410, ...arms],
          false,
          "Swim in the morning and train arms later.",
        ),
        fixed(
          "Thursday · Legs",
          [233, 219, 295, 217, 423].map((id) => open(id)),
        ),
        fixed(
          "Friday · Shoulders",
          [119, 84, 130].map((id) => open(id)),
        ),
      ],
    ),
    plan(
      jay,
      "Five-day split",
      "Train calves before chest. Rest after back on day five and after legs on day seven.",
      [
        suggest("Calves & chest", [295, 287, ...chest]),
        suggest("Biceps & triceps", arms),
        suggest("Shoulders", shoulders),
        suggest("Back", back, true),
        suggest("Legs", legs),
      ],
      undefined,
      ["Day 1", "Day 2", "Day 3", "Day 4", "Day 6"],
    ),
    plan(
      jay,
      "Fit for 51",
      "Standalone back session. Sets and reps are open.",
      [
        fixed(
          "Back",
          [58, 41, 429, 71, 73, 96].map((id) => open(id)),
          true,
        ),
      ],
    ),
    plan(
      dwayne,
      "April 2020",
      "Train Monday to Saturday. Begin shoulder day with rear delts. Include abs every session and cardio Monday to Friday. Rest Sunday.",
      [
        suggest("Monday · Chest", [...chest, 307, 295, 403]),
        suggest("Tuesday · Back & neck", [...back, 347, 307, 403], true),
        suggest("Wednesday · Shoulders", [85, 121, 119, 307, 403]),
        suggest("Thursday · Arms", [...arms, 307, 295, 403]),
        suggest("Friday · Chest & back", [2, 71, 30, 57, 307, 403]),
        suggest("Saturday · Legs", [233, 258, 217, 260, 307, 295]),
      ],
    ),
    plan(
      dwayne,
      "2023 superset",
      "One of four chest and back supersets was specified. Sets and reps are open.",
      [
        fixed("Chest & back", [
          open(30, "Superset with narrow neutral-grip cable rows."),
          open(
            92,
            "Use a narrow neutral grip. Superset with incline dumbbell presses.",
          ),
        ]),
      ],
    ),
    plan(
      "Yatinder Singh",
      "Muscle-building series",
      "Six sessions in order with flexible rest days. Each day links to its workout demonstration.",
      [
        suggest("Chest & abs", [...chest, 307, 330]),
        suggest("Biceps & traps", [139, 150, 163, 101, 103], true),
        suggest("Legs", legs),
        suggest("Shoulders & abs", [...shoulders, 304, 319]),
        suggest("Back, lats & biceps", [71, 90, 57, 68, 139, 150], true),
        suggest("Triceps & hamstrings", [169, 192, 180, 258, 255], true),
      ].map((d, i) => ({
        ...d,
        video:
          sources["Yatinder Singh"][
            `Watch day ${i + 1}` as keyof (typeof sources)["Yatinder Singh"]
          ],
      })),
    ),
  ];
}
