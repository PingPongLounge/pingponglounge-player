-- ============================================================================
-- SINGLE NIGHT: DIE EINZIGE PREISREGEL (Oliver, 30.12.2026)
-- ----------------------------------------------------------------------------
--   Super Early Bird  CHF 29   bis 6 Wochen vor dem Event
--   Early Bird        CHF 39   ab 6 Wochen vor dem Event
--   Normalpreis       CHF 45   ab 3 Wochen vor dem Event
-- Gewechselt wird um 00:00 Uhr Schweizer Zeit am Tag "Eventdatum minus 42"
-- bzw. "Eventdatum minus 21".
-- Ausnahme: Event 29.01.2027 kostet schon ab 1. Januar 2027 CHF 45.
-- Der Preis gilt je TICKET, nicht je Person: Damen 2 fuer 1 = zwei Personen.
--
-- Website, PLAYER-App, Gutscheinberechnung und Stripe-Checkout lesen alle hier.
-- Preis, Frist oder Personenzahl aendern: nur in dieser Funktion.
-- p_jetzt ist nur fuer Tests da; die Anwendungen lassen es weg.
-- Rein additiv: keine Tabelle und keine bestehende Zeile wird veraendert.
-- ============================================================================
create or replace function public.single_night_preise(
  p_event_ids uuid[],
  p_jetzt timestamptz default now()
) returns table (
  event_id uuid, ticket_type text, personen integer, preis_chf numeric,
  vorher_name text, vorher_chf numeric
)
language sql stable
set search_path = ''
as $$
  select g.id, t.ticket_type, t.personen,
         case when p_jetzt >= f.normal_ab then 45::numeric when p_jetzt >= f.early_ab then 39::numeric else 29::numeric end,
         case when p_jetzt >= f.normal_ab then 'Early Bird' when p_jetzt >= f.early_ab then 'Super Early Bird' end,
         case when p_jetzt >= f.normal_ab then 39::numeric when p_jetzt >= f.early_ab then 29::numeric end
    from public.open_games g
    cross join lateral (
      select ((g.date - 42)::timestamp at time zone 'Europe/Zurich') as early_ab,
             ((case when g.date = date '2027-01-29' then date '2027-01-01' else g.date - 21 end)::timestamp at time zone 'Europe/Zurich') as normal_ab
    ) f
    cross join (values ('herren', 1), ('damen2for1', 2)) as t(ticket_type, personen)
   where g.id = any(p_event_ids) and g.kind = 'single_night' and g.date is not null
$$;

revoke all on function public.single_night_preise(uuid[], timestamptz) from public, anon, authenticated;
grant execute on function public.single_night_preise(uuid[], timestamptz) to service_role;
