-- Questionari strutturati: anamnesi (obbligatoria per i nuovi clienti, subito dopo la registrazione)
-- e valutazione della scheda terminata (una per scheda). Le domande stanno in www/src/questionari.mjs.

alter table public.profiles add column if not exists anamnesi_richiesta boolean not null default false;

create table public.athlete_questionnaires (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('anamnesi', 'valutazione')),
  program_key text not null default '' check (char_length(program_key) <= 200),
  version integer not null default 1 check (version between 1 and 100),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 60000),
  meta jsonb not null default '{}'::jsonb check (jsonb_typeof(meta) = 'object' and octet_length(meta::text) <= 4000),
  created_at timestamptz not null default now(),
  unique (athlete_id, kind, program_key)
);
create index athlete_questionnaires_athlete_idx on public.athlete_questionnaires (athlete_id, created_at desc);
alter table public.athlete_questionnaires enable row level security;
create policy athlete_questionnaires_read on public.athlete_questionnaires for select to authenticated
  using (private.can_read_athlete((select auth.uid()), athlete_id));
revoke all on public.athlete_questionnaires from public, anon, authenticated;
grant select on public.athlete_questionnaires to authenticated;

-- Il cliente invia un questionario. Una sola anamnesi; una valutazione per scheda (program_key).
-- Al coach arriva un messaggio nella chat del cliente, così lo vede subito (anche con la notifica).
create function public.submit_athlete_questionnaire(p_kind text, p_program_key text, p_version integer, p_answers jsonb, p_meta jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_coach uuid;
  v_key text := case when p_kind = 'anamnesi' then '' else left(coalesce(btrim(p_program_key), ''), 200) end;
  v_id uuid;
begin
  if not private.is_active_athlete(v_actor) then raise exception using errcode = '42501', message = 'Accesso cliente richiesto'; end if;
  if p_kind not in ('anamnesi', 'valutazione') then raise exception using errcode = '22023', message = 'Questionario non valido'; end if;
  if p_kind = 'valutazione' and v_key = '' then raise exception using errcode = '22023', message = 'Scheda non indicata'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 60000 then
    raise exception using errcode = '22023', message = 'Risposte non valide';
  end if;
  insert into public.athlete_questionnaires(athlete_id, kind, program_key, version, answers, meta)
    values (v_actor, p_kind, v_key, greatest(1, least(coalesce(p_version, 1), 100)), p_answers,
            case when jsonb_typeof(p_meta) = 'object' and octet_length(p_meta::text) <= 4000 then p_meta else '{}'::jsonb end)
    on conflict (athlete_id, kind, program_key) do nothing
    returning id into v_id;
  if v_id is null then
    select id into v_id from public.athlete_questionnaires where athlete_id = v_actor and kind = p_kind and program_key = v_key;
    return v_id;
  end if;
  if p_kind = 'anamnesi' then update public.profiles set anamnesi_richiesta = false, updated_at = now() where id = v_actor; end if;
  select trainer_id into v_coach from public.profiles where id = v_actor;
  if v_coach is not null then
    insert into public.messages(athlete_id, sender_id, target_id, channel, type, text, metadata)
      values (v_actor, v_actor, v_coach, 'thread', 'questionario',
              case when p_kind = 'anamnesi' then 'Ho compilato il questionario di anamnesi.'
                   else 'Ho compilato la valutazione della scheda appena terminata.' end,
              jsonb_build_object('questionario', p_kind, 'questionarioId', v_id, 'plainText', true));
  end if;
  return v_id;
end;
$$;
revoke all on function public.submit_athlete_questionnaire(text, text, integer, jsonb, jsonb) from public, anon;
grant execute on function public.submit_athlete_questionnaire(text, text, integer, jsonb, jsonb) to authenticated;

-- Stato per l'app del cliente: se deve compilare l'anamnesi e quali questionari ha già inviato.
create function public.athlete_questionnaire_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'anamnesiRichiesta', coalesce((select anamnesi_richiesta from public.profiles where id = auth.uid()), false),
    'inviati', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'programKey', program_key, 'createdAt', created_at) order by created_at)
                         from public.athlete_questionnaires where athlete_id = auth.uid()), '[]'::jsonb))
  where private.is_active_athlete(auth.uid());
$$;
revoke all on function public.athlete_questionnaire_status() from public, anon;
grant execute on function public.athlete_questionnaire_status() to authenticated;

-- Il coach può chiedere l'anamnesi anche a un cliente già iscritto.
create function public.coach_request_anamnesi(p_athlete uuid, p_required boolean default true)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.coach_owns_athlete(auth.uid(), p_athlete) then raise exception using errcode = '42501', message = 'Cliente non autorizzato'; end if;
  update public.profiles set anamnesi_richiesta = coalesce(p_required, true), updated_at = now() where id = p_athlete;
  return coalesce(p_required, true);
end;
$$;
revoke all on function public.coach_request_anamnesi(uuid, boolean) from public, anon;
grant execute on function public.coach_request_anamnesi(uuid, boolean) to authenticated;

-- I nuovi clienti registrati dal link d'invito devono compilare l'anamnesi.
create or replace function private.register_invited_athlete()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := new.raw_app_meta_data ->> 'lippolis_invite';
  v_coach uuid;
  v_first text := new.raw_user_meta_data ->> 'first_name';
  v_last text := new.raw_user_meta_data ->> 'last_name';
  v_birth date := private.valid_birth_date(new.raw_user_meta_data ->> 'birth_date');
begin
  if v_hash is null then return new; end if;
  if v_birth is not null and v_birth > current_date then v_birth := null; end if;
  update private.client_invites set used_at = now()
    where token_hash = v_hash and used_at is null and expires_at > now()
      and private.is_active_coach(coach_id)
    returning coach_id into v_coach;
  if not found then raise exception 'INVITE_UNAVAILABLE'; end if;
  insert into public.profiles(id,first_name,last_name,display_name,email,role,trainer_id,onboarding_complete,onboarding_completed_at,birth_date,anamnesi_richiesta)
    values(new.id,v_first,v_last,v_first || ' ' || v_last,new.email,'athlete',v_coach,true,now(),v_birth,true);
  return new;
end;
$$;
revoke all on function private.register_invited_athlete() from public, anon, authenticated;

alter publication supabase_realtime add table public.athlete_questionnaires;
