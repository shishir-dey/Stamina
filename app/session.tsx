import {
  Check,
  ChevronLeft,
  ChevronRight,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";
import {
  plans,
  dateKey,
  formatSet,
  loggedSet,
  prescription,
  planTitle,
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
  const [confirmDiscard, setConfirmDiscard] = useState(false);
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
        ? value && l.rest > 0 && count + 1 < total
          ? Date.now() + l.rest * 1000
          : 0
        : session.restEnd;
    update({ ...session, entries: next, restEnd });
  }
  if (confirmDiscard)
    return (
      <div className="confirm">
        <p>Discard this session and its logged sets?</p>
        <div className="actions">
          <button
            className="action soft"
            onClick={() => setConfirmDiscard(false)}
          >
            <X /> Cancel
          </button>
          <button className="action primary" onClick={discard}>
            <Trash2 /> Discard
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
            <option key={i} value={i}>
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
          {prescription(l)}
          {l.unit === "reps" && !l.open ? " reps" : ""}
        </span>
        {l.rest > 0 && <span className="tag">{time(l.rest)} rest</span>}
        {!plans[session.plan].days[session.day].fixed && l.unit === "reps" && (
          <span className="tag" title="Finish with one or two reps in reserve">
            1–2 RIR
          </span>
        )}
      </div>
      {l.note && <p>{l.note}</p>}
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
            placeholder={l.targets?.[i] ?? (l.open ? "—" : String(l.min))}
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
      {l.open && !l.label && (
        <button
          className="today"
          onClick={() => {
            const rows = entries.slice();
            rows[index] = [
              ...entries[index],
              { weight: "", reps: "", done: false },
            ];
            update({ ...session, entries: rows });
          }}
        >
          Add set
        </button>
      )}
      <Rest
        end={session.restEnd}
        skip={() => update({ ...session, restEnd: 0 })}
      />
      <div className="actions">
        {index < lifts.length - 1 && (
          <button className="action soft" onClick={() => go(index + 1)}>
            <ChevronRight /> Next
          </button>
        )}
        <button className="action primary" onClick={finish}>
          <Check /> Finish workout
        </button>
      </div>
      <button className="discard" onClick={() => setConfirmDiscard(true)}>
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
      <div className="historyCalendar">
        <div className="heading">
          <h1>History</h1>
          <button
            className="today"
            aria-label="Jump to today"
            onClick={() => select(today)}
          >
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
      </div>
      <section className="dayLog" aria-labelledby="log-date">
        <h2 id="log-date" aria-live="polite">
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
                  {planTitle(plan)} · {plan.days[session.day].name}
                </h3>
                <time>
                  {new Date(session.finished).toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </div>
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
                  <div className="logRow" key={i}>
                    <span>{title(l.id)}</span>
                    <div>{sets}</div>
                  </div>
                );
              })}
            </article>
          );
        })}
      </section>
    </section>
  );
}
