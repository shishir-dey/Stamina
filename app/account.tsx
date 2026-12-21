import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowUpRight,
  Fingerprint,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
} from "lucide-react";
import config from "./supabase.json";
import { emptyState, read, storageKey, type State } from "./training";

const local = import.meta.env.DEV && import.meta.env.VITE_LOCAL_SUPABASE_KEY;
const url = local ? "http://127.0.0.1:54321" : config.url;
const key = local || config.key;
const site = local
  ? "http://localhost:5173/"
  : "https://shishir-dey.github.io/Stamina/";
const client = createClient(url, key, {
  auth: { detectSessionInUrl: false, storageKey: "stamina.passkey.v1" },
});

// A verified email grants enrollment only. Keep its session separate from the
// client that reads workouts. Only the PKCE verifier needs to survive a new tab.
const temporary = new Map<string, string>();
const enrollment = createClient(url, key, {
  auth: {
    flowType: "pkce",
    detectSessionInUrl: false,
    autoRefreshToken: false,
    storageKey: "stamina.enrollment",
    storage: {
      getItem(k) {
        return k.endsWith("-code-verifier")
          ? localStorage.getItem(k)
          : (temporary.get(k) ?? null);
      },
      setItem(k, v) {
        if (k.endsWith("-code-verifier")) localStorage.setItem(k, v);
        else temporary.set(k, v);
      },
      removeItem(k) {
        if (k.endsWith("-code-verifier")) localStorage.removeItem(k);
        else temporary.delete(k);
      },
    },
  },
});

export function hasEnrollmentLink() {
  const params = new URLSearchParams(location.search);
  return (
    params.has("code") ||
    params.has("error") ||
    location.hash.includes("error_code=")
  );
}
let verification: Promise<boolean> | undefined;
async function verifyEmail() {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  history.replaceState(history.state, "", location.pathname);
  if (!code) return false;
  try {
    const { data, error } = await enrollment.auth.exchangeCodeForSession(code, {
      flowId: params.get("sb_flow_id") ?? undefined,
    });
    return !error && !!data.session;
  } catch {
    return false;
  }
}
type AccountProps = { userId: string | null; pending: boolean };
type Step =
  "guest" | "email" | "sent" | "checking" | "register" | "created" | "existing";
export function Account({ userId, pending }: AccountProps) {
  const [step, change] = useState<Step>(
    hasEnrollmentLink() || verification ? "checking" : "guest",
  );
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const supported = window.isSecureContext && !!window.PublicKeyCredential;

  useEffect(() => {
    if (userId) return;
    if (hasEnrollmentLink()) verification ??= verifyEmail();
    if (!verification) return;
    let stale = false;
    async function check() {
      const verified = await verification;
      if (stale) return;
      const { data } = await enrollment.auth.getSession();
      if (stale) return;
      if (!verified || !data.session) {
        verification = undefined;
        change("guest");
        if (!verified)
          setError(
            "Open the latest verification link in the browser where you requested it, or request another link.",
          );
        return;
      }
      const result = await enrollment.auth.passkey.list();
      if (stale) return;
      if (result.error) {
        change("guest");
        setError("Couldn’t check your passkeys. Try again.");
      } else if (result.data.length) {
        verification = undefined;
        change("existing");
        void enrollment.auth.signOut({ scope: "local" });
      } else {
        setEmail(data.session.user.email ?? "");
        change("register");
      }
    }
    void check();
    return () => {
      stale = true;
    };
  }, [userId]);

  async function run(action: "send" | "register" | "login" | "logout") {
    setBusy(true);
    setError("");
    try {
      if (action === "logout") {
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) setError("Couldn’t sign out. Try again.");
        return;
      }
      if (action === "send") {
        const { error } = await enrollment.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: site },
        });
        if (error) {
          setError(
            error.status === 429
              ? "Please wait before requesting another link."
              : error.code === "email_address_not_authorized"
                ? "Email delivery is currently limited to the Stamina project team."
                : "Couldn’t send a verification link. Check the email address and try again.",
          );
        } else change("sent");
        return;
      }
      const { error } =
        action === "register"
          ? await enrollment.auth.registerPasskey()
          : await client.auth.signInWithPasskey();
      if (error) {
        if (error.code === "passkey_disabled")
          setError("Passkeys are disabled for this project.");
        else if (
          error.code === "session_expired" ||
          ("status" in error && error.status === 401)
        ) {
          change("guest");
          setError("Verification expired. Please verify your email again.");
        } else setError("Passkey cancelled or unavailable. Try again.");
        return;
      }
      if (action === "register") {
        verification = undefined;
        change("created");
        await enrollment.auth.signOut({ scope: "local" });
      }
    } catch {
      setError(
        "Couldn’t complete that step. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function cancel() {
    if (step === "register") {
      verification = undefined;
      void enrollment.auth.signOut({ scope: "local" });
    }
    change("guest");
    setError("");
  }
  return (
    <section className="subpage account">
      <h1>Account</h1>
      {userId ? (
        <>
          <h2>Signed in with a passkey</h2>
          <p>
            {pending ? "Saving workouts…" : "Workouts saved to your account."}
          </p>
          <button
            className="action soft"
            disabled={busy || pending}
            onClick={() => run("logout")}
          >
            <LogOut />
            Sign out
          </button>
        </>
      ) : !supported ? (
        <p>Passkeys need a supported browser on HTTPS or localhost.</p>
      ) : location.origin !== new URL(site).origin ? (
        <>
          <h2>Guest</h2>
          <p>Passkeys are tied to the Stamina domain.</p>
          <a className="action primary" href={site}>
            <ArrowUpRight /> Open Stamina
          </a>
        </>
      ) : step === "checking" ? (
        <p role="status">Verifying email…</p>
      ) : step === "email" || step === "sent" || step === "register" ? (
        <>
          {step === "register" ? (
            <>
              <h2>Email verified</h2>
              <p>{email}</p>
              <button
                className="action primary"
                disabled={busy}
                onClick={() => run("register")}
              >
                <Fingerprint />
                Create passkey
              </button>
            </>
          ) : step === "sent" ? (
            <>
              <h2>Check your email</h2>
              <p>
                Open the link sent to {email} in this browser to create your
                passkey.
              </p>
              <button
                className="action soft"
                disabled={busy}
                onClick={() => run("send")}
              >
                <RotateCcw /> Resend link
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run("send");
              }}
            >
              <h2>Verify your email</h2>
              <p>
                Verify once to set up your passkey. Open the email link in this
                browser.
              </p>
              <input
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                required
                aria-label="Email address"
                placeholder="Email address"
                className="soft"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="action primary" disabled={busy}>
                <Mail /> Send verification link
              </button>
            </form>
          )}
          <button className="discard" disabled={busy} onClick={cancel}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <h2>
            {step === "created"
              ? "Passkey created"
              : step === "existing"
                ? "Passkey already registered"
                : "Guest"}
          </h2>
          <p>
            Signing in deletes guest workouts, history and edits in this
            browser. They won’t transfer to your account.
          </p>
          <button
            className="action primary"
            disabled={busy}
            onClick={() => run("login")}
          >
            <Fingerprint />
            Sign in with a passkey
          </button>
          {step === "guest" && (
            <button
              className="action soft"
              disabled={busy}
              onClick={() => {
                setError("");
                change("email");
              }}
            >
              <Plus /> Create a passkey
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function useIdentity() {
  const [id, setId] = useState<string | null>();
  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return id;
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
