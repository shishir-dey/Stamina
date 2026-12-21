create table public.workout_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  data jsonb not null check (jsonb_typeof(data) = 'object')
);
alter table public.workout_state enable row level security;
revoke all on public.workout_state from anon, authenticated, public;
grant select, insert, update on public.workout_state to authenticated;
create policy "Own passkey workouts" on public.workout_state
  for all to authenticated
  using ((select auth.uid()) = user_id and
         (select auth.jwt()->'app_metadata'->>'stamina') = 'passkey')
  with check ((select auth.uid()) = user_id and
              (select auth.jwt()->'app_metadata'->>'stamina') = 'passkey');

-- Only the passkey function has access to credential material and challenges.
create table public.stamina_passkeys (
  credential_id text primary key,
  user_id uuid unique not null references auth.users(id) on delete cascade,
  rp_id text not null,
  public_key text not null,
  sign_count bigint not null
);
create table public.stamina_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge text not null,
  origin text not null,
  mode text not null check (mode in ('register','login')),
  client text not null,
  used boolean not null default false,
  expires timestamptz not null default (now() + interval '5 minutes')
);
create index stamina_challenges_expiry on public.stamina_challenges(expires);
create index stamina_challenges_client on public.stamina_challenges(client);
alter table public.stamina_challenges enable row level security;
alter table public.stamina_passkeys enable row level security;
revoke all on public.stamina_passkeys, public.stamina_challenges from anon, authenticated, public;
grant select, insert, update, delete on public.stamina_challenges, public.stamina_passkeys to service_role;
