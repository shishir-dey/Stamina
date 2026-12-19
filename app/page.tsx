import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Dumbbell,
  History as HistoryIcon,
  Layers,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  plans,
  previous,
  read,
  storageKey,
  target,
  title,
  type State,
  type Session,
} from "./training";
import { Sheet, WorkoutRow, Library, Details, Guide } from "./ui";
import { History, Tracker } from "./session";
const Anatomy = lazy(() => import("./scene"));
const tabs = [
  ["Workout", Dumbbell],
  ["Plans", Layers],
  ["Library", BookOpen],
] as const;
type Panel =
  "history" | "guide" | "tracker" | "details" | "plan" | "reset" | "muscle";
export default function Home() {
  const [data, setData] = useState<State>(read);
  const [tab, setTab] = useState(0);
  const [panel, show] = useState<Panel>();
  const [selected, select] = useState(0);
  const [preview, previewPlan] = useState(0);
  const [muscle, setMuscle] = useState({ name: "", group: "" });
  const [filter, setFilter] = useState("");
  const [storageError, setStorageError] = useState(false);
  const { plan, days, edits, active, history } = data;
  const current = plans[plan];
  const index = days[plan] || 0;
  const day = current.days[index];
  const key = plan + "-" + index;
  const lifts = edits[key] ?? day.lifts;
  const targets = useMemo(
    () => [...new Set(lifts.map((l) => target(l.id)))],
    [lifts],
  );
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [data]);
  function close() {
    show(undefined);
  }
  function navigate(next: number, initial = "") {
    close();
    setTab(next);
    setFilter(initial);
    window.scrollTo(0, 0);
  }
  function choose(id: number) {
    select(id);
    show("details");
  }
  function start() {
    if (!active) {
      const entries = lifts.map((l) => {
        const past = previous(history, l.id);
        return Array.from({ length: l.sets }, (_, i) => ({
          weight: past?.[i]?.done ? past[i].weight : "",
          reps: String(l.min),
          done: false,
        }));
      });
      setData({
        ...data,
        active: {
          plan,
          day: index,
          lifts,
          started: Date.now(),
          entries,
          restEnd: 0,
        },
      });
    }
    show("tracker");
  }
  function finish(session: Session) {
    const next = (session.day + 1) % plans[session.plan].days.length;
    setData({
      ...data,
      active: undefined,
      plan: session.plan,
      days: { ...days, [session.plan]: next },
      history: [{ ...session, finished: Date.now() }, ...history],
    });
    navigate(0);
  }
  function usePlan(id: number) {
    setData({ ...data, plan: id });
    navigate(0);
  }
  const previewData = plans[preview];
  const nav = (
    <nav aria-label="Main">
      {tabs.map(([label, Icon], i) => (
        <button
          key={label}
          aria-current={tab === i ? "page" : undefined}
          onClick={() => navigate(i)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => navigate(0)}>
            <img
              src={import.meta.env.BASE_URL + "logo.png"}
              alt=""
              width="48"
              height="48"
            />
            Stamina
          </button>
          {nav}
          <div className="utilities">
            <button
              className="icon"
              aria-label="Training guide"
              onClick={() => show("guide")}
            >
              <CircleHelp />
            </button>
            <button
              className="icon"
              aria-label="Workout history"
              onClick={() => show("history")}
            >
              <HistoryIcon />
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <div role="alert">
          Device storage unavailable. Changes will only last until you reload.
        </div>
      )}
      <main>
        {tab === 0 && (
          <div className="workout">
            <Suspense fallback={<div className="viewer" />}>
              <Anatomy
                targets={targets}
                back={day.back}
                onMuscle={(m) => {
                  setMuscle(m);
                  show("muscle");
                }}
              />
            </Suspense>
            <section className="routine">
              <div className="heading">
                <h1>
                  <button onClick={() => navigate(1)}>
                    {current.name}
                    <ChevronDown />
                  </button>
                </h1>
                <div className="tools">
                  {edits[key] && (
                    <button
                      className="icon soft"
                      aria-label="Restore workout"
                      onClick={() => show("reset")}
                    >
                      <RotateCcw />
                    </button>
                  )}
                  <button
                    className="icon soft"
                    aria-label="Add exercise"
                    onClick={() => navigate(2)}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
              <div className="days" aria-label="Sessions">
                {current.days.map((d, i) => (
                  <button
                    key={d.name}
                    aria-pressed={i === index}
                    onClick={() =>
                      setData({ ...data, days: { ...days, [plan]: i } })
                    }
                  >
                    {d.name}
                  </button>
                ))}
              </div>
              <div className="rows">
                {lifts.map((l) => (
                  <WorkoutRow key={l.id} lift={l} open={() => choose(l.id)} />
                ))}
              </div>
              {!lifts.length && (
                <button className="action soft" onClick={() => navigate(2)}>
                  <Plus />
                  Add exercise
                </button>
              )}
              {(active || lifts.length > 0) && (
                <button className="action primary start" onClick={start}>
                  <Play fill="currentColor" />
                  {active
                    ? "Resume " + plans[active.plan].days[active.day].name
                    : "Start workout"}
                </button>
              )}
            </section>
          </div>
        )}
        {tab === 1 && (
          <section className="subpage">
            <h1>Workout Plans</h1>
            {plans.map((p, i) => (
              <button
                key={p.name}
                className="listRow planRow"
                onClick={() => {
                  previewPlan(i);
                  show("plan");
                }}
              >
                <span className="rowTitle">
                  {p.name}
                  {i === plan && <Check className="tick" />}
                </span>
                <span>{p.days.length} days</span>
                <ChevronRight className="arrow" />
              </button>
            ))}
          </section>
        )}
        {tab === 2 && (
          <Library
            key={filter}
            initial={filter}
            day={day.name}
            lifts={lifts}
            choose={choose}
          />
        )}
      </main>
      {panel === "guide" && (
        <Sheet name="Training guide" close={close}>
          <Guide schedule={current.schedule} />
        </Sheet>
      )}
      {panel === "history" && (
        <Sheet name="Workout history" close={close}>
          <History history={history} />
        </Sheet>
      )}
      {panel === "tracker" && active && (
        <Sheet name={plans[active.plan].days[active.day].name} close={close}>
          <Tracker
            session={active}
            update={(s) => setData({ ...data, active: s })}
            finish={() => finish(active)}
            discard={() => {
              setData({ ...data, active: undefined });
              close();
            }}
          />
        </Sheet>
      )}
      {panel === "details" && (
        <Sheet name={title(selected)} close={close}>
          <Details
            id={selected}
            day={day.name}
            lifts={lifts}
            history={history}
            save={(list) => {
              setData({ ...data, edits: { ...edits, [key]: list } });
              close();
            }}
          />
        </Sheet>
      )}
      {panel === "plan" && (
        <Sheet name={previewData.name} close={close}>
          <p>{previewData.schedule}</p>
          {previewData.days.map((d, i) => (
            <details key={i}>
              <summary>{d.name}</summary>
              {(edits[preview + "-" + i] ?? d.lifts).map((l) => (
                <p key={l.id}>
                  {title(l.id)} · {l.sets} × {l.min}–{l.max} {l.unit}
                </p>
              ))}
            </details>
          ))}
          <div className="actions">
            <button className="action primary" onClick={() => usePlan(preview)}>
              {preview === plan ? "View workout" : "Use plan"}
            </button>
          </div>
        </Sheet>
      )}
      {panel === "reset" && (
        <Sheet name={"Restore " + day.name + "?"} close={close}>
          <p>This replaces your edits with the original exercises and sets.</p>
          <div className="actions">
            <button className="action soft" onClick={close}>
              Cancel
            </button>
            <button
              className="action primary"
              onClick={() => {
                const copy = { ...edits };
                delete copy[key];
                setData({ ...data, edits: copy });
                close();
              }}
            >
              Restore
            </button>
          </div>
        </Sheet>
      )}
      {panel === "muscle" && (
        <Sheet name={muscle.name} close={close}>
          {lifts
            .filter((l) => target(l.id) === muscle.group)
            .map((l) => (
              <WorkoutRow key={l.id} lift={l} open={() => choose(l.id)} />
            ))}
          <div className="actions">
            <button
              className="action primary"
              onClick={() => navigate(2, muscle.group)}
            >
              {muscle.group
                ? "Browse " + muscle.group.toLowerCase() + " exercises"
                : "Exercise library"}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
