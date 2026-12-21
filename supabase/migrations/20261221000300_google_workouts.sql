begin;

drop policy "Own passkey workouts" on public.workout_state;

-- Google is the only enabled OAuth provider. Existing email accounts can
-- link Google while keeping their original user ID and primary provider.
-- FOR ALL applies USING to new rows as well when WITH CHECK is omitted.
create policy "Own Google workouts" on public.workout_state
  for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb
    and (select auth.jwt()->'app_metadata'->'providers') ? 'google'
  );

commit;
