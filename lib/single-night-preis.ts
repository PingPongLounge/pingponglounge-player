import type { SupabaseClient } from "@supabase/supabase-js"
import { SINGLE_NIGHT_TICKETS, type SnTicket } from "@/lib/opengames"

/* ── SINGLE-NIGHT-PREIS ──────────────────────────────────────────────────────
   Preis und Personenzahl kommen aus der Datenbankfunktion single_night_preise
   (supabase/migrations/0002). Dort steht die einzige Preisregel; die Website
   liest dieselbe Funktion. Hier wird bewusst nichts gerechnet und bei einem
   Fehler auch kein Ersatzpreis angenommen. */

export type SnTicketMitPreis = SnTicket & { persons: number; price: number }

/** Tickets mit dem jetzt gültigen Preis, je Event. Wirft, wenn der Preis nicht lesbar ist. */
export async function ladeSnTickets(admin: SupabaseClient, eventIds: string[]): Promise<Record<string, SnTicketMitPreis[]>> {
  const raus: Record<string, SnTicketMitPreis[]> = {}
  if (eventIds.length === 0) return raus
  const { data, error } = await admin.rpc("single_night_preise", { p_event_ids: eventIds })
  if (error) throw new Error(`single_night_preise: ${error.message}`)
  const zeilen = (data ?? []) as Array<{ event_id: string; ticket_type: string; personen: number; preis_chf: number | string }>
  for (const id of eventIds) {
    raus[id] = SINGLE_NIGHT_TICKETS.flatMap(t => {
      const z = zeilen.find(x => x.event_id === id && x.ticket_type === t.key)
      const price = Number(z?.preis_chf)
      return z && price > 0 ? [{ ...t, persons: Number(z.personen), price }] : []
    })
  }
  return raus
}

/** Ein einzelnes Ticket, oder null wenn es Event oder Ticketart nicht gibt. */
export async function ladeSnTicket(admin: SupabaseClient, eventId: string, key: string): Promise<SnTicketMitPreis | null> {
  return (await ladeSnTickets(admin, [eventId]))[eventId]?.find(t => t.key === key) ?? null
}
