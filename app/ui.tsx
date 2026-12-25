import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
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
  prescription,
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
      <span className="range">{prescription(lift)}</span>
      <ChevronRight className="arrow" />
    </button>
  );
}

export function PlanRow({
  name,
  detail,
  selected,
  onClick,
  day,
}: {
  name: string;
  detail: string;
  selected: boolean;
  onClick: () => void;
  day?: string;
}) {
  return (
    <button
      className={
        day ? (selected ? "listRow included" : "listRow") : "listRow split"
      }
      aria-pressed={day ? undefined : selected}
      aria-description={day && selected ? "Selected for " + day : undefined}
      onClick={onClick}
    >
      <span className="rowTitle">{name}</span>
      <span className="rowDetail">{detail}</span>
      <span className={"mini icon " + (selected ? "primary" : "soft")}>
        {selected ? <Check /> : <Plus />}
      </span>
    </button>
  );
}

const muscles = [...new Set(exercises.map((e) => e.muscle))].sort();
export function Library({
  lifts,
  choose,
  day,
}: {
  lifts: Lift[];
  choose: (id: number) => void;
  day: string;
}) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("");
  const [gear, setGear] = useState("");
  const [limit, setLimit] = useState(30);
  const selected = new Set(lifts.map((lift) => lift.id));
  const words = query.toLowerCase().trim().split(/\s+/);
  // Show this day's exercises in workout order, once each, within the library.
  const ordered = [
    ...lifts.map((l) => exercise(l.id)),
    ...exercises.filter((e) => !selected.has(e.id)),
  ];
  const results = ordered.filter(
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
    <>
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
        {results.slice(0, limit).map((e) => (
          <PlanRow
            key={e.id}
            name={e.name}
            detail={target(e.id)}
            selected={selected.has(e.id)}
            day={day}
            onClick={() => choose(e.id)}
          />
        ))}
      </div>
      {results.length > limit && (
        <button className="action soft" onClick={() => setLimit((n) => n + 30)}>
          <ChevronDown /> Show more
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
            <X /> Clear filters
          </button>
        </div>
      )}
    </>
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
  fixed,
  lifts,
  save,
  day,
  history,
}: {
  id: number;
  fixed?: Lift;
  lifts: Lift[];
  save: (list: Lift[]) => void;
  day: string;
  history: State["history"];
}) {
  const index = lifts.findIndex((l) => l.id === id);
  const [draft, change] = useState(fixed ?? lifts[index] ?? defaults(id));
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
      {fixed ? (
        <>
          <p>
            {fixed.open && !fixed.label
              ? "Sets and reps are open."
              : prescription(fixed)}
          </p>
          {fixed.note && <p>{fixed.note}</p>}
        </>
      ) : (
        <>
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
            set={(min) =>
              change({ ...draft, min, max: Math.max(min, draft.max) })
            }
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
              {index < 0 ? <Plus /> : <Check />}
              {index < 0 ? "Add to " + day : "Save changes"}
            </button>
          </div>
        </>
      )}
    </>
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
        <Check /> Done
      </button>
    </>
  );
}
