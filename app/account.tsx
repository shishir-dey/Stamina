import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { LogOut } from "lucide-react";
import config from "./supabase.json";
import {
  emptyState,
  read,
  storageKey,
  isWorkoutState,
  type State,
} from "./training";
import { createWorkoutSync, type SyncStatus } from "./workout-sync";

const local = import.meta.env.DEV && import.meta.env.VITE_LOCAL_SUPABASE_KEY;
const url = local ? "http://127.0.0.1:54321" : config.url;
const key = local || config.key;
const params = new URLSearchParams(location.search);
const returning =
  params.has("code") ||
  params.has("error") ||
  /[#&]error(?:_code)?=/.test(location.hash);
const client = createClient(url, key, {
  auth: { flowType: "pkce", storageKey: "stamina.google.v1" },
});

export type Identity = { userId: string | null; signInFailed: boolean };
export function useIdentity() {
  const [identity, setIdentity] = useState<Identity>();
  useEffect(() => {
    // Supabase finishes the PKCE exchange before reporting the initial session.
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const callback = returning && event === "INITIAL_SESSION";
      if (callback) history.replaceState(history.state, "", location.pathname);
      setIdentity({
        userId: session?.user.id ?? null,
        signInFailed: callback && !session,
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return identity;
}

type AccountProps = Identity & { pending: boolean; sync: SyncStatus };
export function Account({ userId, pending, sync, signInFailed }: AccountProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    signInFailed ? "Google sign-in wasn’t completed. Try again." : "",
  );

  async function authenticate() {
    setBusy(true);
    setError("");
    try {
      const result = userId
        ? await client.auth.signOut({ scope: "local" })
        : await client.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: new URL(import.meta.env.BASE_URL, location.origin)
                .href,
            },
          });
      if (result.error) throw result.error;
    } catch {
      setError(
        userId
          ? "Couldn’t sign out. Try again."
          : "Couldn’t sign in with Google. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="subpage account">
      <h1>Account</h1>
      {userId ? (
        <>
          <h2>Signed in with Google</h2>
          <p>
            {sync === "ready"
              ? "Workouts and settings synced."
              : sync === "saving"
                ? "Saving changes…"
                : "Sync paused."}
          </p>
          <button
            className="action soft"
            disabled={busy || pending}
            onClick={authenticate}
          >
            <LogOut />
            Sign out
          </button>
        </>
      ) : (
        <>
          <h2>Guest</h2>
          <p>
            Signing in deletes guest workouts, history and edits in this
            browser. They won’t transfer to your account.
          </p>
          <button
            className="googleSignIn"
            disabled={busy}
            onClick={authenticate}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.76h3.57c2.08-1.92 3.28-4.74 3.28-8.08z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.67l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09A6.59 6.59 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A10.94 10.94 0 0 0 1 12c0 1.77.43 3.44 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
              />
            </svg>
            Sign in with Google
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function useWorkouts(userId: string | null, onRemoteChange: () => void) {
  const [data, update] = useState<State>(() =>
    userId ? emptyState() : read(),
  );
  const [sync, setSync] = useState<SyncStatus>(userId ? "loading" : "ready");
  const cloud = useRef<ReturnType<typeof createWorkoutSync> | null>(null);

  useEffect(() => {
    if (!userId) return;
    let initial = true;
    const account = createWorkoutSync(
      {
        async load(revision) {
          const query = client
            .from("workout_state")
            .select("data,revision")
            .eq("user_id", userId);
          // Unchanged rows return no payload, including the workout history.
          if (revision) query.neq("revision", revision);
          const { data: row, error } = await query.maybeSingle();
          if (error) throw error;
          if (row && (!row.revision || !isWorkoutState(row.data)))
            throw Error("Invalid workout state");
          return row;
        },
        async save(row, expected) {
          const table = client.from("workout_state");
          const query = expected
            ? table.update(row).eq("user_id", userId).eq("revision", expected)
            : table.insert({ ...row, user_id: userId });
          const { data: result, error } = await query
            .select("revision")
            .maybeSingle();
          if (error && error.code !== "23505") throw error;
          return result?.revision === row.revision;
        },
      },
      (next) => {
        if (initial) {
          localStorage.removeItem(storageKey);
          initial = false;
        } else onRemoteChange();
        update(next);
      },
      setSync,
      () => document.hidden || !!document.querySelector("dialog[open]"),
    );
    cloud.current = account;
    const refresh = () => {
      if (!document.hidden) void account.refresh();
    };
    void account.refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    const timer = window.setInterval(refresh, 20000);
    return () => {
      account.stop();
      cloud.current = null;
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
      window.clearInterval(timer);
    };
  }, [userId, onRemoteChange]);

  function setData(next: State) {
    update(next);
    if (userId) {
      void cloud.current?.change(next);
    } else {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        setSync("ready");
      } catch {
        setSync("localError");
      }
    }
  }
  function retry() {
    void cloud.current?.refresh();
  }
  const pending = [
    "saving",
    "saveError",
    "settingsConflict",
    "conflict",
  ].includes(sync);
  useEffect(() => {
    if (!pending) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);
  const status =
    sync === "loading" ? (
      <p className="empty">Loading workouts…</p>
    ) : sync === "loadError" ? (
      <div role="alert">
        Couldn’t load workouts. <button onClick={retry}>Retry</button>
        <button onClick={() => client.auth.signOut({ scope: "local" })}>
          Sign out
        </button>
      </div>
    ) : sync === "localError" ? (
      <div role="alert">
        Device storage unavailable. Changes will only last until you reload.
      </div>
    ) : sync === "refreshError" ? (
      <div role="alert">
        Couldn’t check for newer settings.{" "}
        <button onClick={retry}>Retry</button>
      </div>
    ) : sync === "saveError" ? (
      <div role="alert">
        Changes haven’t been saved. <button onClick={retry}>Retry</button>
      </div>
    ) : sync === "settingsConflict" ? (
      <div role="alert">
        The same settings changed on two devices. Which changes should be kept?
        <button onClick={() => cloud.current?.resolve("local")}>
          This device
        </button>
        <button onClick={() => cloud.current?.resolve("remote")}>
          Other device
        </button>
      </div>
    ) : sync === "conflict" ? (
      <div role="alert">
        This account changed elsewhere. Reload to use the saved version and
        discard unsaved changes.{" "}
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    ) : null;
  return {
    data,
    setData,
    status,
    blocked:
      sync === "loading" ||
      sync === "loadError" ||
      sync === "settingsConflict" ||
      sync === "conflict",
    account: { userId, pending, sync },
  };
}
