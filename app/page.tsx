import { useState, useMemo, lazy, Suspense } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Dumbbell,
  CalendarDays,
  CircleUserRound,
  Pin,
  Shuffle,
  SlidersHorizontal,
  Layers,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  plans,
  dateKey,
  equipment,
  shuffle,
  target,
  title,
  type Lift,
  type Session,
} from "./training";
import {
  Account,
  useWorkouts,
  useIdentity,
  hasEnrollmentLink,
} from "./account";
import { Equipment, Sheet, WorkoutRow, Library, Details, Guide } from "./ui";
import { History, Tracker } from "./session";
const Anatomy = lazy(() => import("./scene"));
const tabs = [
  ["Workout", Dumbbell],
  ["Plans", Layers],
  ["Library", BookOpen],
  ["History", CalendarDays],
  ["Account", CircleUserRound],
] as const;
type Panel =
  "equipment" | "guide" | "tracker" | "details" | "plan" | "reset" | "muscle";
export default function Home() {
  const id = useIdentity();
  if (id === undefined) return null;
  return <Workspace key={id ?? "guest"} userId={id} />;
}
function Workspace({ userId }: { userId: string | null }) {
  const { data, setData, account, status, blocked } = useWorkouts(userId);
  const [tab, setTab] = useState(!userId && hasEnrollmentLink() ? 4 : 0);
  const [panel, show] = useState<Panel>();
  const [selected, select] = useState(0);
  const [preview, previewPlan] = useState(0);
  const [muscle, setMuscle] = useState({ name: "", group: "" });
  const [filter, setFilter] = useState("");
  const [notice, notify] = useState<React.ReactNode>("");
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
  const gear = data.equipment ?? equipment;
  if (blocked) return status;
  function saveLifts(list: Lift[]) {
    notify("");
    setData({ ...data, edits: { ...edits, [key]: list } });
  }
  function randomize() {
    const next = shuffle(lifts, gear);
    const unchanged = next.filter(
      (l, i) => !l.pinned && l.id === lifts[i].id,
    ).length;
    saveLifts(next);
    if (unchanged)
      notify(
        unchanged === 1
          ? "One exercise kept because no matching alternative was available."
          : unchanged +
              " exercises kept because no matching alternatives were available.",
      );
  }
  function close() {
    show(undefined);
  }
  function navigate(next: number, initial = "") {
    close();
    notify("");
    setTab(next);
    setFilter(initial);
    window.scrollTo(0, 0);
  }
  function choose(id: number) {
    select(id);
    show("details");
  }
  function newSession(): Session {
    return {
      plan,
      day: index,
      lifts,
      started: Date.now(),
      restEnd: 0,
      entries: lifts.map((l) =>
        Array.from({ length: l.sets }, () => ({
          weight: "",
          reps: "",
          done: false,
        })),
      ),
    };
  }
  function start() {
    notify("");
    if (!active) setData({ ...data, active: newSession() });
    show("tracker");
  }
  function finish(session: Session) {
    const finished = Date.now();
    const next = (session.day + 1) % plans[session.plan].days.length;
    setData({
      ...data,
      active: undefined,
      plan: session.plan,
      days: { ...days, [session.plan]: next },
      history: [
        { ...session, finished, date: dateKey(new Date(finished)) },
        ...history,
      ],
    });
    navigate(0);
    notify(
      <>
        {plans[session.plan].days[session.day].name} logged in History.
        {!active && (
          <button
            className="today"
            onClick={() => {
              setData(data);
              notify("");
            }}
          >
            Undo
          </button>
        )}
      </>,
    );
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
          </div>
        </div>
      </header>
      {status}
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
                  <button
                    className={
                      "icon " +
                      (gear.length === equipment.length ? "soft" : "highlight")
                    }
                    aria-label="Select equipment"
                    title="Select equipment"
                    onClick={() => show("equipment")}
                  >
                    <SlidersHorizontal />
                  </button>
                  <button
                    className="icon soft"
                    aria-label="Shuffle workout"
                    title="Shuffle workout"
                    disabled={lifts.every((l) => l.pinned)}
                    onClick={randomize}
                  >
                    <Shuffle />
                  </button>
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
                    onClick={() => {
                      notify("");
                      setData({ ...data, days: { ...days, [plan]: i } });
                    }}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
              {notice && (
                <div className="notice" role="status">
                  {notice}
                </div>
              )}
              <div className="rows">
                {lifts.map((l) => (
                  <div className="lift" key={l.id}>
                    <WorkoutRow lift={l} open={() => choose(l.id)} />
                    <button
                      className="icon pin"
                      title={l.pinned ? "Unpin" : "Pin"}
                      aria-label={(l.pinned ? "Unpin " : "Pin ") + title(l.id)}
                      aria-pressed={!!l.pinned}
                      onClick={() =>
                        saveLifts(
                          lifts.map((item) =>
                            item === l ? { ...l, pinned: !l.pinned } : item,
                          ),
                        )
                      }
                    >
                      <Pin fill={l.pinned ? "currentColor" : "none"} />
                    </button>
                  </div>
                ))}
              </div>
              {!lifts.length && (
                <button className="action soft" onClick={() => navigate(2)}>
                  <Plus />
                  Add exercise
                </button>
              )}
              {(active || lifts.length > 0) && (
                <div className="actions start">
                  {!active && (
                    <button
                      className="action soft"
                      onClick={() => finish(newSession())}
                    >
                      <Check />
                      Log workout
                    </button>
                  )}
                  <button className="action primary" onClick={start}>
                    <Play fill="currentColor" />
                    {active
                      ? "Resume " + plans[active.plan].days[active.day].name
                      : "Start workout"}
                  </button>
                </div>
              )}
              {edits[key] && (
                <button className="discard" onClick={() => show("reset")}>
                  <RotateCcw /> Restore workout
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
        {tab === 3 && <History history={history} />}
        {tab === 4 && <Account {...account} />}
      </main>
      {panel === "guide" && (
        <Sheet name="Training guide" close={close}>
          <Guide schedule={current.schedule} />
        </Sheet>
      )}
      {panel === "equipment" && (
        <Sheet name="Equipment" close={close}>
          <Equipment
            selected={gear}
            save={(items) => {
              notify("");
              setData({ ...data, equipment: items });
              close();
            }}
          />
        </Sheet>
      )}
      {panel === "tracker" && active && (
        <Sheet name={plans[active.plan].days[active.day].name} close={close}>
          <Tracker
            session={active}
            history={history}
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
              saveLifts(list);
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
                notify("");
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
