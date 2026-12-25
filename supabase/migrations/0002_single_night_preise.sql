-- ============================================================================
-- SINGLE NIGHT: DIE EINZIGE PREISREGEL (Oliver, 25.12.2026)
-- ----------------------------------------------------------------------------
-- Early Bird CHF 29 bis vier Wochen vor dem Event, danach CHF 39.
-- Der Stichtag selbst (Eventdatum minus 28 Tage) zaehlt noch zum Early Bird:
-- umgestellt wird um 00:00 Uhr am Tag danach, Schweizer Zeit.
--   Event 29.01.2027 -> CHF 29 bis und mit 01.01.2027, CHF 39 ab 02.01.2027.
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
  preis_early_chf numeric, preis_regulaer_chf numeric,
  early_bird boolean, early_bird_ende timestamptz
)
language sql stable
set search_path = ''
as $$
  select g.id, t.ticket_type, t.personen,
         case when p_jetzt < f.ende then 29::numeric else 39::numeric end,
         29::numeric, 39::numeric,
         p_jetzt < f.ende, f.ende
    from public.open_games g
    cross join lateral (
      select ((g.date - 28 + 1)::timestamp at time zone 'Europe/Zurich') as ende
    ) f
    cross join (values ('herren', 1), ('damen2for1', 2)) as t(ticket_type, personen)
   where g.id = any(p_event_ids) and g.kind = 'single_night' and g.date is not null
$$;

revoke all on function public.single_night_preise(uuid[], timestamptz) from public, anon, authenticated;
grant execute on function public.single_night_preise(uuid[], timestamptz) to service_role;
