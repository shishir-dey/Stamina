import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { LogOut } from "lucide-react";
import config from "./supabase.json";
import { emptyState, read, storageKey, type State } from "./training";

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

type AccountProps = Identity & { pending: boolean };
export function Account({ userId, pending, signInFailed }: AccountProps) {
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
            {pending ? "Saving workouts…" : "Workouts saved to your account."}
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

type Sync =
  | "ready"
  | "loading"
  | "loadError"
  | "saving"
  | "saveError"
  | "conflict"
  | "localError";
export function useWorkouts(userId: string | null) {
  const [data, update] = useState<State>(() =>
    userId ? emptyState() : read(),
  );
  const [sync, setSync] = useState<Sync>(userId ? "loading" : "ready");
  const [attempt, retry] = useState(0);
  const revision = useRef<string | null>(null);
  const queue = useRef<State | null>(null);
  const writing = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!userId) return;
    let stale = false;
    setSync("loading");
    async function load() {
      try {
        const { data: row, error } = await client
          .from("workout_state")
          .select("data,revision")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw error;
        if (stale) return;
        revision.current = row?.revision ?? null;
        update(row?.data ?? emptyState());
        localStorage.removeItem(storageKey);
        setSync("ready");
      } catch {
        if (!stale) setSync("loadError");
      }
    }
    void load();
    return () => {
      stale = true;
    };
  }, [userId, attempt]);

  // Serialize writes and coalesce rapid edits. A stale tab may never silently
  // overwrite another device's newer plan or workout history.
  async function flush() {
    if (!userId || writing.current) return;
    writing.current = true;
    setSync("saving");
    try {
      while (queue.current && alive.current) {
        const snapshot = queue.current;
        const next = crypto.randomUUID();
        const row = { user_id: userId, revision: next, data: snapshot };
        const table = client.from("workout_state");
        const query = revision.current
          ? table
              .update(row)
              .eq("user_id", userId)
              .eq("revision", revision.current)
          : table.insert(row);
        const { data: saved, error } = await query
          .select("revision")
          .maybeSingle();
        if (error && error.code !== "23505") throw error;
        if (!saved) {
          setSync("conflict");
          return;
        }
        revision.current = next;
        if (queue.current === snapshot) queue.current = null;
      }
      setSync("ready");
    } catch {
      setSync("saveError");
    } finally {
      writing.current = false;
    }
  }
  function setData(next: State) {
    update(next);
    if (userId) {
      queue.current = next;
      void flush();
    } else {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        setSync("ready");
      } catch {
        setSync("localError");
      }
    }
  }
  const pending = ["saving", "saveError", "conflict"].includes(sync);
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
        Couldn’t load workouts.{" "}
        <button onClick={() => retry((n) => n + 1)}>Retry</button>
        <button onClick={() => client.auth.signOut({ scope: "local" })}>
          Sign out
        </button>
      </div>
    ) : sync === "localError" ? (
      <div role="alert">
        Device storage unavailable. Changes will only last until you reload.
      </div>
    ) : sync === "saveError" ? (
      <div role="alert">
        Changes haven’t been saved. <button onClick={flush}>Retry</button>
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
    blocked: sync === "loading" || sync === "loadError",
    account: { userId, pending },
  };
}
