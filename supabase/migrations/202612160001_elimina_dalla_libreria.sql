-- Elimina una sola programmazione (o un solo piano) dalla libreria del coach.
-- Prima il pannello rimandava al database l'intera libreria anche per togliere una scheda: dal telefono
-- la richiesta era pesante e poteva restare appesa. Qui arriva solo l'id.
create function public.coach_delete_library_item(p_kind text, p_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_content jsonb;
  v_revision integer;
  v_items jsonb;
begin
  if not private.is_active_coach(v_actor) then raise exception using errcode = '42501', message = 'Accesso PT richiesto'; end if;
  if p_kind is null or p_kind not in ('programs', 'mealPlans') or coalesce(p_id, '') = '' then
    raise exception using errcode = '22023', message = 'Elemento non valido';
  end if;
  select content, revision into v_content, v_revision
    from public.coach_workspaces where coach_id = v_actor for update;
  if v_content is null or jsonb_typeof(v_content -> p_kind) is distinct from 'array' then
    return jsonb_build_object('found', false, 'revision', coalesce(v_revision, 0));
  end if;
  select coalesce(jsonb_agg(x.item order by x.pos), '[]'::jsonb) into v_items
    from jsonb_array_elements(v_content -> p_kind) with ordinality as x(item, pos)
    where x.item ->> 'id' is distinct from p_id;
  if jsonb_array_length(v_items) = jsonb_array_length(v_content -> p_kind) then
    return jsonb_build_object('found', false, 'revision', v_revision);
  end if;
  update public.coach_workspaces
    set content = jsonb_set(v_content, array[p_kind], v_items), revision = revision + 1, updated_at = now()
    where coach_id = v_actor returning revision into v_revision;
  return jsonb_build_object('found', true, 'revision', v_revision);
end;
$$;
revoke all on function public.coach_delete_library_item(text, text) from public, anon, authenticated;
grant execute on function public.coach_delete_library_item(text, text) to authenticated;
