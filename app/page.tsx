import {
  useState,
  useMemo,
  useCallback,
  lazy,
  Suspense,
  useRef,
  useLayoutEffect,
  Fragment,
} from "react";
import {
  X,
  Check,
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
  splitGroups,
  planTitle,
  prescription,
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
const firstProfile = splitGroups.findIndex((g) => plans[g.ids[0]].variant);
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
  const [tab, setTab] = useState<Tab>(signInFailed ? "Account" : "Today");
  const [panel, show] = useState<Panel>();
  const [selected, select] = useState<{ id: number; fixed?: Lift }>({ id: 0 });
  const [muscle, setMuscle] = useState({ name: "", group: "" });
  const [notice, notify] = useState<React.ReactNode>("");
  const onRemoteChange = useCallback(() => {
    // The undo action and editors refer to the previous workout snapshot.
    notify("");
    show(undefined);
  }, []);
  const { data, setData, account, status, blocked } = useWorkouts(
    userId,
    onRemoteChange,
  );
  const { plan, days, edits, active, history } = data;
  const current = plans[plan];
  const index = days[plan] || 0;
  const day = current.days[index];
  const key = plan + "-" + index;
  const lifts = day.fixed ? day.lifts : (edits[key] ?? day.lifts);
  const selectedSplit = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = selectedSplit.current;
    const list = row?.parentElement;
    if (
      list &&
      row &&
      list.scrollHeight > list.clientHeight &&
      (row.offsetTop < list.scrollTop ||
        row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
    ) {
      list.scrollTop =
        row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    }
  }, [tab, plan, blocked]);
  const targets = useMemo(
    () => [...new Set(lifts.map((l) => target(l.id)))],
    [lifts],
  );
  const gear = data.equipment ?? equipment;
  if (blocked) return status;
  function saveLifts(list: Lift[]) {
    if (day.fixed) return;
    notify("");
    setData({ ...data, edits: { ...edits, [key]: list } });
  }
  function randomize() {
    if (day.fixed) return;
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
  function choose(id: number, fixed?: Lift) {
    select({ id, fixed });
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
    const next = plans[id];
    setData({
      ...data,
      plan: id,
      variants: next.variant
        ? { ...data.variants, [next.name]: id }
        : data.variants,
    });
    if (window.matchMedia("(min-width: 761px)").matches) window.scrollTo(0, 0);
  }
  function selectDay(i: number) {
    notify("");
    setData({ ...data, days: { ...days, [plan]: i } });
  }
  const size = current.days.length / (current.blocks?.length ?? 1);
  const block = Math.floor(index / size);
  const startIndex = block * size;
  const sessions = current.days.slice(startIndex, startIndex + size);
  const sessionButtons = size > 1 && (
    <div
      className="days"
      role="group"
      aria-label="Training day"
      style={{ flexGrow: size }}
    >
      {sessions.map((d, i) => (
        <button
          key={i}
          aria-pressed={i + startIndex === index}
          onClick={() => selectDay(i + startIndex)}
          aria-label={current.variant ? d.tab + " · " + d.name : undefined}
        >
          {d.tab ?? d.name}
        </button>
      ))}
    </div>
  );
  const dayPicker = (
    <>
      {current.variant && tab === "Today" && (
        <div className="variant">{current.variant}</div>
      )}
      {current.blocks ? (
        <div className="sessionPicker">
          <div
            className="days"
            role="group"
            aria-label="Training block"
            style={{ flexGrow: current.blocks.length }}
          >
            {current.blocks.map((name, i) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={i === block}
                onClick={() => selectDay(i * size + (index % size))}
              >
                <span className="fullLabel">{name}</span>
                <span className="shortLabel">
                  {name.replace(/^Day |^Rotation /, "").replace(/^Week /, "W")}
                </span>
              </button>
            ))}
          </div>
          {sessionButtons}
        </div>
      ) : (
        sessionButtons
      )}
      {current.variant && (
        <>
          <div className="focus">
            <strong>{day.name}</strong>
            {day.video && (
              <a href={day.video} target="_blank" rel="noreferrer">
                Watch
              </a>
            )}
          </div>
          {day.note && <p>{day.note}</p>}
          {!day.fixed && !edits[key] && (
            <p className="suggested">Suggested exercises</p>
          )}
        </>
      )}
    </>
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
                  {!day.fixed && (
                    <button
                      className={
                        "icon " +
                        (gear.length === equipment.length
                          ? "soft"
                          : "highlight")
                      }
                      aria-label="Select equipment"
                      title="Select equipment"
                      onClick={() => show("equipment")}
                    >
                      <SlidersHorizontal />
                    </button>
                  )}
                  <button
                    className="icon soft"
                    aria-label="Shuffle workout"
                    title={day.fixed ? "Fixed workout" : "Shuffle workout"}
                    disabled={day.fixed || lifts.every((l) => l.pinned)}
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
                {lifts.map((l, i) => (
                  <div className="lift" key={i}>
                    <WorkoutRow
                      lift={l}
                      open={() => choose(l.id, day.fixed ? l : undefined)}
                    />
                    <button
                      className="icon pin"
                      disabled={day.fixed}
                      title={
                        day.fixed ? "Fixed workout" : l.pinned ? "Unpin" : "Pin"
                      }
                      aria-label={
                        (day.fixed ? "Pinned " : l.pinned ? "Unpin " : "Pin ") +
                        title(l.id)
                      }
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
                {splitGroups.map(({ name, ids }, i) => {
                  const selected = ids.includes(plan);
                  const remembered = data.variants?.[name] ?? ids[0];
                  const id = ids.includes(remembered) ? remembered : ids[0];
                  const p = plans[selected ? plan : id];
                  return (
                    <Fragment key={name}>
                      {i === firstProfile && <h2>Profiles</h2>}
                      <div
                        className="splitOption"
                        ref={selected ? selectedSplit : undefined}
                      >
                        <PlanRow
                          name={name}
                          detail={
                            ids.length > 1
                              ? ids.length + " plans"
                              : (p.blocks
                                  ? p.days.length / p.blocks.length
                                  : p.days.length) + " days"
                          }
                          selected={selected}
                          onClick={() => selectSplit(selected ? plan : id)}
                        />
                        {p.variant && (
                          <ul
                            className="programmeList"
                            aria-label={name + " plans"}
                          >
                            {ids.map((id) => (
                              <li key={id}>
                                <button
                                  aria-pressed={plan === id}
                                  onClick={() => selectSplit(id)}
                                >
                                  {plans[id].variant}
                                  {plan === id && <Check aria-hidden="true" />}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </Fragment>
                  );
                })}
              </div>
            </section>
            <section className="library" aria-label="Exercise library">
              <h2>{current.variant ? current.name : "Exercise Library"}</h2>
              {dayPicker}
              {day.fixed ? (
                <div className="libraryList">
                  {lifts.map((l, i) => (
                    <PlanRow
                      key={i}
                      name={title(l.id)}
                      detail={prescription(l)}
                      selected
                      day={day.name}
                      onClick={() => choose(l.id, l)}
                    />
                  ))}
                </div>
              ) : (
                <Library
                  key={key}
                  day={day.name}
                  lifts={lifts}
                  choose={choose}
                />
              )}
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
        <Sheet name={title(selected.id)} close={close}>
          <Details
            id={selected.id}
            fixed={selected.fixed}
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
        <Sheet name={planTitle(current)} close={close}>
          <p>{current.schedule}</p>
          {current.days.map((d, i) => (
            <details key={i}>
              <summary>
                {i + 1}. {d.name}
              </summary>
              {d.note && <p>{d.note}</p>}
              {current.variant && !d.fixed && <p>Suggested exercises</p>}
              {(d.fixed ? d.lifts : (edits[plan + "-" + i] ?? d.lifts)).map(
                (l, j) => (
                  <p key={j}>
                    {title(l.id)} · {prescription(l)} {l.note}
                  </p>
                ),
              )}
            </details>
          ))}
          {current.sources && (
            <details className="credits">
              <summary>Sources</summary>
              {Object.entries(current.sources).map(([text, url]) => (
                <p key={text}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {text}
                  </a>
                </p>
              ))}
            </details>
          )}
          {!day.fixed && edits[key] && (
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
            .map((l, i) => (
              <WorkoutRow
                key={i}
                lift={l}
                open={() => choose(l.id, day.fixed ? l : undefined)}
              />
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
