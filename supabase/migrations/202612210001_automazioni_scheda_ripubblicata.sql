-- Ripubblicare la stessa scheda con una correzione crea una nuova versione: prima il conteggio delle sedute ripartiva
-- da zero e i messaggi automatici (metà scheda, scheda completata, fine scheda) potevano partire una seconda volta.
-- Stessa scheda = stesso cliente, stesso nome e stessa data d'inizio.
create or replace function private.same_plan_versions(p_athlete uuid, p_program jsonb, p_version text)
returns text[] language sql stable security definer set search_path = '' as $$
  select array_agg(distinct v.id) from (
    select p_version as id
    union all
    select pv.id::text from public.program_versions pv
      where pv.athlete_id = p_athlete
        and btrim(coalesce(p_program ->> 'nome', '')) <> ''
        and lower(btrim(pv.program ->> 'nome')) = lower(btrim(p_program ->> 'nome'))
        and coalesce(pv.program #>> '{settimane,0,dal}', pv.program ->> 'dal', '') = coalesce(p_program #>> '{settimane,0,dal}', p_program ->> 'dal', '')
  ) v;
$$;
revoke all on function private.same_plan_versions(uuid, jsonb, text) from public, anon, authenticated;

-- Versione da usare nella chiave del registro: quella con cui il messaggio è già partito, altrimenti l'attuale.
create or replace function private.automation_plan_key(p_athlete uuid, p_kind text, p_versions text[], p_version text, p_suffix text default '')
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select l.event_key from public.automation_log l
    where l.athlete_id = p_athlete and l.kind = p_kind
      and l.event_key in (select v || p_suffix from unnest(p_versions) v) limit 1), p_version || p_suffix);
$$;
revoke all on function private.automation_plan_key(uuid, text, text[], text, text) from public, anon, authenticated;

create or replace function private.run_automations()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  s record; a record;
  v_local timestamp := now() at time zone 'Europe/Rome';
  v_hour integer := extract(hour from (now() at time zone 'Europe/Rome'))::integer;
  v_from integer; v_to integer; v_sent integer := 0;
  v_total integer; v_done integer; v_left integer; v_pct integer; v_n integer; v_program text; v_version text; v_versions text[];
  v_threshold integer; v_cfg jsonb;
begin
  for s in select * from public.coach_settings where automazioni <> '{}'::jsonb loop
    if not private.is_active_coach(s.coach_id) then continue; end if;
    v_cfg := s.automazioni;
    v_from := coalesce(nullif(v_cfg #>> '{fascia,da}', '')::integer, 8);
    v_to := coalesce(nullif(v_cfg #>> '{fascia,a}', '')::integer, 21);
    update public.coach_settings set ultimo_controllo = now() where coach_id = s.coach_id;
    if v_hour < v_from or v_hour >= v_to then continue; end if;

    for a in
      select p.id, p.first_name, p.birth_date, coalesce(p.onboarding_completed_at, p.created_at) as since,
             pr.program, pr.version_id::text as version_id, st.snapshot
      from public.profiles p
      left join public.programs pr on pr.athlete_id = p.id
      left join public.athlete_states st on st.user_id = p.id
      where p.trainer_id = s.coach_id and p.role = 'athlete' and p.status = 'active' and p.onboarding_complete
    loop
      -- Benvenuto: solo ai clienti arrivati negli ultimi 3 giorni (chi c'era già non lo riceve).
      if (v_cfg #>> '{benvenuto,attiva}') = 'true' and a.since > now() - interval '3 days' then
        if private.automation_send(s.coach_id, a.id, 'benvenuto', 'una_volta',
          private.automation_text(v_cfg #>> '{benvenuto,testo}', a.first_name, a.program ->> 'nome', null, null, null)) then v_sent := v_sent + 1; end if;
      end if;

      -- Compleanno (il 29 febbraio, negli anni non bisestili, vale il 28).
      if (v_cfg #>> '{compleanno,attiva}') = 'true' and a.birth_date is not null
         and extract(month from a.birth_date) = extract(month from v_local)
         and (extract(day from a.birth_date) = extract(day from v_local)
              or (extract(month from a.birth_date) = 2 and extract(day from a.birth_date) = 29 and extract(day from v_local) = 28
                  and extract(day from (date_trunc('month', v_local) + interval '1 month - 1 day')) = 28)) then
        if private.automation_send(s.coach_id, a.id, 'compleanno', extract(year from v_local)::text,
          private.automation_text(v_cfg #>> '{compleanno,testo}', a.first_name, a.program ->> 'nome', null, null, null)) then v_sent := v_sent + 1; end if;
      end if;

      if a.program is null or jsonb_typeof(a.program -> 'settimane') <> 'array' then continue; end if;
      select coalesce(sum(case when jsonb_typeof(w -> 'giorni') = 'array' then jsonb_array_length(w -> 'giorni') else 0 end), 0)::integer
        into v_total from jsonb_array_elements(a.program -> 'settimane') w;
      if v_total < 1 then continue; end if;
      v_versions := private.same_plan_versions(a.id, a.program, a.version_id);
      select count(distinct (x ->> 'settimana') || '-' || (x ->> 'giorno'))::integer into v_done
        from jsonb_array_elements(case when jsonb_typeof(a.snapshot -> 'sessioni') = 'array' then a.snapshot -> 'sessioni' else '[]'::jsonb end) x
        where x ->> 'programVersionId' = any(v_versions);
      v_done := least(v_done, v_total);
      v_left := v_total - v_done;
      v_pct := floor(v_done * 100.0 / v_total)::integer;
      v_program := a.program ->> 'nome';
      v_version := a.version_id;

      -- Fine scheda: quando mancano N allenamenti (una volta per scheda).
      v_n := least(greatest(coalesce(nullif(v_cfg #>> '{fineScheda,allenamenti}', '')::integer, 3), 1), 20);
      if (v_cfg #>> '{fineScheda,attiva}') = 'true' and v_done > 0 and v_left > 0 and v_left <= v_n then
        if private.automation_send(s.coach_id, a.id, 'fine_scheda', private.automation_plan_key(a.id, 'fine_scheda', v_versions, v_version),
          private.automation_text(v_cfg #>> '{fineScheda,testo}', a.first_name, v_program, v_left, v_done, v_total)) then v_sent := v_sent + 1; end if;
      end if;

      -- Avanzamento: metà scheda e scheda completata (una volta per soglia e per scheda).
      if (v_cfg #>> '{avanzamento,attiva}') = 'true' then
        foreach v_threshold in array array[50, 100] loop
          if v_pct >= v_threshold and (v_threshold = 100 or v_pct < 100) then
            if private.automation_send(s.coach_id, a.id, 'avanzamento', private.automation_plan_key(a.id, 'avanzamento', v_versions, v_version, ':' || v_threshold),
              private.automation_text(v_cfg #>> array['avanzamento', 'testo' || v_threshold], a.first_name, v_program, v_left, v_done, v_total)) then v_sent := v_sent + 1; end if;
          end if;
        end loop;
      end if;
    end loop;
  end loop;
  return v_sent;
end;
$$;
revoke all on function private.run_automations() from public, anon, authenticated;
revoke all on function private.automation_send(uuid, uuid, text, text, text) from public, anon, authenticated;
