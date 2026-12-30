// ─── PPL-MAILS AUS DER PLAYER-APP: REINES RENDERN, KEIN VERSAND (30.12.2026) ─
// Regel (Oliver): Was ein Gast in der Lounge bucht — Single Night, Turnier,
// Open Game, Training, Trainingscamp — und jede interne Meldung dazu kommt im
// PPL-Look (ENDGAME). Der PLAYER-Look bleibt für Liga, Forderungen, Resultate
// und PingPoints. Die Hülle ist dieselbe Datei wie auf der Website (ppl-mail.ts).

import { EG_MAIL, htmlSicher as h, pplMailEndgame, pplMailIntern } from "./ppl-mail"

/** «CHF 39.–» bzw. «CHF 12.50». */
export const chf = (n: number) => `CHF ${n.toFixed(2).replace(/\.00$/, ".–")}`

const datumLang = (iso: string | null | undefined) => iso
  ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  : ""

const FUSS = "Fragen? Antworte einfach auf diese Mail oder schreib uns auf WhatsApp."
const link = (url: string, text: string) => `<a href="${h(url)}" style="color:#FFFFFF;">${text}</a>`

export function singleNightTicketHtml(p: {
  bookingId: string; name?: string | null; datum?: string | null; startStunde?: number | null; ort?: string | null
  personen: number; betragChf: number; stornoLink: string
}): string {
  const vorname = (p.name || "").trim().split(/\s+/)[0]
  return pplMailEndgame({
    titel: "Dein Ticket.", kopfBild: EG_MAIL.kopfTicket,
    ...(vorname ? { anrede: `Hoi ${vorname}` } : {}),
    einleitung: "Dein Platz an der Single Night ist gesichert. Wir freuen uns auf dich.",
    datenTitel: "Single Night",
    zeilen: [
      ...(p.datum ? [{ was: "Datum", wert: datumLang(p.datum) }] : []),
      { was: "Beginn", wert: `${String(p.startStunde ?? 19).padStart(2, "0")}:00 Uhr` },
      ...(p.ort ? [{ was: "Ort", wert: p.ort }] : []),
      { was: "Gültig für", wert: p.personen === 1 ? "1 Person" : `${p.personen} Personen` },
      { was: "Bezahlt", wert: p.betragChf > 0 ? chf(p.betragChf) : "mit Gutschein" },
      { was: "Ticketnr.", wert: p.bookingId.slice(0, 8).toUpperCase() },
    ],
    hinweis: `Zeig dieses Ticket an der Bar. <strong style="color:#FFFFFF;">Bis 24 Stunden vorher kannst du kostenlos stornieren:</strong> ${link(p.stornoLink, "Ticket stornieren")}`,
    fussText: FUSS,
  })
}

export function campBestaetigungHtml(p: { einheiten: number; betragChf: number; stornoLink: string }): string {
  return pplMailEndgame({
    dach: "Trainingscamp", titel: "Dein Training steht.",
    einleitung: "Danke für deine Anmeldung zum Trainingscamp. Wir freuen uns auf dich.",
    datenTitel: "Deine Buchung",
    zeilen: [
      { was: "Einheiten", wert: String(p.einheiten) },
      { was: "Bezahlt", wert: chf(p.betragChf) },
    ],
    hinweis: `Bis 7 Tage vor der ersten Einheit kannst du gratis stornieren: ${link(p.stornoLink, "Buchung stornieren")}`,
    fussText: FUSS,
  })
}

export function spielBestaetigungHtml(p: {
  name: string; isTraining: boolean; location: string; whenLabel: string; priceChf: number; hatZutritt?: boolean; appUrl?: string
}): string {
  return pplMailEndgame({
    dach: p.isTraining ? "Training" : "Open Game", titel: p.isTraining ? "Dein Training steht." : "Du bist dabei.",
    anrede: `Hoi ${p.name}`, einleitung: "Dein Platz ist gesichert.",
    datenTitel: "Deine Buchung",
    zeilen: [
      { was: "Standort", wert: h(p.location) },
      { was: "Termin", wert: `${h(p.whenLabel)} Uhr` },
      { was: "Bezahlt", wert: chf(p.priceChf) },
    ],
    hinweis: `${p.hatZutritt ? "Dein QR-Code für die Tür erscheint am Termin-Tag in der Player-App auf deiner Buchungsseite.<br><br>" : ""}Bis 24 Stunden vorher kannst du absagen, dann bekommst du dein Geld zurück. Das geht in der App unter «Absagen».`,
    ...(p.hatZutritt && p.appUrl ? { aktionen: [{ text: "QR in der App öffnen", url: h(p.appUrl), haupt: true }] } : {}),
    fussText: FUSS,
  })
}

export function turnierBestaetigungHtml(p: {
  name: string; turnier: string; datumLabel: string; zeitLabel?: string; ort?: string; startgeldChf: number
  bezahlt: boolean; warteliste?: boolean; turnierUrl?: string; stornoText?: string; abmeldeUrl?: string
}): string {
  return pplMailEndgame({
    dach: p.warteliste ? "Warteliste" : "Anmeldebestätigung",
    titel: p.warteliste ? "Du bist auf der Warteliste." : "Du bist dabei.",
    anrede: `Hoi ${p.name}`,
    einleitung: p.warteliste
      ? "Sobald jemand absagt, rückst du nach. Wir melden uns per E-Mail."
      : "Wir haben deine Anmeldung erhalten.",
    datenTitel: "Deine Anmeldung",
    zeilen: [
      { was: "Turnier", wert: h(p.turnier) },
      { was: "Datum", wert: h(p.datumLabel) },
      ...(p.zeitLabel ? [{ was: "Zeit", wert: h(p.zeitLabel) }] : []),
      ...(p.ort ? [{ was: "Ort", wert: h(p.ort) }] : []),
      { was: "Startgeld", wert: p.startgeldChf > 0 ? `${chf(p.startgeldChf)}, ${p.bezahlt ? "bezahlt" : "zahlbar vor Ort"}` : "gratis" },
    ],
    hinweis: `${p.stornoText || "Kannst du doch nicht? Kein Problem – melde dich bis 24 Stunden vor dem Turnier ab, dann ist es kostenlos. Danach müssen wir den Platz leider verrechnen, weil er für andere blockiert war."}${
      p.abmeldeUrl ? ` ${link(p.abmeldeUrl, "Hier abmelden")}` : " Zum Abmelden einfach auf diese Mail antworten."}<br><br>Bring Hallenschuhe mit. Schläger und Bälle sind vor Ort.`,
    ...(p.turnierUrl ? { aktionen: [{ text: "Turnier ansehen", url: h(p.turnierUrl), haupt: true }] } : {}),
    fussText: FUSS,
  })
}

export function nachgeruecktHtml(p: { name: string; turnier: string; datumLabel: string; turnierUrl?: string }): string {
  return pplMailEndgame({
    dach: "Platz frei geworden", titel: "Du bist dabei.",
    anrede: `Hoi ${p.name}`, einleitung: "Es ist ein Platz frei geworden. Du rückst von der Warteliste nach.",
    datenTitel: "Deine Anmeldung",
    zeilen: [{ was: "Turnier", wert: h(p.turnier) }, { was: "Datum", wert: h(p.datumLabel) }],
    hinweis: "Wenn es dir doch nicht passt, antworte kurz auf diese Mail. Dann rückt die nächste Person nach.",
    ...(p.turnierUrl ? { aktionen: [{ text: "Turnier ansehen", url: h(p.turnierUrl), haupt: true }] } : {}),
    fussText: FUSS,
  })
}

/** Interne Meldung. Werte und Hinweis werden hier maskiert. */
export function internHtml(p: {
  titel: string; zeilen: { was: string; wert: string | null | undefined }[]; hinweis?: string; knopf?: { text: string; url: string }
}): string {
  return pplMailIntern({
    titel: p.titel,
    zeilen: p.zeilen.filter(z => z.wert).map(z => ({ was: z.was, wert: h(z.wert) })),
    ...(p.hinweis ? { hinweis: h(p.hinweis) } : {}),
    ...(p.knopf ? { aktionen: [{ text: p.knopf.text, url: h(p.knopf.url), haupt: true }] } : {}),
  })
}
