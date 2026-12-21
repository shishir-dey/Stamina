import { useState, useMemo, lazy, Suspense } from "react";
import {
  X,
  Info,
  Dumbbell,
  CalendarDays,
  CircleUserRound,
  Pin,
  Shuffle,
  SlidersHorizontal,
  Layers,
  Play,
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
import { Account, useWorkouts, useIdentity, type Identity } from "./account";
import { Equipment, Sheet, WorkoutRow, Library, Details, PlanRow } from "./ui";
import { History, Tracker } from "./session";
const Anatomy = lazy(() => import("./scene"));
const tabs = [
  ["Today", Dumbbell],
  ["Plans", Layers],
  ["History", CalendarDays],
  ["Account", CircleUserRound],
] as const;
type Tab = (typeof tabs)[number][0];
type Panel = "equipment" | "tracker" | "details" | "plan" | "reset" | "muscle";
export default function Home() {
  const identity = useIdentity();
  if (!identity) return null;
  return <Workspace key={identity.userId ?? "guest"} {...identity} />;
}
function Workspace({ userId, signInFailed }: Identity) {
  const { data, setData, account, status, blocked } = useWorkouts(userId);
  const [tab, setTab] = useState<Tab>(signInFailed ? "Account" : "Today");
  const [panel, show] = useState<Panel>();
  const [selected, select] = useState(0);
  const [muscle, setMuscle] = useState({ name: "", group: "" });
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
  function navigate(next: Tab) {
    close();
    notify("");
    setTab(next);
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
    navigate("Today");
    notify(
      <>
        {plans[session.plan].days[session.day].name} logged in History.
        <button
          className="today"
          onClick={() => {
            setData(data);
            notify("");
          }}
        >
          Undo
        </button>
      </>,
    );
  }
  function selectSplit(id: number) {
    if (id === plan) return;
    setData({ ...data, plan: id });
    window.scrollTo(0, 0);
  }
  const dayPicker = (
    <div className="days" role="group" aria-label="Training day">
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
  );
  const nav = (
    <nav aria-label="Main">
      {tabs.map(([label, Icon]) => (
        <button
          key={label}
          aria-current={tab === label ? "page" : undefined}
          onClick={() => navigate(label)}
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
          <button className="brand" onClick={() => navigate("Today")}>
            <img
              src={import.meta.env.BASE_URL + "logo.png"}
              alt=""
              width="48"
              height="48"
            />
            Stamina
          </button>
          {nav}
        </div>
      </header>
      {status}
      <main>
        {tab === "Today" && (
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
                <h1>{current.name}</h1>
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
                </div>
              </div>
              {dayPicker}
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
              {!lifts.length && <p>No exercises planned for {day.name}.</p>}
              {(active || lifts.length > 0) && (
                <button className="primary start" onClick={start}>
                  <Play fill="currentColor" />
                  {active
                    ? "Resume " + plans[active.plan].days[active.day].name
                    : "Start workout"}
                </button>
              )}
            </section>
          </div>
        )}
        {tab === "Plans" && (
          <div className="plans">
            <section className="splits" aria-label="Training split">
              <div className="heading">
                <h1>Splits</h1>
                <button
                  className="icon"
                  aria-label="Split overview"
                  onClick={() => show("plan")}
                >
                  <Info />
                </button>
              </div>
              <div className="splitList">
                {plans.map((p, i) => (
                  <PlanRow
                    key={p.name}
                    name={p.name}
                    detail={p.days.length + " days"}
                    selected={i === plan}
                    onClick={() => selectSplit(i)}
                  />
                ))}
              </div>
            </section>
            <section className="library" aria-label="Exercise library">
              <h2>Exercise Library</h2>
              {dayPicker}
              <Library key={key} day={day.name} lifts={lifts} choose={choose} />
            </section>
          </div>
        )}
        {tab === "History" && <History history={history} />}
        {tab === "Account" && (
          <Account {...account} signInFailed={signInFailed} />
        )}
      </main>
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
        <Sheet name={current.name} close={close}>
          <p>{current.schedule}</p>
          {current.days.map((d, i) => (
            <details key={i}>
              <summary>{d.name}</summary>
              {(edits[plan + "-" + i] ?? d.lifts).map((l) => (
                <p key={l.id}>
                  {title(l.id)} · {l.sets} × {l.min}–{l.max} {l.unit}
                </p>
              ))}
            </details>
          ))}
          {edits[key] && (
            <button className="discard" onClick={() => show("reset")}>
              <RotateCcw /> Restore {day.name}
            </button>
          )}
        </Sheet>
      )}
      {panel === "reset" && (
        <Sheet name={"Restore " + day.name + "?"} close={close}>
          <p>This replaces your edits with the original exercises and sets.</p>
          <div className="actions">
            <button className="action soft" onClick={close}>
              <X /> Cancel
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
              <RotateCcw /> Restore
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
          {!targets.includes(muscle.group) && (
            <p>No exercises for this muscle on {day.name}.</p>
          )}
          <details className="credits">
            <summary>Anatomy credits</summary>
            <p>
              <a
                href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html"
                target="_blank"
                rel="noreferrer"
              >
                BodyParts3D 4.0
              </a>{" "}
              © The Database Center for Life Science,{" "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
              . Adapted with muscle filtering, compression and workout colors.
            </p>
          </details>
        </Sheet>
      )}
    </>
  );
}
