import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Illustration } from "./illustration";
import {
  defaults,
  equipment,
  formatSet,
  exercise,
  exercises,
  previous,
  range,
  target,
  time,
  title,
  type Lift,
  type State,
} from "./training";

export function Sheet({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={name}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="sheetHead">
          <h2>{name}</h2>
          <button className="icon soft" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Demo({ id }: { id: number }) {
  const [failed, setFailed] = useState(!navigator.onLine);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) setFailed(true);
    }, 10000);
    return () => clearTimeout(timer);
  }, [loading]);
  const src = exercise(id).media;
  if (!src) return null;
  const video = src.endsWith(".mp4");
  return (
    <div className="demo">
      {(loading || failed) && <Illustration id={id} />}
      {failed && !navigator.onLine ? (
        <span className="offline">Demo available online</span>
      ) : failed ? (
        <a href={src} target="_blank" rel="noreferrer">
          Open exercise demo
        </a>
      ) : video ? (
        <video
          style={{ opacity: loading ? 0 : 1 }}
          src={src}
          playsInline
          muted
          loop
          controls
          autoPlay
          onLoadedData={() => setLoading(false)}
          onError={() => setFailed(true)}
          aria-label={title(id) + " demo"}
        />
      ) : (
        <img
          style={{ opacity: loading ? 0 : 1 }}
          src={src}
          onLoad={() => setLoading(false)}
          onError={() => setFailed(true)}
          alt={title(id) + " demo"}
        />
      )}
    </div>
  );
}

export function WorkoutRow({ lift, open }: { lift: Lift; open: () => void }) {
  return (
    <button className="exerciseRow" onClick={open}>
      <Illustration id={lift.id} />
      <span className="rowTitle">{title(lift.id)}</span>
      <span className="range">
        {lift.sets} × {range(lift)}
      </span>
      <ChevronRight className="arrow" />
    </button>
  );
}

const muscles = [...new Set(exercises.map((e) => e.muscle))].sort();
export function Library({
  lifts,
  choose,
  day,
  initial = "",
}: {
  lifts: Lift[];
  choose: (id: number) => void;
  day: string;
  initial?: string;
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState(initial);
  const [gear, setGear] = useState("");
  const [limit, setLimit] = useState(30);
  const words = query.toLowerCase().trim().split(/\s+/);
  const results = exercises.filter(
    (e) =>
      (!muscle || target(e.id) === muscle) &&
      (!gear || e.equipment === gear) &&
      words.every((w) =>
        [e.name, title(e.id), e.equipment, e.part, e.movement, e.muscle]
          .join(" ")
          .toLowerCase()
          .includes(w),
      ),
  );
  return (
    <section className="subpage">
      <div className="heading">
        <h1>Exercise Library</h1>
        <span className="tag">{day}</span>
      </div>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Search exercises"
            placeholder="Search exercises"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter muscle"
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
        >
          <option value="">All muscles</option>
          {muscles.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter equipment"
          value={gear}
          onChange={(e) => setGear(e.target.value)}
        >
          <option value="">All equipment</option>
          {equipment.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="libraryList">
        {results.slice(0, limit).map((e) => {
          const included = lifts.some((l) => l.id === e.id);
          return (
            <button key={e.id} className="listRow" onClick={() => choose(e.id)}>
              <span className="rowTitle">{e.name}</span>
              <span className="libMuscle">{target(e.id)}</span>
              <span className={"mini icon " + (included ? "checked" : "soft")}>
                {included ? <Check /> : <Plus />}
              </span>
            </button>
          );
        })}
      </div>
      {results.length > limit && (
        <button className="action soft" onClick={() => setLimit((n) => n + 30)}>
          Show more
        </button>
      )}
      {!results.length && (
        <div className="empty">
          No exercises found{" "}
          <button
            className="action soft"
            onClick={() => {
              setMuscle("");
              setGear("");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
function Step({
  name,
  value,
  min = 1,
  max = 99,
  step = 1,
  set,
  display = String,
}: {
  name: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  set: (n: number) => void;
  display?: (n: number) => string;
}) {
  return (
    <div className="step">
      <span>{name}</span>
      <button
        className="icon soft"
        disabled={value <= min}
        aria-label={"Decrease " + name}
        onClick={() => set(value - step)}
      >
        <Minus />
      </button>
      <b>{display(value)}</b>
      <button
        className="icon soft"
        disabled={value >= max}
        aria-label={"Increase " + name}
        onClick={() => set(value + step)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function Details({
  id,
  lifts,
  save,
  day,
  history,
}: {
  id: number;
  lifts: Lift[];
  save: (list: Lift[]) => void;
  day: string;
  history: State["history"];
}) {
  const index = lifts.findIndex((l) => l.id === id);
  const [draft, change] = useState(lifts[index] ?? defaults(id));
  const [position, move] = useState(index);
  const last = previous(history, id)?.filter((s) => s.done);
  function submit() {
    const next = lifts.filter((l) => l.id !== id);
    next.splice(position < 0 ? next.length : position, 0, draft);
    save(next);
  }
  const e = exercise(id);
  return (
    <>
      {e.media && <Demo id={id} />}
      <div className="tags">
        <span className="tag">{target(id)}</span>
        <span className="tag">{e.equipment}</span>
      </div>
      {last && (
        <p>
          Last session · {last.map((s) => formatSet(s, draft.unit)).join(", ")}
        </p>
      )}
      <Step
        name="Sets"
        value={draft.sets}
        max={12}
        set={(sets) => change({ ...draft, sets })}
      />
      <div className="step">
        Target
        <select
          aria-label="Target unit"
          value={draft.unit}
          onChange={(e) =>
            change({ ...draft, unit: e.target.value as Lift["unit"] })
          }
        >
          <option value="reps">Reps</option>
          <option value="sec">Seconds</option>
          <option value="min">Minutes</option>
        </select>
      </div>
      <Step
        name="Minimum"
        value={draft.min}
        max={300}
        set={(min) => change({ ...draft, min, max: Math.max(min, draft.max) })}
      />
      <Step
        name="Maximum"
        value={draft.max}
        max={300}
        min={draft.min}
        set={(max) => change({ ...draft, max })}
      />
      <Step
        name="Rest"
        value={draft.rest}
        min={0}
        max={600}
        step={15}
        display={time}
        set={(rest) => change({ ...draft, rest })}
      />
      {index >= 0 && (
        <div className="step">
          <span>Order</span>
          <button
            className="icon soft"
            disabled={!position}
            onClick={() => move(position - 1)}
            aria-label="Move up"
          >
            <ArrowUp />
          </button>
          <b>{position + 1}</b>
          <button
            className="icon soft"
            disabled={position === lifts.length - 1}
            onClick={() => move(position + 1)}
            aria-label="Move down"
          >
            <ArrowDown />
          </button>
        </div>
      )}
      <div className="actions">
        {index >= 0 && (
          <button
            className="icon soft"
            aria-label="Remove exercise"
            onClick={() => save(lifts.filter((l) => l.id !== id))}
          >
            <Trash2 />
          </button>
        )}
        <button className="action primary" onClick={submit}>
          {index < 0 ? "Add to " + day : "Save changes"}
        </button>
      </div>
    </>
  );
}
export function Guide({ schedule }: { schedule: string }) {
  return (
    <div className="guide">
      <h3>Schedule</h3>
      <p>{schedule}</p>
      <h3>Working sets</h3>
      <p>
        Warm up with lighter sets first. For 3 × 6–8, do three working sets of
        six to eight reps. For single-sided lifts, do the listed reps on each
        side.
      </p>
      <h3>Effort</h3>
      <p>
        Use a controlled range of motion. Finish most sets when you could still
        do one or two clean reps. That’s 1–2 reps in reserve (RIR). Take more
        rest if you need it to keep your technique consistent.
      </p>
      <h3>Progression</h3>
      <p>
        Build reps with the same weight. When every set reaches the top of the
        range with good form and a rep or two left, try the smallest weight
        increase next time.
      </p>
      <h3>Weekly volume</h3>
      <p>
        About ten challenging sets a week per priority muscle is a useful
        reference for growth. Start lower if you’re new or short on time. Adjust
        based on progress and recovery. The model shows main targets, and
        compound lifts also train supporting muscles.
      </p>
      <h3>Muscle atlas</h3>
      <p>
        Tap a muscle to see its name. Drag sideways to rotate. Zoom in and drag
        vertically to inspect individual muscles. Some groups, including the
        lats, have no separate mesh in this atlas.
      </p>
      <p>
        BodyParts3D © The Database Center for Life Science. Adapted with muscle
        filtering, compression and workout colors.
      </p>
      <a
        href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html"
        target="_blank"
        rel="noreferrer"
      >
        BodyParts3D 4.0
      </a>
      <a
        href="https://creativecommons.org/licenses/by/4.0/"
        target="_blank"
        rel="noreferrer"
      >
        Creative Commons Attribution 4.0
      </a>
      <h3>Further reading</h3>
      <a
        href="https://jeffnippard.com/blogs/news/how-to-build-muscle-explained-in-5-levels"
        target="_blank"
        rel="noreferrer"
      >
        Jeff Nippard on building muscle
      </a>
      <a
        href="https://jeffnippard.com/blogs/news/how-hard-should-you-train-to-build-muscle"
        target="_blank"
        rel="noreferrer"
      >
        Jeff Nippard on effort
      </a>
      <a
        href="https://pubmed.ncbi.nlm.nih.gov/41843416/"
        target="_blank"
        rel="noreferrer"
      >
        ACSM training recommendations
      </a>
      <a
        href="https://pubmed.ncbi.nlm.nih.gov/38595233/"
        target="_blank"
        rel="noreferrer"
      >
        Split vs. full-body research review
      </a>
    </div>
  );
}

export function Equipment({
  selected,
  save,
}: {
  selected: string[];
  save: (items: string[]) => void;
}) {
  const [items, setItems] = useState(selected);
  const all = items.length === equipment.length;
  return (
    <>
      <div className="heading">
        <span>Equipment for shuffle</span>
        <button
          className="today"
          onClick={() => setItems(all ? [] : equipment)}
        >
          {all ? "Clear all" : "Select all"}
        </button>
      </div>
      <div className="equipment">
        {equipment.map((item) => (
          <label key={item}>
            <input
              type="checkbox"
              checked={items.includes(item)}
              onChange={(e) =>
                setItems(
                  e.target.checked
                    ? [...items, item]
                    : items.filter((x) => x !== item),
                )
              }
            />
            {item}
          </label>
        ))}
      </div>
      <button
        className="action primary"
        disabled={!items.length}
        onClick={() => save(items)}
      >
        Done
      </button>
    </>
  );
}
