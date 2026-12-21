begin;

-- Email verification is for enrollment. Only sessions established with a
-- native Supabase passkey may access the user's workouts.
alter policy "Own passkey workouts" on public.workout_state
  using (
    (select auth.uid()) = user_id
    and (select auth.jwt()->'amr') @> '[{"method":"passkey"}]'::jsonb
  )
  with check (
    (select auth.uid()) = user_id
    and (select auth.jwt()->'amr') @> '[{"method":"passkey"}]'::jsonb
  );

-- The old function was retired before any real accounts enrolled. Fail closed
-- if this migration is ever run on a project with legacy registrations.
lock table public.stamina_passkeys in access exclusive mode;
do $$
begin
  if exists (select 1 from public.stamina_passkeys) then
    raise exception 'Migrate existing Stamina credentials before removing legacy storage';
  end if;
end;
$$;
drop table public.stamina_challenges, public.stamina_passkeys;

commit;
