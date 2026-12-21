# Stamina accounts

Stamina uses [native Supabase passkeys](https://supabase.com/docs/guides/auth/passkeys). The browser uses the publishable key in `app/supabase.json`. The app does not need an Edge Function or an administrative key.

## Hosted project

In Authentication → Passkeys, enable passkeys with these values.

| Setting                          | Value                                    |
| -------------------------------- | ---------------------------------------- |
| Relying Party Display Name       | `Stamina`                                |
| Relying Party ID                 | `shishir-dey.github.io`                  |
| Relying Party Origins            | `https://shishir-dey.github.io`          |
| Site URL under URL Configuration | `https://shishir-dey.github.io/Stamina/` |

Keep the email provider, signup and email confirmation enabled. Use the default Supabase confirmation and magic link templates. [Configure custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before opening enrollment to non-team addresses.

The relying party ID covers the whole host. Only publish trusted projects on that origin. Changing the ID can prevent users from using their existing passkeys.

Apply the migrations to a linked project with `supabase db push --remote --skip-vault --dry-run` followed by `supabase db push --remote --skip-vault`. The native migration stops if legacy credentials exist. GitHub Pages publishes only the front end.

## Enrollment and sign-in

1. Choose **Account → Create a passkey** and enter an email address.
2. Open the latest verification link in the browser used to request it. The email flow uses PKCE and an isolated enrollment session.
3. Choose **Create passkey** and follow the device prompt. Supabase stores the credential. Keep a synced copy of the passkey to avoid losing access.
4. Choose **Sign in with a passkey**. Subsequent sign-ins skip email verification.

The workout table requires a matching account ID and a passkey authentication method in the session. Email verification alone leaves guest workouts intact. After a successful passkey sign-in and cloud read, the app removes the guest workout store from this browser.

## Local development

Use `supabase start` and set `VITE_LOCAL_SUPABASE_KEY` in `web/.env.local` to the local publishable key. Run `npm run dev` and open `http://localhost:5173/`. Open the local email viewer reported by the CLI for the verification link. Local passkeys and GitHub Pages passkeys are separate. Leave the local key unset to work as a guest with a link to the hosted sign-in page.

The CLI configuration uses localhost. Keep hosted settings separate from the local configuration.
