// Orthographic fallback for phones and browsers without WebGL 2. Share
// the original atlas geometry, rotation and camera used for taps.
import type { BufferGeometry, Group, OrthographicCamera } from "three";

export function canvasModel(
  canvas: HTMLCanvasElement,
  geometry: BufferGeometry,
  body: Group,
  camera: OrthographicCamera,
) {
  const context = canvas.getContext("2d")!;
  const { position, normal, color } = geometry.attributes;
  const indices = geometry.index!.array;
  const data = new Float32Array(position.count * 6);
  let pixels: ImageData, depth: Float32Array;
  function resize(w: number, h: number) {
    const scale = Math.min(1.6, 1200 / Math.max(w, h));
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    pixels = context.createImageData(canvas.width, canvas.height);
    depth = new Float32Array(canvas.width * canvas.height);
  }
  function draw() {
    if (!pixels) return;
    camera.updateMatrixWorld();
    body.updateMatrixWorld();
    const width = canvas.width,
      height = canvas.height;
    const scale = (height * camera.zoom) / (camera.top - camera.bottom);
    const sin = Math.sin(body.rotation.y),
      cos = Math.cos(body.rotation.y);
    const rgba = pixels.data;
    rgba.fill(0);
    depth.fill(-Infinity);

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      const nx = normal.getX(i),
        nz = normal.getZ(i),
        ny = normal.getY(i);
      const dx = nx * cos + nz * sin,
        dz = nz * cos - nx * sin;
      const light =
        0.3 +
        Math.max(0, -dx * 0.29 + ny * 0.5 + dz * 0.31) +
        Math.max(0, dx * 0.25 + ny * 0.2 + dz * 0.1) +
        Math.max(0, dx * 0.3 + ny * 0.4 - dz * 0.52);
      const offset = i * 6;
      data[offset] = width / 2 + (x * cos + z * sin) * scale;
      data[offset + 1] =
        height / 2 - (position.getY(i) - camera.position.y) * scale;
      data[offset + 2] = z * cos - x * sin;
      for (let c = 0; c < 3; c++)
        data[offset + 3 + c] = 255 * Math.sqrt(light * color.array[i * 3 + c]);
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 6,
        b = indices[i + 1] * 6,
        c = indices[i + 2] * 6;
      const ax = data[a],
        ay = data[a + 1],
        bx = data[b],
        by = data[b + 1],
        cx = data[c],
        cy = data[c + 1];
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (det >= 0) continue;
      const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        right = Math.min(width - 1, Math.max(ax, bx, cx));
      const top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        bottom = Math.min(height - 1, Math.max(ay, by, cy));
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
          const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
          const w = 1 - u - v;
          if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
          const z = u * data[a + 2] + v * data[b + 2] + w * data[c + 2];
          const pixel = y * width + x;
          if (z <= depth[pixel]) continue;
          depth[pixel] = z;
          for (let k = 0; k < 3; k++)
            rgba[pixel * 4 + k] =
              u * data[a + 3 + k] + v * data[b + 3 + k] + w * data[c + 3 + k];
          rgba[pixel * 4 + 3] = 255;
        }
    }
    context.putImageData(pixels, 0, 0);
  }
  return { draw, resize };
}
