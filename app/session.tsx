import { Check, ChevronLeft, ChevronRight, Timer, X } from "lucide-react";
import { useState, useEffect } from "react";
import {
  plans,
  dateKey,
  formatSet,
  loggedSet,
  range,
  previous,
  time,
  title,
  exercise,
  type Session,
  type State,
} from "./training";
import { Demo } from "./ui";

function Rest({ end, skip }: { end: number; skip: () => void }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!end) return;
    tick(Date.now());
    const timer = setInterval(() => {
      tick(Date.now());
      if (Date.now() >= end) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [end]);
  if (now >= end) return null;
  return (
    <div className="rest" role="timer">
      <Timer />
      Rest {time(Math.ceil((end - now) / 1000))}
      <button onClick={skip}>Skip</button>
    </div>
  );
}
export function Tracker({
  session,
  history,
  update,
  finish,
  discard,
}: {
  session: Session;
  history: State["history"];
  update: (next: Session) => void;
  finish: () => void;
  discard: () => void;
}) {
  const { entries, lifts } = session;
  const [index, go] = useState(() =>
    Math.max(
      0,
      entries.findIndex((sets) => sets.some((s) => !s.done)),
    ),
  );
  const [confirm, setConfirm] = useState<"finish" | "discard">();
  const l = lifts[index];
  const past = previous(history, l.id);
  const count = entries.flat().filter((s) => s.done).length;
  const total = entries.flat().length;
  function edit(
    i: number,
    key: "weight" | "reps" | "done",
    value: boolean | string,
  ) {
    const next = entries.map((row) => row.slice());
    const item = { ...next[index][i], [key]: value };
    if (key !== "done") item.entered = true;

    next[index][i] = item;
    const restEnd =
      key === "done"
        ? value && count + 1 < total
          ? Date.now() + l.rest * 1000
          : 0
        : session.restEnd;
    update({ ...session, entries: next, restEnd });
  }
  if (confirm)
    return (
      <div className="confirm">
        <p>
          {confirm === "discard"
            ? "Discard this session and its logged sets?"
            : "Save this workout and move to the next day? Set details are optional."}
        </p>
        <div className="actions">
          <button className="action soft" onClick={() => setConfirm(undefined)}>
            Cancel
          </button>
          <button
            className="action primary"
            onClick={confirm === "discard" ? discard : finish}
          >
            {confirm === "discard" ? "Discard" : "Save workout"}
          </button>
        </div>
      </div>
    );
  return (
    <>
      <div className="exerciseNav">
        <button
          className="icon soft"
          disabled={!index}
          onClick={() => go(index - 1)}
          aria-label="Previous exercise"
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Current exercise"
          value={index}
          onChange={(e) => go(Number(e.target.value))}
        >
          {lifts.map((lift, i) => (
            <option key={lift.id} value={i}>
              {i + 1}. {title(lift.id)}
            </option>
          ))}
        </select>
        <button
          className="icon soft"
          disabled={index === lifts.length - 1}
          onClick={() => go(index + 1)}
          aria-label="Next exercise"
        >
          <ChevronRight />
        </button>
      </div>
      {exercise(l.id).media && <Demo key={l.id} id={l.id} />}
      <div className="tags">
        <span className="tag">
          {l.sets} × {range(l)}
          {l.unit === "reps" ? " reps" : ""}
        </span>
        <span className="tag">{time(l.rest)} rest</span>
        {l.unit === "reps" && (
          <span className="tag" title="Finish with one or two reps in reserve">
            1–2 RIR
          </span>
        )}
      </div>
      <div className="setGrid">
        <span>Set</span>
        <span>kg</span>
        <span>{l.unit}</span>
        <Check />
      </div>
      {entries[index].map((s, i) => (
        <div key={i} className="setGrid">
          <b>{i + 1}</b>
          <input
            aria-label={"Set " + (i + 1) + " weight"}
            type="text"
            onFocus={(e) => e.target.select()}
            inputMode="decimal"
            placeholder={past?.[i]?.done ? past[i].weight || "—" : "—"}
            disabled={s.done}
            value={s.weight}
            onChange={(e) => {
              const w = e.target.value.replace(",", ".");
              if (/^\d{0,4}(\.\d{0,3})?$/.test(w) && w !== ".")
                edit(i, "weight", w);
            }}
          />
          <input
            aria-label={"Set " + (i + 1) + " " + l.unit}
            type="text"
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            disabled={s.done}
            placeholder={String(l.min)}
            value={s.reps}
            onChange={(e) => {
              if (/^\d{0,4}$/.test(e.target.value))
                edit(i, "reps", e.target.value);
            }}
          />
          <button
            className={"icon " + (s.done ? "checked" : "soft")}
            aria-pressed={s.done}
            aria-label={"Complete set " + (i + 1)}
            onClick={() => edit(i, "done", !s.done)}
          >
            <Check />
          </button>
        </div>
      ))}
      <Rest
        end={session.restEnd}
        skip={() => update({ ...session, restEnd: 0 })}
      />
      <div className="actions">
        {index < lifts.length - 1 && (
          <button className="action soft" onClick={() => go(index + 1)}>
            Next
          </button>
        )}
        <button className="action primary" onClick={() => setConfirm("finish")}>
          Finish workout
        </button>
      </div>
      <button className="discard" onClick={() => setConfirm("discard")}>
        <X />
        Discard session
      </button>
    </>
  );
}

export function History({ history }: { history: State["history"] }) {
  const today = new Date();
  const [selected, select] = useState(() => new Date());
  const year = selected.getFullYear(),
    month = selected.getMonth();
  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const logs = new Map<string, State["history"]>();
  for (const session of history) {
    const key = session.date ?? dateKey(new Date(session.finished));
    if (!logs.has(key)) logs.set(key, []);
    logs.get(key)!.push(session);
  }
  const sessions = logs.get(dateKey(selected)) ?? [];
  function changeMonth(delta: number) {
    const next = new Date(year, month + delta, 1);
    select(
      next.getMonth() === today.getMonth() &&
        next.getFullYear() === today.getFullYear()
        ? today
        : next,
    );
  }
  return (
    <section className="subpage history">
      <div className="heading">
        <h1>History</h1>
        <button className="today" onClick={() => select(today)}>
          Today
        </button>
      </div>
      <div className="heading">
        <button
          className="icon soft"
          aria-label="Previous month"
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeft />
        </button>
        <h2 aria-live="polite">
          {first.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <button
          className="icon soft"
          aria-label="Next month"
          onClick={() => changeMonth(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const key = dateKey(date);
          const total = logs.get(key)?.length ?? 0;
          return (
            <button
              key={key}
              style={
                i === 0
                  ? { gridColumnStart: ((first.getDay() + 6) % 7) + 1 }
                  : undefined
              }
              aria-label={
                date.toLocaleDateString(undefined, { dateStyle: "long" }) +
                (total
                  ? ", " + total + (total === 1 ? " workout" : " workouts")
                  : "")
              }
              aria-pressed={key === dateKey(selected)}
              aria-current={key === dateKey(today) ? "date" : undefined}
              className={total ? "trained" : ""}
              onClick={() => select(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <h2>
        {selected.toLocaleDateString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </h2>
      {!sessions.length && <p>No workouts logged.</p>}
      {sessions.map((session) => {
        const plan = plans[session.plan];
        const detailed = session.entries.some((row) => row.some(loggedSet));
        return (
          <article key={session.finished}>
            <div className="heading">
              <h3>
                {plan.name} · {plan.days[session.day].name}
              </h3>
              <time>
                {new Date(session.finished).toLocaleTimeString(undefined, {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </time>
            </div>
            {!detailed && <p>Workout logged without set details.</p>}
            {session.lifts.map((l, i) => {
              const sets = session.entries[i].flatMap((s, j) =>
                loggedSet(s)
                  ? [
                      <div key={j}>
                        Set {j + 1} · {formatSet(s, l.unit)}
                      </div>,
                    ]
                  : [],
              );
              if (detailed && !sets.length) return null;
              return (
                <div className="logRow" key={l.id}>
                  <span>{title(l.id)}</span>
                  <div>{sets}</div>
                </div>
              );
            })}
          </article>
        );
      })}
    </section>
  );
}
