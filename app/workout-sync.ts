import { emptyState, type State } from "./training.ts";

export type WorkoutRow = { revision: string; data: State };
export type SyncStatus =
  | "ready"
  | "loading"
  | "loadError"
  | "refreshError"
  | "saving"
  | "saveError"
  | "settingsConflict"
  | "conflict"
  | "localError";

type Store = {
  load: (unlessRevision?: string) => Promise<WorkoutRow | null>;
  save: (row: WorkoutRow, expected?: string) => Promise<boolean>;
};

// JSONB may reorder object keys, and the browser omits undefined properties.
function equal(a: unknown, b: unknown) {
  if (a === b) return true;
  const canonical = (value: unknown) =>
    JSON.stringify(value, (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((key) => [key, v[key]]),
          )
        : v,
    );
  return canonical(a) === canonical(b);
}

// Reconcile independent settings against the last confirmed revision. Treat
// each day's ordered exercise list and the active workout as atomic values.
export function mergeChanges(
  base: State,
  local: State,
  remote: State,
  preference?: "local" | "remote",
) {
  let conflict = false;
  function choose<T>(before: T, mine: T, theirs: T, setting = true): T {
    if (equal(mine, before)) return theirs;
    if (equal(theirs, before) || equal(mine, theirs)) return mine;
    if (setting && preference) return preference === "local" ? mine : theirs;
    conflict = true;
    return theirs;
  }
  function mergeMap<T>(
    before: Record<string, T> = {},
    mine: Record<string, T> = {},
    theirs: Record<string, T> = {},
  ) {
    const merged = { ...theirs };
    for (const key of Object.keys({ ...before, ...mine })) {
      const value = choose(before[key], mine[key], theirs[key]);
      if (value === undefined) delete merged[key];
      else merged[key] = value;
    }
    return merged;
  }
  const data: State = {
    ...remote,
    plan: choose(base.plan, local.plan, remote.plan),
    days: mergeMap(base.days, local.days, remote.days),
    variants: mergeMap(base.variants, local.variants, remote.variants),
    edits: mergeMap(base.edits, local.edits, remote.edits),
    equipment: choose(base.equipment, local.equipment, remote.equipment),
    active: choose(base.active, local.active, remote.active, false),
    history: choose(base.history, local.history, remote.history, false),
  };
  return conflict ? null : data;
}

export function createWorkoutSync(
  store: Store,
  receive: (data: State) => void,
  status: (state: SyncStatus) => void,
  paused: () => boolean,
) {
  let saved: WorkoutRow | null = null;
  let pending: State | null = null;
  let uncertain: WorkoutRow | null = null;
  let initialized = false;
  let writing = false;
  let reading = false;
  let stopped = false;
  let conflict: WorkoutRow | null = null;
  let generation = 0;

  async function flush() {
    if (stopped || writing || conflict || !pending) return;
    writing = true;
    status("saving");
    try {
      let retries = 0;
      while (pending && !stopped) {
        const row: WorkoutRow = {
          data: pending,
          revision: crypto.randomUUID(),
        };
        const success = await store
          .save(row, saved?.revision)
          .catch((error) => {
            uncertain = row;
            throw error;
          });
        if (stopped) return;
        if (success) {
          saved = row;
          uncertain = null;
          if (pending === row.data) pending = null;
          continue;
        }
        // Another device saved first, or our previous response was lost.
        const latest = await store.load();
        if (stopped) return;
        if (!latest || ++retries > 3) throw Error("Could not confirm revision");
        if (latest.revision === uncertain?.revision) {
          saved = latest;
          if (pending === uncertain.data) pending = null;
          uncertain = null;
          continue;
        }
        const merged = mergeChanges(
          saved?.data ?? emptyState(),
          pending,
          latest.data,
        );
        if (!merged) {
          conflict = latest;
          const settingsOnly = mergeChanges(
            saved?.data ?? emptyState(),
            pending,
            latest.data,
            "remote",
          );
          status(settingsOnly ? "settingsConflict" : "conflict");
          return;
        }
        saved = latest;
        uncertain = null;
        pending = equal(merged, latest.data) ? null : merged;
        receive(merged);
      }
      if (!stopped) status("ready");
    } catch {
      if (!stopped) status("saveError");
    } finally {
      writing = false;
    }
  }

  async function refresh() {
    if (stopped || conflict) return;
    if (pending) return flush();
    if (reading || (initialized && paused())) return;
    reading = true;
    const started = generation;
    if (!initialized) status("loading");
    try {
      const row = await store.load(saved?.revision);
      // A local edit or open editor takes precedence over a delayed read.
      if (stopped || started !== generation || (initialized && paused()))
        return;
      if (!initialized || (row && row.revision !== saved?.revision)) {
        saved = row;
        receive(row?.data ?? emptyState());
        initialized = true;
      }
      status("ready");
    } catch {
      if (!stopped && started === generation)
        status(initialized ? "refreshError" : "loadError");
    } finally {
      reading = false;
    }
  }

  return {
    refresh,
    change(next: State) {
      generation++;
      pending = next;
      return flush();
    },
    resolve(preference: "local" | "remote") {
      if (stopped || !conflict || !pending) return;
      const merged = mergeChanges(
        saved?.data ?? emptyState(),
        pending,
        conflict.data,
        preference,
      );
      if (!merged) return;
      saved = conflict;
      conflict = null;
      uncertain = null;
      receive(merged);
      pending = equal(merged, saved.data) ? null : merged;
      if (!pending) status("ready");
      else return flush();
    },
    stop() {
      stopped = true;
    },
  };
}
