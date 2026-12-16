-- Più margine per la libreria del coach: con tanti clienti anche le schede compatte possono avvicinarsi ai 3 MB.
alter table public.coach_workspaces drop constraint if exists coach_workspaces_content_check;
alter table public.coach_workspaces add constraint coach_workspaces_content_check
  check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 8000000);
