import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { Expand, Minimize, Minus, Plus, RotateCcw } from "lucide-react";
import { PointerTap } from "./pointer-tap";
import { canvasModel } from "./canvas-model";
import { loadMuscles, type Muscle } from "./muscles";

type Props = {
  targets: string[];
  onMuscle: (muscle: Muscle) => void;
  back: boolean;
};
export default function Anatomy({ targets, onMuscle, back }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [rear, setRear] = useState(back);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const api = useRef<{
    paint: (groups: string[]) => void;
    rotate: (rear: boolean) => void;
    zoom: (dir: number) => void;
  }>(null);
  const current = useRef({ targets, onMuscle, back });
  current.current = { targets, onMuscle, back };
  useEffect(() => {
    api.current?.paint(targets);
  }, [targets]);
  useEffect(() => {
    setRear(back);
    api.current?.rotate(back);
  }, [back]);
  useEffect(() => {
    if (!expanded) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false);
    }
    document.addEventListener("keydown", escape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = "";
    };
  }, [expanded]);
  useEffect(() => {
    const el = host.current!;
    const abort = new AbortController();
    let dispose: (() => void) | undefined;
    async function start() {
      const model = await loadMuscles(abort.signal);
      if (abort.signal.aborted) {
        model.geometry.dispose();
        return;
      }
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
      });
      const renderer = context
        ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
        : null;
      canvas.setAttribute(
        "aria-label",
        "BodyParts3D muscle atlas. Drag horizontally to rotate, drag vertically when zoomed, or tap a muscle to identify it.",
      );
      el.appendChild(canvas);
      setLoading(false);
      const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-100, 100, 100, -100, 1, 600);
      camera.position.set(0, 81, 300);
      const body = new T.Group();
      const material = new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        side: T.DoubleSide,
      });
      body.add(new T.Mesh(model.geometry, material));
      scene.add(body, new T.HemisphereLight(0xfffaf7, 0xe2e4ec, 1.05));
      function light(x: number, y: number, z: number, intensity: number) {
        const l = new T.DirectionalLight(0xffffff, intensity);
        l.position.set(x, y, z);
        scene.add(l);
      }
      light(-4, 7, 4, 2.1);
      light(4, 3, 1, 1.05);
      light(3, 4, -5, 2.1);
      const fallback = renderer
        ? null
        : canvasModel(canvas, model.geometry, body, camera);
      let frame = 0;
      function render() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (renderer) renderer.render(scene, camera);
          else fallback?.draw();
        });
      }
      const resize = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        const height = Math.max(173, (74 * h) / w);
        camera.top = height / 2;
        camera.bottom = -height / 2;
        camera.right = (height * w) / h / 2;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        renderer?.setPixelRatio(Math.min(window.devicePixelRatio * 1.25, 2));
        renderer?.setSize(w, h);
        fallback?.resize(w, h);
        render();
      });
      resize.observe(el);
      function pan(distance: number) {
        const limit = Math.max(0, 86 - 86 / camera.zoom);
        camera.position.y = T.MathUtils.clamp(
          camera.position.y + distance,
          81 - limit,
          81 + limit,
        );
      }
      function zoom(dir: number) {
        const old = camera.zoom;
        camera.zoom = dir ? T.MathUtils.clamp(camera.zoom * dir, 0.8, 4.5) : 1;
        canvas.style.touchAction = camera.zoom > 1 ? "none" : "pan-y";
        pan(old <= 1 && camera.zoom > 1 ? 9 : 0);
        camera.updateProjectionMatrix();
        render();
      }
      function rotate(toBack: boolean) {
        body.rotation.y = toBack ? Math.PI : 0;
        setRear(toBack);
        render();
      }
      function paint(groups: string[]) {
        model.paint(groups);
        render();
      }
      api.current = { paint, rotate, zoom };
      paint(current.current.targets);
      rotate(current.current.back);
      const tap = new PointerTap();
      let prev = 0,
        prevY = 0;
      canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        prev = e.clientX;
        prevY = e.clientY;
        tap.down(e.pointerId, e.clientX, e.clientY, 6);
      };
      canvas.onpointermove = (e) => {
        if (!canvas.hasPointerCapture(e.pointerId)) return;
        tap.move(e.pointerId, e.clientX, e.clientY);
        body.rotation.y +=
          ((e.clientX - prev) * 0.013) / Math.sqrt(camera.zoom);
        pan(
          ((e.clientY - prevY) * (camera.top - camera.bottom)) /
            camera.zoom /
            canvas.clientHeight,
        );
        setRear(Math.cos(body.rotation.y) < 0);
        prev = e.clientX;
        prevY = e.clientY;
        render();
      };
      canvas.onpointercancel = (e) => tap.cancel(e.pointerId);
      canvas.onpointerup = (e) => {
        if (!tap.up(e.pointerId, e.clientX, e.clientY)) return;
        const rect = canvas.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            ((e.clientX - rect.left) * 2) / rect.width - 1,
            1 - ((e.clientY - rect.top) * 2) / rect.height,
          ),
          camera,
        );
        const hit = ray.intersectObject(body)[0];
        if (hit?.face) {
          const name = model.part(hit.face.a);
          if (name) current.current.onMuscle(name);
        }
      };
      canvas.addEventListener("webglcontextlost", () => setError(true));
      dispose = () => {
        resize.disconnect();
        cancelAnimationFrame(frame);
        api.current = null;
        model.geometry.dispose();
        material.dispose();
        renderer?.dispose();
        canvas.remove();
      };
    }
    start().catch(() => {
      if (!abort.signal.aborted) setError(true);
    });
    return () => {
      abort.abort();
      dispose?.();
    };
  }, [attempt]);
  return (
    <section
      className={"viewer" + (expanded ? " expanded" : "")}
      aria-label="Muscle map"
    >
      <div className="model" ref={host} />
      {loading && !error && (
        <span
          role="status"
          aria-label="Loading muscle atlas"
          className="loading"
        />
      )}
      {error && (
        <button
          className="retry"
          onClick={() => {
            setError(false);
            setLoading(true);
            setAttempt((n) => n + 1);
          }}
        >
          Retry 3D model
        </button>
      )}
      <div className="view-choice model-control">
        {["Front", "Back"].map((v, i) => (
          <button
            key={v}
            aria-label={v}
            aria-pressed={rear === !!i}
            onClick={() => api.current?.rotate(!!i)}
          >
            {v[0]}
            <span>{v.slice(1)}</span>
          </button>
        ))}
      </div>
      <button
        className="expand model-control icon"
        aria-label={expanded ? "Close full screen" : "Full screen"}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <Minimize /> : <Expand />}
      </button>
      <div className="zoom model-control">
        <button
          className="icon"
          aria-label="Zoom out"
          onClick={() => api.current?.zoom(0.82)}
        >
          <Minus />
        </button>
        <button
          className="icon"
          aria-label="Reset view"
          onClick={() => {
            api.current?.zoom(0);
            api.current?.rotate(back);
          }}
        >
          <RotateCcw />
        </button>
        <button
          className="icon"
          aria-label="Zoom in"
          onClick={() => api.current?.zoom(1.22)}
        >
          <Plus />
        </button>
      </div>
    </section>
  );
}
