// Build the workout asset directly from the original atlas. Preserve all
// positions, signed normals and triangles, including the distinct left/right
// meshes. Local indices fit in 16 bits and are rebased by the viewer.
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  statSync,
} from "node:fs";
import { gzipSync } from "node:zlib";
import { basename, join } from "node:path";

type Atlas = {
  chunks: { url: string }[];
  parts: {
    id: string;
    name: string;
    system: string;
    chunk: number;
    positions: number;
    normals: number;
    indices: number;
    vertexCount: number;
    indexCount: number;
  }[];
};

export function packMuscles(root: string) {
  const source = join(root, "public/models");
  const dest = join(root, "work/atlas-muscles.bin");
  const manifest = join(source, "atlas.json");
  const atlas: Atlas = JSON.parse(readFileSync(manifest, "utf8"));
  const parts = atlas.parts.filter((p) => p.system === "muscular");
  const files = atlas.chunks.map((c) => join(source, basename(c.url)));
  const inputs = [manifest, join(root, "scripts/pack-muscles.ts"), ...files];
  if (
    existsSync(dest) &&
    inputs.every((file) => statSync(file).mtimeMs < statSync(dest).mtimeMs)
  )
    return;
  const header = Buffer.from(
    JSON.stringify(
      parts.map(({ id, name, vertexCount, indexCount }) => ({
        id,
        name,
        vertexCount,
        indexCount,
      })),
    ),
  );
  const prefix = Buffer.alloc(4 + Math.ceil(header.length / 4) * 4);
  prefix.writeUInt32LE(header.length);
  header.copy(prefix, 4);
  const chunks = new Map<number, Buffer>();
  const positions: Buffer[] = [],
    normals: Buffer[] = [],
    indices: Buffer[] = [];
  for (const p of parts) {
    if (!chunks.has(p.chunk)) chunks.set(p.chunk, readFileSync(files[p.chunk]));
    const b = chunks.get(p.chunk)!;
    positions.push(b.subarray(p.positions, p.positions + p.vertexCount * 12));
    normals.push(b.subarray(p.normals, p.normals + p.vertexCount * 6));
    const src = new Uint32Array(
      b.buffer,
      b.byteOffset + p.indices,
      p.indexCount,
    );
    if (p.vertexCount > 65535 || src.some((i) => i >= p.vertexCount))
      throw Error("Invalid atlas indices: " + p.name);
    indices.push(Buffer.from(Uint16Array.from(src).buffer));
  }
  mkdirSync(join(root, "work"), { recursive: true });
  writeFileSync(
    dest,
    gzipSync(Buffer.concat([prefix, ...positions, ...normals, ...indices]), {
      level: 6,
    }),
  );
}
