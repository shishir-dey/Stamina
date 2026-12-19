import { Dumbbell, Activity, Footprints } from "lucide-react";
import { target, exercise } from "./training";

type Point = [number, number];
type Pose = {
  head: Point;
  neck: Point;
  hip: Point;
  knee: Point;
  ankle: Point;
  elbow: Point;
  hand: Point;
  front?: boolean;
  equipment?: string;
  load?: "bar" | "weight" | "pull" | "cable" | "fly" | "row";
};
const standing = {
  head: [49, 14],
  neck: [49, 26],
  hip: [49, 55],
  knee: [58, 72],
  ankle: [61, 90],
  front: true,
} as const;
const bench = "M10 62H64 M16 62V80 M56 62V80 M8 80H24 M49 80H65";
const rack = "M18 91V9H82V91 M12 91H23 M76 91H88";
function pose(id: number): Pose | undefined {
  const e = exercise(id);
  const x = e.name.toLowerCase();
  const is = (pattern: RegExp) => pattern.test(x);
  const load = e.equipment === "Barbell" ? "bar" : "weight";
  if (is(/push up|plank/))
    return {
      head: [18, 38],
      neck: [29, 44],
      hip: [55, 54],
      knee: [73, 61],
      ankle: [87, 68],
      elbow: [28, 58],
      hand: [28, 74],
      equipment: "M10 80H95",
    };
  if (id === 73)
    return {
      head: [68, 19],
      neck: [58, 29],
      hip: [36, 54],
      knee: [51, 72],
      ankle: [29, 90],
      elbow: [43, 37],
      hand: [51, 54],
      load: "weight",
      equipment: "M27 76L66 33 M43 61L71 90 M63 90H86",
    };
  if (id === 68)
    return {
      head: [46, 16],
      neck: [39, 29],
      hip: [28, 56],
      knee: [38, 72],
      ankle: [33, 91],
      elbow: [55, 35],
      hand: [70, 40],
      equipment: "M81 91V10H74L70 40",
    };
  if (id === 110)
    return {
      head: [41, 15],
      neck: [41, 28],
      hip: [39, 54],
      knee: [46, 73],
      ankle: [40, 90],
      elbow: [24, 28],
      hand: [39, 17],
      equipment: "M50 16H86V91",
    };
  if (id === 217)
    return {
      head: [15, 34],
      neck: [22, 46],
      hip: [41, 72],
      knee: [47, 42],
      ankle: [72, 33],
      elbow: [17, 62],
      hand: [29, 73],
      equipment: "M6 42L33 80H62 M50 80L89 40 M69 20L87 42",
    };
  if (id === 255)
    return {
      head: [15, 51],
      neck: [28, 54],
      hip: [56, 48],
      knee: [77, 52],
      ankle: [75, 28],
      elbow: [23, 70],
      hand: [15, 62],
      equipment: "M12 64L53 57L80 60 M53 57V78 M24 78H89 M69 27H82",
    };
  if (id === 287)
    return {
      head: [35, 13],
      neck: [37, 26],
      hip: [37, 55],
      knee: [62, 57],
      ankle: [62, 76],
      elbow: [42, 40],
      hand: [59, 44],
      equipment: "M27 64H47 M37 64V90H79 M55 48H85 M76 48V90",
    };
  if (is(/incline.*press|incline.*fly/))
    return {
      head: [23, 35],
      neck: [34, 43],
      hip: [57, 64],
      knee: [78, 63],
      ankle: [84, 83],
      elbow: [44, 30],
      hand: [42, 14],
      load,
      equipment: "M12 33L49 70H70 M50 70V84 M28 84H74 M28 50L41 84",
    };
  if (is(/bench press|chest press|chest fly|pec deck|skullcrusher/))
    return {
      head: [17, 51],
      neck: [31, 50],
      hip: [58, 54],
      knee: [78, 54],
      ankle: [82, 77],
      elbow: [34, 33],
      hand: is(/skull/) ? [20, 25] : [33, 18],
      equipment: bench,
      load,
    };
  if (is(/lateral raise|reverse fly|pullapart/))
    return {
      ...standing,
      elbow: [68, 24],
      hand: [84, 29],
      load: "weight",
    } as Pose;
  if (is(/crossover|cable fly/))
    return {
      ...standing,
      elbow: [69, 34],
      hand: [57, 48],
      load: "fly",
      equipment: "M8 86V13H16 M92 86V13H84",
    } as Pose;
  if (is(/overhead press|shoulder press|military press|arnold press/))
    return {
      head: [50, 25],
      neck: [50, 37],
      hip: [50, 63],
      knee: [66, 70],
      ankle: [69, 92],
      elbow: [73, 32],
      hand: [71, 14],
      load,
      front: true,
      equipment: "M37 68H63 M50 68V92 M38 92H62",
    };
  if (is(/pulldown|chin up|pull up|hanging/))
    return {
      head: [50, 25],
      neck: [50, 37],
      hip: [50, 63],
      knee: [64, 73],
      ankle: [65, 90],
      elbow: [70, 34],
      hand: [76, 13],
      front: true,
      equipment: rack,
      load: "pull",
    };
  if (is(/row|face pull/))
    return {
      head: [21, 25],
      neck: [24, 38],
      hip: [30, 65],
      knee: [54, 58],
      ankle: [76, 71],
      elbow: [15, 55],
      hand: [39, 48],
      equipment: "M15 73H47 M23 73V83H88V13 M78 72L84 60",
      load: "row",
    };
  if (is(/tricep|dip/))
    return {
      head: [46, 14],
      neck: [42, 27],
      hip: [35, 55],
      knee: [42, 73],
      ankle: [37, 91],
      elbow: [43, 44],
      hand: [62, 48],
      equipment: "M57 8H81V91H68",
      load: "cable",
    };
  if (is(/leg curl|leg extension/))
    return {
      head: [35, 14],
      neck: [38, 28],
      hip: [44, 54],
      knee: [66, 54],
      ankle: is(/extension/) ? [86, 58] : [66, 80],
      elbow: [31, 44],
      hand: [45, 58],
      equipment: "M26 24L34 62H64 M46 62V86H79 M68 54L72 77",
    };
  if (is(/squat|leg press|lunge/))
    return {
      head: [57, 23],
      neck: [51, 35],
      hip: [29, 56],
      knee: [58, 62],
      ankle: [48, 87],
      elbow: [61, 46],
      hand: [50, 29],
      load: "bar",
    };
  if (is(/deadlift/))
    return {
      head: [64, 29],
      neck: [55, 41],
      hip: [27, 48],
      knee: [46, 65],
      ankle: [38, 89],
      elbow: [56, 57],
      hand: [56, 73],
      load: "bar",
    };
  if (is(/crunch|hip thrust|sit up/))
    return {
      head: [27, 37],
      neck: [25, 52],
      hip: [49, 70],
      knee: [69, 48],
      ankle: [82, 72],
      elbow: [42, 47],
      hand: [33, 36],
      equipment: "M9 79H93",
    };
  if (is(/curl|shrug|calf raise/))
    return {
      ...standing,
      elbow: [67, 43],
      hand: is(/curl/) ? [70, 25] : [70, 58],
      load,
    } as Pose;
}

const gray = "#b1b4bb",
  red = "var(--accent)",
  ink = "#303138";
function limb(a: Point, b: Point, width: number, fill: string) {
  const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const len = Math.hypot(a[1] - b[1], a[0] - b[0]);
  const w = width * 0.5;
  return (
    <g transform={`translate(${a}) rotate(${angle})`}>
      <path
        d={`M0 ${-w} Q${len * 0.45} ${-1.3 * w} ${len} ${-w * 0.58} a${w * 0.6} ${w * 0.6} 0 0 1 0 ${w * 1.16} Q${len * 0.48} ${w * 1.27} 0 ${w} a${w} ${w} 0 0 1 0 ${-w * 2}`}
        fill={fill}
      />
    </g>
  );
}
export function Illustration({ id }: { id: number }) {
  const figure = pose(id);
  if (!figure) {
    const Icon =
      exercise(id).part === "Cardio"
        ? Footprints
        : exercise(id).equipment === "Bodyweight"
          ? Activity
          : Dumbbell;
    return (
      <div className="thumb generic" aria-hidden="true">
        <Icon />
      </div>
    );
  }
  const { head, neck, hip, knee, ankle, elbow, hand, front, equipment, load } =
    figure;
  const muscle = target(id);
  const tone = (...groups: string[]) => (groups.includes(muscle) ? red : gray);
  const half = (a: Point, b: Point): Point => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  const x = hand[0],
    y = hand[1];
  const leg = (
    <>
      {limb(hip, knee, 12, tone("Quadriceps", "Hamstrings", "Glutes"))}
      {limb(knee, ankle, 8, tone("Calves"))}
      {limb(hip, half(hip, knee), 14, ink)}
      {limb(ankle, [ankle[0] + 7, ankle[1] + 2], 6, ink)}
    </>
  );
  const shoulder: Point = front ? [neck[0] + 9, neck[1]] : neck;
  const arm = (
    <>
      {limb(shoulder, elbow, 9, tone("Biceps", "Triceps"))}
      {muscle === "Shoulders" && limb(shoulder, half(shoulder, elbow), 11, red)}
      {limb(elbow, hand, 7, tone("Forearms"))}
      <circle
        cx={shoulder[0]}
        cy={shoulder[1]}
        r={5.7}
        fill={tone("Shoulders", "Upper Back")}
      />
      {load === "weight" && (
        <g
          transform={`translate(${x},${y}) rotate(-10)`}
          stroke={ink}
          strokeLinecap="round"
        >
          <path d="M-8 0H8" strokeWidth="3" />
          <path d="M-6 -4V4 M6 -4V4" strokeWidth="5" />
        </g>
      )}
      {load === "bar" && (
        <>
          <circle cx={x} cy={y} r="11.5" fill={ink} />
          <circle
            cx={x}
            cy={y}
            r="7"
            fill="none"
            stroke="#6b6b73"
            strokeWidth="1.5"
          />
          <circle cx={x} cy={y} r="2" fill="#eee" />
        </>
      )}
      {load === "fly" && (
        <path stroke={ink} strokeWidth="1.65" d={`M88 14 L${x} ${y}`} />
      )}
    </>
  );
  return (
    <div className="thumb" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill={gray}>
        {equipment && (
          <path
            d={equipment}
            stroke="#52545b"
            fill="none"
            strokeWidth="4.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {load === "row" && (
          <path d={`M86 47 L${x} ${y}`} stroke={ink} strokeWidth="2" />
        )}
        {load === "cable" && (
          <path d={`M60 9 L${x} ${y}m-7 0h14`} stroke={ink} strokeWidth="2.5" />
        )}
        {load === "pull" && <path d="M20 13H80" stroke={ink} strokeWidth="4" />}
        <g
          transform={
            front
              ? `translate(${hip[0] * 2},0) scale(-1 1)`
              : "translate(-7 -1)"
          }
          opacity={front ? 1 : 0.58}
        >
          {leg}
        </g>
        {leg}
        {limb(neck, hip, front ? 20 : 15, tone("Abdominals", "Lower Back"))}
        {limb(
          neck,
          half(neck, hip),
          front ? 24 : 16,
          tone("Chest", "Lats", "Upper Back", "Traps"),
        )}
        {limb(neck, head, 8, gray)}
        <ellipse cx={head[0]} cy={head[1]} rx="6.5" ry="8.5" fill="#989ca4" />
        {front && (
          <g transform={`translate(${neck[0] * 2},0) scale(-1 1)`}>{arm}</g>
        )}
        {arm}
      </svg>
    </div>
  );
}
