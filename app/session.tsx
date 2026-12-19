import { Check, ChevronLeft, ChevronRight, Timer, X } from "lucide-react";
import { useState, useEffect } from "react";
import {
  plans,
  range,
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
  update,
  finish,
  discard,
}: {
  session: Session;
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
  const count = entries.flat().filter((s) => s.done).length;
  const total = entries.flat().length;
  function edit(
    i: number,
    key: "weight" | "reps" | "done",
    value: boolean | string,
  ) {
    const next = entries.map((row) => row.slice());
    const item = { ...next[index][i], [key]: value };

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
            : count +
              " of " +
              total +
              " sets complete. Save completed sets and advance to the next workout?"}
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
            placeholder="—"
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
            disabled={!Number(s.reps)}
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
        <button
          className="action primary"
          disabled={!count}
          onClick={() => setConfirm("finish")}
        >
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
  return history.length ? (
    history.map((session) => {
      const plan = plans[session.plan];
      return (
        <details key={session.started}>
          <summary>
            {plan.days[session.day].name} ·{" "}
            {new Date(session.finished).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </summary>
          <p>{plan.name}</p>
          {session.lifts.map((l, i) => {
            const done = session.entries[i].filter((s) => s.done);
            if (!done.length) return null;
            return (
              <p key={i}>
                <strong>{title(l.id)}</strong>
                <br />
                {done
                  .map(
                    (s) =>
                      (s.weight ? s.weight + " kg × " : "") +
                      s.reps +
                      " " +
                      l.unit,
                  )
                  .join(", ")}
              </p>
            );
          })}
        </details>
      );
    })
  ) : (
    <p className="empty">No completed workouts yet.</p>
  );
}
