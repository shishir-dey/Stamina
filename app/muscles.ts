import * as T from "three";
import url from "../work/atlas-muscles.bin?url";

export type Muscle = { name: string; group: string };
type AtlasMesh = {
  id: string;
  name: string;
  vertexCount: number;
  indexCount: number;
};
const mapping: [string, RegExp][] = [
  ["Chest", /pectoralis (major|minor)/i],
  ["Shoulders", /deltoid/i],
  ["Triceps", /triceps brachii|anconeus/i],
  ["Biceps", /biceps brachii|brachialis/i],
  [
    "Forearms",
    /carpi|brachioradialis|pronator|supinator|palmaris longus|digitorum (superficialis|profundus)|extensor digitorum$|extensor indicis|extensor pollicis|flexor pollicis longus/i,
  ],
  [
    "Upper Back",
    /rhomboid|teres major|teres minor|infraspinatus|supraspinatus|(transverse|ascending) part of .*trapezius/i,
  ],
  ["Traps", /trapezius/i],
  ["Lats", /latissimus dorsi/i],
  [
    "Lower Back",
    /iliocostalis|longissimus (lumborum|thoracis)|spinalis thoracis|lumbar rotator|multifidus/i,
  ],
  [
    "Abdominals",
    /external oblique|internal oblique|rectus abdominis|transversus abdominis/i,
  ],
  ["Quadriceps", /rectus femoris|vastus/i],
  ["Glutes", /gluteus maximus/i],
  ["Abductors", /gluteus medius|gluteus minimus|tensor fasciae latae/i],
  ["Adductors", /adductor (brevis|longus|magnus|minimus)|pectineus|gracilis/i],
  ["Hamstrings", /biceps femoris|semitendinosus|semimembranosus/i],
  ["Calves", /gastrocnemius|soleus/i],
  [
    "Neck",
    /sternocleidomastoid|scalenus|splenius|longus colli|semispinalis capitis/i,
  ],
];

export async function loadMuscles(signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw Error("Atlas unavailable");
  const buffer = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const length = new Uint32Array(buffer, 0, 1)[0];
  const parts: AtlasMesh[] = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
  );
  const count = parts.reduce((sum, p) => sum + p.vertexCount, 0);
  const start = 4 + Math.ceil(length / 4) * 4;
  const positions = new Float32Array(buffer, start, count * 3);
  const normals = new Int16Array(buffer, start + count * 12, count * 3);
  const local = new Uint16Array(buffer, start + count * 18);
  const indices = new Uint32Array(local.length);
  const colors = new Float32Array(count * 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.BufferAttribute(normals, 3, true));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  for (let i = 0; i < positions.length; i++) positions[i] *= 100;
  let vertex = 0,
    offset = 0;
  const muscles = parts.map((part) => {
    const first = vertex;
    const group =
      mapping.find(([, pattern]) => pattern.test(part.name))?.[0] ?? "";
    for (let j = 0; j < part.indexCount; j++)
      indices[offset + j] = local[offset + j] + first;
    vertex += part.vertexCount;
    offset += part.indexCount;
    return { first, end: vertex, group, name: part.name };
  });
  const active = new T.Color(
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim(),
    ),
    base = new T.Color("#c89383");
  function paint(targets: string[]) {
    const selected = new Set(targets);
    for (const { group, first, end, name } of muscles) {
      const hit =
        selected.has(group) ||
        (selected.has("Full Body") && !!group) ||
        (selected.has("Traps") && /trapezius/i.test(name));
      const c = hit ? active : base;
      for (let i = first; i < end; i++) c.toArray(colors, i * 3);
    }
    geometry.attributes.color.needsUpdate = true;
  }
  return {
    geometry,
    paint,
    part: (i: number) => muscles.find((m) => i >= m.first && i < m.end),
  };
}
