# Stamina accounts

Stamina uses [Google sign-in through Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). The browser uses the publishable key in `app/supabase.json`. Keep the Google client secret in Supabase. Never put it in the frontend or GitHub Pages.

## Hosted project

1. Create a **Web application** client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Use the origin and callback below. Include the `openid`, email and profile scopes.
2. In Supabase **Authentication → Providers → Google**, enter the client ID and secret and enable Google. Keep new user signups enabled. Disable email, passkeys and other providers.
3. Set the Site URL under **Authentication → URL Configuration**. For additional deployments, allow their exact return URLs, including any base path and trailing slash.
4. Preview migrations with `supabase db push --remote --skip-vault --dry-run` and apply them with `supabase db push --remote --skip-vault`. GitHub Pages publishes only the frontend. The local Auth configuration uses localhost and should stay separate from hosted settings.

| Setting                             | Value                                                       |
| ----------------------------------- | ----------------------------------------------------------- |
| Google authorized JavaScript origin | `https://shishir-dey.github.io`                             |
| Google authorized redirect URI      | `https://jhnhomdytkuohfeaozab.supabase.co/auth/v1/callback` |
| Supabase Site URL                   | `https://shishir-dey.github.io/Stamina/`                    |

## Sign-in and storage

Choose **Account → Sign in with Google**. To access an existing workout history, use the Google account with the same verified email as your Stamina account. Supabase can [link matching identities](https://supabase.com/docs/guides/auth/auth-identity-linking) to the same user ID.

Supabase handles the PKCE exchange when the browser returns to Stamina. The app removes guest data only after the account's workouts load. Cancelling sign-in or failing to load workouts leaves guest data intact. Guest workouts are never uploaded.

The workout policy requires a matching user ID, an OAuth session and a Google identity in Supabase-managed provider metadata. Keep Google as the only enabled OAuth provider. Revisit the policy before enabling other providers.

## Settings sync

Each account has one `public.workout_state` row. Its `data` stores the selected plan, remembered profile programmes, day and AM/PM selections, exercise edits and pins, equipment, active session and history. Fixed pins come from the plan definitions. Guests use the browser only.

Signed-in edits save immediately. Stamina checks for a different revision on focus, when the page becomes visible, on reconnect and every 20 seconds while visible. An open workout or edit dialog defers background reads. An unchanged revision returns no workout payload.

Updates require the last confirmed revision. If a second device saves first, independent changes merge. For overlapping settings, choose which device’s changes to keep. Simultaneous incompatible edits to the active workout or history require reloading the cloud copy. Failed writes retry while the app is open. Keep the tab open until Account confirms sync, since unsaved account changes are held in memory only.

Run `node scripts/validate-sync.mjs` to check settings, recovery and concurrent edits without a live account.

## Local development

For guest mode, run `npm run dev`. To test with a local Supabase instance, create a separate Google web client with origin `http://localhost:5173` and redirect URI `http://127.0.0.1:54321/auth/v1/callback`. Set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in `supabase/.env` and run `supabase start`. Set `VITE_LOCAL_SUPABASE_KEY` in `web/.env.local` to the local publishable key. Restart Vite and open `http://localhost:5173/`.
