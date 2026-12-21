import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * DIE OFFIZIELLEN OPEN GAMES DER LOUNGE
 *
 * Hier drin steht alles, was sich ändern kann: Standorte, Wochentage, Uhrzeit,
 * Preis, Gruppen und Plätze. Wer etwas anpassen will, ändert diese Datei — nicht
 * den Code drumherum.
 *
 * NEU: Jeder Abend ist einzeln konfigurierbar (Slot je Wochentag) — verschiedene
 * Zeiten, Gruppen und Platzzahlen pro Tag. Die Zahl der zu sperrenden Tische ist
 * eine Betriebs-Aufgabe (physisch/Eversports): 2 Spieler pro Tisch, d.h. 8 Plätze
 * = 4 Tische, 12 Plätze = 6 Tische.
 */

export const OG_PREIS_CHF = 10          // pro Person
export const OG_STORNO_STUNDEN = 24     // bis dahin Absage mit Rückerstattung
export const OG_VORLAUF_TAGE = 21       // so weit im Voraus werden Termine angelegt
export const OG_BIS_DATUM = "2027-01-31" // 25.09.2026: war "2026-10-31" — ab 1.11. waere kein Abend mehr entstanden

export const OG_TRAINING_PREIS_CHF = 29 // geführtes Training, pro Person

/** Geführte Trainings (mit Trainer). Level offen, feste Platzzahl, eigener Preis. */
/* Kein "end": 19:00 + 90 Minuten ist 20:30, und end_hour kennt nur ganze
   Stunden. Die Dauer steht in dauerMin, die Anzeige rechnet damit. */
export type OgTraining = { location_id: string; location_name: string; day: number; start: number; dauerMin: number; plaetze: number }
export const OG_TRAININGS: OgTraining[] = [
  // Glattbrugg, jeden Donnerstag 19:00–20:30, 10 Plätze, alle Level
  { location_id: "glattbrugg", location_name: "Glattbrugg", day: 4, start: 19, dauerMin: 90, plaetze: 10 },
]

// =====================================================================
// SINGLE NIGHT — geselliger Ticket-Abend (Rundlauf · Doppel · Speeddating)
// =====================================================================
// PPL-offiziell, bezahltes Ticket, feste Termine (von PPL gepflegt).
export const SINGLE_NIGHT_PLAETZE = 32          // Gesamtkapazität (Personen)
export const SINGLE_NIGHT_MIN = 16              // Durchführung erst ab so vielen Personen
export const SINGLE_NIGHT_STORNO_STUNDEN = 24   // Gratis-Storno bis 24 h vorher → Geld zurück
export const SINGLE_NIGHT_START = 19            // 19:00
export const SINGLE_NIGHT_END = 22

// Termine — hier pflegt PPL die nächsten Single Nights.
// 11.09. (Oliver): Der Standort haengt jetzt am einzelnen Termin. Vorher stand
// er als SINGLE_NIGHT_LOCATION fest auf Glattbrugg; die Abende finden aber an
// wechselnden Standorten statt. Ein Datum ohne Standort gibt es nicht mehr.
export type SnTermin = { datum: string; ortId: string; ortName: string }
export const SINGLE_NIGHT_DATES: SnTermin[] = [
  { datum: "2026-10-30", ortId: "oerlikon", ortName: "Oerlikon" },
  { datum: "2026-11-13", ortId: "oerlikon", ortName: "Oerlikon" },
  { datum: "2027-01-29", ortId: "oerlikon", ortName: "Oerlikon" },
]

// Ticket-Typen. persons = wie viele Personen ein Ticket einlässt.
export type SnTicket = { key: string; label: string; price: number; persons: number; hint?: string }
export const SINGLE_NIGHT_TICKETS: SnTicket[] = [
  // 21.12.2026 (Oliver): Early Bird vorbei – ab sofort CHF 39.– (Herren 1 Person, Damen 2 für 1).
  { key: "herren", label: "Herren", price: 39, persons: 1 },
  { key: "damen2for1", label: "Damen · 2 für 1", price: 39, persons: 2, hint: "Ein Ticket für zwei" },
]
export function snTicket(key: string): SnTicket | undefined {
  return SINGLE_NIGHT_TICKETS.find(t => t.key === key)
}

// Ablauf (für die Anzeige auf /single-night).
export const SINGLE_NIGHT_ABLAUF: string[] = [
  "19:00 · Einlass & Ticket-Check an der Bar, Garderobe",
  "Welcome Drink inklusive (Prosecco, Bier oder Soft)",
  "Begrüssung durch den Host · Bändchen (Grün / Blau / Rot)",
  "3 Stationen à 30 Min — im Wechsel",
  "Danach: DJ & offener Ausklang",
]
// Rahmenbedingungen (Anzeige + Storno-Logik).
export const SINGLE_NIGHT_INFO = {
  minHinweis: "Durchführung ab 16 Personen.",
  stornoHinweis: "Absage bis 24 h vorher — Geld zurück.",
}
// Rotation der Bändchen-Farben durch die drei Stationen.
export const SINGLE_NIGHT_STATIONS = ["Rundlauf", "Doppelturnier (Partnerwechsel)", "Speeddating"]
export const SINGLE_NIGHT_ROTATION: Array<{ farbe: string; hex: string; plan: string[] }> = [
  { farbe: "Grün", hex: "#8C3DFF", plan: ["Rundlauf", "Doppel", "Speeddating"] },
  { farbe: "Blau", hex: "#C9A8FF", plan: ["Doppel", "Speeddating", "Rundlauf"] },
  { farbe: "Rot", hex: "#FF5A5A", plan: ["Speeddating", "Rundlauf", "Doppel"] },
]

/** Eine Gruppe an einem Abend: Stärkeklasse + eigene Platzzahl. */
export type OgGruppeDef = { key: "einstieg" | "pro"; name: string; level: "1-3" | "4-7"; plaetze: number }
const EINSTIEG = (plaetze: number, name = "Einstieg"): OgGruppeDef => ({ key: "einstieg", name, level: "1-3", plaetze })
const PRO = (plaetze: number, name = "Pro"): OgGruppeDef => ({ key: "pro", name, level: "4-7", plaetze })

/** Ein Abend: Wochentag, Start-/Endzeit (Stunden) und seine Gruppen. */
export type OgSlot = { day: number; start: number; end: number; gruppen: OgGruppeDef[] }
export type OgStandort = { id: string; name: string; slots: OgSlot[] }

export const OG_STANDORTE: OgStandort[] = [
  {
    id: "glattbrugg", name: "Glattbrugg", slots: [
      // Do 18–24: eine Gruppe Fortgeschritten & Pro (Level 4–7), 8 Plätze (4 Tische)
      { day: 4, start: 18, end: 24, gruppen: [PRO(8, "Fortgeschritten & Pro")] },
      // Sa 18–24: alle Level, je 6 (12 Plätze, 6 Tische)
      { day: 6, start: 18, end: 24, gruppen: [EINSTIEG(6), PRO(6)] },
    ],
  },
  {
    id: "stgallen", name: "St. Gallen", slots: [
      // Mo 18–22: Einsteiger, 6
      { day: 1, start: 18, end: 22, gruppen: [EINSTIEG(6)] },
      // Mi 18–22: Fortgeschritten (4–7), 6
      { day: 3, start: 18, end: 22, gruppen: [PRO(6, "Fortgeschritten")] },
      // Fr 18–22: Fortgeschritten (4–7), 6
      { day: 5, start: 18, end: 22, gruppen: [PRO(6, "Fortgeschritten")] },
    ],
  },
]

// BLACKOUT-TAGE: an diesen Tagen werden für den Standort KEINE Open Games
// angelegt (z.B. weil ein Turnier die Tische belegt). Format YYYY-MM-DD.
export const OG_BLACKOUT: Record<string, string[]> = {
  glattbrugg: [
    "2026-09-12",  // Turnier abgesagt (11.09.), Tag bleibt gesperrt
    // 11.09. (Oliver): Die monatlichen Glattbrugg-Open-Games stehen als
    // eigene Termine in der Datenbank — 18-22 Uhr, 16 Plaetze, alle Level.
    // Ohne diese Sperre wuerde der Wochengenerator am selben Samstag
    // zusaetzlich zwei Gruppen-Termine anlegen; der Abend erschiene dreimal.
    "2026-10-24", "2026-11-28", "2026-12-12", "2027-01-09",
  ],
  stgallen: ["2026-09-26"],   // Ping Pong Lounge Open St. Gallen
}

// ZUTRITTS-QR pro Standort. Nur Glattbrugg hat eine verschlossene Tür, die den
// Eversports-QR liest — die anderen Standorte brauchen keinen Code (nur Stripe).
// Der QR gilt zeitgebunden (öffnet nur zu Open-Game-Zeiten) und wird NUR
// bezahlten Teilnehmern gezeigt. Bild liegt unter /public.
// Sobald der QR da ist: Datei als public/og-entry-glattbrugg.png ablegen.
// Schlüssel: "Standort|Wochentag" (0=So … 6=Sa) — der Eversports-QR gilt pro
// Slot, deshalb je Wochentag ein eigener. Nur eingetragene Tage zeigen einen QR.
export const OG_ENTRY_QR: Record<string, string> = {
  "Glattbrugg|4": "/og-entry-glattbrugg-do.png",  // Donnerstag (Open Game + Training)
  "Glattbrugg|6": "/og-entry-glattbrugg-sa.png",  // Samstag (Open Game)
}
export function entryQrFor(locationName: string, weekday: number): string | null {
  return OG_ENTRY_QR[`${locationName}|${weekday}`] ?? null
}
/** Wochentag (0–6) aus einem YYYY-MM-DD-Datum, ohne Zeitzonen-Verschiebung. */
export function weekdayOf(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00`).getDay()
}

/** Passt der Spieler in diese Gruppe? */
export function gruppeFuerLevel(level: string | number | null | undefined): "einstieg" | "pro" | null {
  const l = typeof level === "string" ? parseInt(level) : level
  if (!l || l < 1 || l > 7) return null
  return l >= 4 ? "pro" : "einstieg"
}

/** Welche Gruppe ein ABEND verlangt — oder null, wenn er allen offensteht.
 *
 *  11.09.: Die Regel stand als Einzeiler im Checkout und lautete
 *  `game.level === "4-7" ? "pro" : "einstieg"`. Das heisst: JEDER Wert ausser
 *  "4-7" gilt als Einstieg-Abend — auch "alle". Alle acht kommenden Open
 *  Games stehen aber auf level="alle", und damit wurde jeder Spieler ab
 *  Level 4 abgewiesen: "Dieser Abend ist fuer Level 1-3 — du bist Level 5".
 *  Ein Abend fuer alle darf niemanden ausschliessen.
 *
 *  Die Funktion steht hier und nicht im Checkout, damit Website-Gast und
 *  Player durch dieselbe Regel laufen. */
export function gruppeDesAbends(level: string | null | undefined): "einstieg" | "pro" | null {
  if (!level || level === "alle") return null
  if (level === "4-7") return "pro"
  if (level === "1-3") return "einstieg"
  // Einzelnes Level ("5") — ueber dieselbe Abbildung wie beim Spieler.
  return gruppeFuerLevel(level)
}

/** Selbsteinschaetzung fuer Gaeste auf pingponglounge.ch.
 *
 *  Ein Gast hat kein Profil und damit kein Level. Statt ihm sieben technische
 *  Stufen vorzulegen, waehlt er eine von zwei Beschreibungen — und die laeuft
 *  durch GENAU DIESELBE Abbildung wie das Level eines Spielers
 *  (gruppeFuerLevel). Es gibt also keine zweite Gruppenlogik, nur einen
 *  zweiten Weg zu derselben. */
export type OgGastStaerke = { key: string; label: string; beschreibung: string; level: number }
export const OG_GAST_STAERKEN: OgGastStaerke[] = [
  { key: "einstieg", label: "Anfänger / Freizeit", beschreibung: "Spielt selten bis gelegentlich, ohne Wettkampferfahrung.", level: 2 },
  { key: "fortgeschritten", label: "Fortgeschritten", beschreibung: "Sichere Grundschläge, längere Ballwechsel, Verein oder Turniere.", level: 5 },
]
export function gastGruppe(key: string | null | undefined): "einstieg" | "pro" | null {
  const s = OG_GAST_STAERKEN.find(x => x.key === key)
  return s ? gruppeFuerLevel(s.level) : null
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/**
 * Legt die Termine der nächsten Wochen an — idempotent.
 * Der series_key (Standort + Datum + Gruppe) ist eindeutig: läuft die Funktion
 * zehnmal, entstehen trotzdem keine Doppel-Termine.
 *
 * Wird täglich vom Cron aufgerufen, damit immer drei Wochen im Voraus buchbar sind.
 */
export async function ensureOpenGames(admin: SupabaseClient): Promise<number> {
  const heute = new Date()
  heute.setHours(0, 0, 0, 0)

  const neue: Array<Record<string, unknown>> = []

  for (let i = 0; i < OG_VORLAUF_TAGE; i++) {
    const tag = new Date(heute)
    tag.setDate(heute.getDate() + i)
    const ds = iso(tag)
    if (ds > OG_BIS_DATUM) continue      // testweise bis Ende Oktober
    const wochentag = tag.getDay()

    for (const ort of OG_STANDORTE) {
      if (OG_BLACKOUT[ort.id]?.includes(ds)) continue   // Turniertag → kein Open Game
      for (const slot of ort.slots) {
        if (slot.day !== wochentag) continue
        const dauer = (slot.end - slot.start) * 60
        for (const g of slot.gruppen) {
          neue.push({
            series_key: `${ort.id}-${ds}-${g.key}`,
            is_official: true,
            kind: "open_game",
            created_by: null,
            location_id: ort.id,
            location_name: ort.name,
            date: ds,
            start_hour: slot.start,
            end_hour: slot.end,
            duration_minutes: dauer,
            max_players: g.plaetze,
            current_players: 0,
            price_per_player: OG_PREIS_CHF,
            level: g.level,
            status: "open",
            notes: `${g.name} · Level ${g.level}`,
          })
        }
      }
    }

    // Geführte Trainings — Level offen, eigener Preis, kind=training
    for (const t of OG_TRAININGS) {
      if (t.day !== wochentag) continue
      neue.push({
        series_key: `${t.location_id}-${ds}-training`,
        is_official: true,
        kind: "training",
        created_by: null,
        location_id: t.location_id,
        location_name: t.location_name,
        date: ds,
        start_hour: t.start,
        end_hour: null,
        duration_minutes: t.dauerMin,
        max_players: t.plaetze,
        current_players: 0,
        price_per_player: OG_TRAINING_PREIS_CHF,
        level: "alle",
        status: "open",
        notes: "Geführtes Training · alle Level",
      })
    }
  }

  // Single Nights (feste Termine) — offizielle Ticket-Events, kind=single_night.
  // Preis pro Person = 0, weil die Preise ticketbasiert im Checkout berechnet werden.
  const heuteIso = iso(heute)
  for (const t of SINGLE_NIGHT_DATES) {
    const ds = t.datum
    // OG_BIS_DATUM begrenzt bewusst nur die automatisch erzeugten Wochentermine.
    // Single Nights sind von Hand gesetzte Einzeltermine — sie sollen auch
    // weiter im Voraus entstehen duerfen.
    if (ds < heuteIso) continue
    neue.push({
      series_key: `singlenight-${ds}`,
      is_official: true,
      kind: "single_night",
      created_by: null,
      location_id: t.ortId,
      location_name: t.ortName,
      date: ds,
      start_hour: SINGLE_NIGHT_START,
      end_hour: SINGLE_NIGHT_END,
      duration_minutes: (SINGLE_NIGHT_END - SINGLE_NIGHT_START) * 60,
      max_players: SINGLE_NIGHT_PLAETZE,
      current_players: 0,
      price_per_player: 0,
      level: "alle",
      status: "open",
      notes: "Single Night",
    })
  }

  if (neue.length === 0) return 0

  // onConflict auf series_key: bereits angelegte Termine bleiben unangetastet,
  // damit Anmeldungen und Ergebnisse nicht überschrieben werden.
  const { error } = await admin
    .from("open_games")
    .upsert(neue, { onConflict: "series_key", ignoreDuplicates: true })

  if (error) {
    console.error("Open Games anlegen fehlgeschlagen:", error)
    return 0
  }
  return neue.length
}

/** Beginn eines Spiels als Zeitpunkt — für Storno-Frist und "ist es vorbei?". */
export function startZeit(game: { date: string; start_hour: number | null }): Date {
  return new Date(`${game.date}T${String(game.start_hour ?? 19).padStart(2, "0")}:00:00`)
}

/** Darf noch storniert werden (mit Geld zurück)? */
export function stornoMoeglich(game: { date: string; start_hour: number | null }): boolean {
  const frist = startZeit(game).getTime() - OG_STORNO_STUNDEN * 3600 * 1000
  return Date.now() < frist
}
