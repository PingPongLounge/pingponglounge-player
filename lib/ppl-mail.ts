/* ─── GEMEINSAME VORLAGE FÜR WEBSITE UND PLAYER-APP (30.12.2026) ──────────────
   Diese Datei liegt wortgleich in beiden Projekten:
     pingponglounge-web     src/lib/mail/layout.ts   (hier wird geändert)
     pingponglounge-player  lib/ppl-mail.ts          (Kopie)
   Regel (Oliver, 30.12.2026): Was ein Gast in der Lounge bucht, kommt im
   PPL-Look, egal welches System die Mail verschickt. Der PLAYER-Look gilt nur
   für Liga, Forderungen, Resultate und PingPoints. Darum hier keine Imports. */

/* ─── EIN LAYOUT FÜR ALLE PPL-KUNDENMAILS ────────────────────────────────────
   Vorlage ist die von Oliver freigegebene Planyo-Bestätigungsmail (23.09.2026):
   heller Hintergrund, weisse Karte auf 600px, schwarzer Kopf mit Logo,
   Risskante darunter, Violett als einzige Akzentfarbe, Helvetica/Arial.

   Vorher hatte praktisch jede Mail ihr eigenes Aussehen — die Shop-Bestätigung
   hell mit Pink, Buchungsbestätigung und Turnierabsage dunkel mit Türkis, die
   Teamevent-Bestätigung dunkel in wieder anderen Grautönen. Für den Gast sah
   das nach vier verschiedenen Firmen aus.

   Das hier ist kein Mailsystem, sondern eine Hülle: Kopf, Karte, Fuss. Was in
   der Mail steht, entscheidet weiterhin die aufrufende Stelle.

   DUNKELMODUS (25.09.2026)
   Gmail und einige andere Programme drehen im Dunkelmodus die Farben um. Aus
   dem schwarzen Kopf wurde dabei eine weisse Flaeche mit weissem Logo darauf —
   unsichtbar. Bilder werden NICHT umgefaerbt. Deshalb sind Logo und Risskante
   jetzt ein einziges Bild (kopf.png, schwarzer Balken samt Logo und Riss).
   Die beiden color-scheme-Angaben bitten zusaetzlich darum, nichts zu drehen;
   Apple Mail hoert darauf, Gmail nicht immer — das Bild wirkt in jedem Fall.

   Mailtauglich heisst: Tabellen statt Flexbox, Inline-Styles statt Klassen,
   keine Web-Schriften. Outlook rendert nichts anderes zuverlässig.          */

const VIOLETT = "#8C3DFF";
const SCHWARZ = "#080808";

export interface MailZeile { was: string; wert: string }

export interface MailAktion {
  text: string;
  url: string;
  /** Eine Mail hat höchstens eine Hauptaktion. */
  haupt?: boolean;
}

export interface MailInhalt {
  /** "Hoi Max" — ohne Anrede bleibt die Zeile weg. */
  anrede?: string;
  titel: string;
  einleitung?: string;
  /** Der graue Kasten mit Standort, Datum, Preis … */
  zeilen?: MailZeile[];
  /** Kasten mit violettem Balken links — für die eine wichtige Bedingung. */
  hinweis?: string;
  aktionen?: MailAktion[];
  /** Zusätzliche, bereits fertige Blöcke (z. B. eine Positionsliste). */
  extra?: string;
  /** Ersetzt den Standardsatz über dem Impressum. */
  fussText?: string;
  /** 23.12.2026 (nur ENDGAME-Hülle): kleine Zeile über dem Titel, z. B. «Buchungsbestätigung». */
  dach?: string;
  /** 29.12.2026 (nur ENDGAME-Hülle): eigenes Kopfbild, in dem Logo, Balken UND Titel schon stecken. */
  kopfBild?: string;
  /** 23.12.2026 (nur ENDGAME-Hülle): Überschrift des Datenkastens, z. B. «Eure Buchung». */
  datenTitel?: string;
  /** 23.12.2026 (nur ENDGAME-Hülle): Gruss am Ende. false = kein Gruss. Standard «Bis bald! Euer Ping Pong Lounge Team». */
  gruss?: string | false;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* 18.12.2026 (Sicherheit): Werte aus Formularen dürfen kein HTML in die Mail bringen.
   Bereits maskierte Werte (&lt; …) bleiben unverändert, ein <br> bleibt erlaubt. */
const wertSicher = (s: string) =>
  String(s ?? "").replace(/<(?!br\s*\/?>)/gi, "&lt;").replace(/(?<!<br\s*\/?)>/gi, "&gt;");

/* 18.12.2026 (Sicherheit): Für Werte, die mitten in einem HTML-Satz oder in einem Attribut stehen
   (Einleitung, Bildadresse). Bereits maskierte Zeichen (&uuml; …) bleiben, wie sie sind. */
export const htmlSicher = (s: unknown): string =>
  String(s ?? "").replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Die fertige Mail als vollständiges HTML-Dokument. */
export function pplMail(i: MailInhalt): string {
  const zeilen = (i.zeilen ?? []).map(z => `
          <tr><td style="padding:5px 0;color:#777;width:130px;">${esc(z.was)}</td><td style="padding:5px 0;font-weight:700;">${wertSicher(z.wert)}</td></tr>`).join("");

  const datenBlock = zeilen ? `
  <tr><td style="padding:22px 28px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f7f6f3;border-radius:10px;">
      <tr><td style="padding:18px 20px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:15px;color:${SCHWARZ};">${zeilen}
        </table>
      </td></tr>
    </table>
  </td></tr>` : "";

  const hinweisBlock = i.hinweis ? `
  <tr><td style="padding:18px 28px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f7f6f3;border-radius:8px;">
      <tr>
        <td style="width:3px;background:${VIOLETT};border-radius:8px 0 0 8px;font-size:0;line-height:0;">&nbsp;</td>
        <td style="padding:13px 16px;font-size:13.5px;line-height:1.55;color:#444;">${i.hinweis}</td>
      </tr>
    </table>
  </td></tr>` : "";

  const knoepfe = (i.aktionen ?? []).map((a, n) => {
    const abstand = n === 0 ? "" : `<td style="width:10px;"></td>`;
    return a.haupt
      ? `${abstand}<td style="background:${VIOLETT};border-radius:100px;"><a href="${a.url}" style="display:inline-block;padding:13px 26px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#ffffff;text-decoration:none;">${esc(a.text)}</a></td>`
      : `${abstand}<td style="border:1px solid #ddd;border-radius:100px;"><a href="${a.url}" style="display:inline-block;padding:12px 22px;font-size:13px;font-weight:700;color:${SCHWARZ};text-decoration:none;">${esc(a.text)}</a></td>`;
  }).join("");

  const aktionsBlock = knoepfe ? `
  <tr><td style="padding:22px 28px 0;">
    <table cellpadding="0" cellspacing="0" border="0"><tr>${knoepfe}</tr></table>
  </td></tr>` : "";

  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f0ec;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">

  <tr><td style="padding:0;font-size:0;line-height:0;">
    <img src="https://pingponglounge.ch/assets/email/kopf.png" alt="Ping Pong Lounge" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
  </td></tr>

  <tr><td style="padding:14px 28px 0;">
    ${i.anrede ? `<p style="margin:0 0 6px;font-size:15px;color:#666;">${esc(i.anrede)}</p>` : ""}
    <h1 style="margin:0 0 10px;font-size:30px;line-height:1.1;color:${SCHWARZ};font-weight:800;letter-spacing:-.02em;">${esc(i.titel)}</h1>
    ${i.einleitung ? `<p style="margin:0;font-size:15px;line-height:1.6;color:#555;">${i.einleitung}</p>` : ""}
  </td></tr>
${datenBlock}${i.extra ?? ""}${hinweisBlock}${aktionsBlock}

  <tr><td style="padding:26px 28px 30px;">
    <hr style="border:0;border-top:1px solid #eee;margin:0 0 18px;">
    <p style="margin:0 0 4px;font-size:13px;color:#888;line-height:1.6;">
      ${i.fussText ?? "Fragen? Antworte einfach auf diese Mail oder schreib uns auf WhatsApp."}
    </p>
    <p style="margin:0;font-size:12px;color:#aaa;line-height:1.6;">
      Ping Pong Lounge<br>
      <a href="https://pingponglounge.ch" style="color:#aaa;">pingponglounge.ch</a>
    </p>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

/** Ein Block mit eigener Überschrift und freiem Inhalt — für Positionslisten. */
export function mailBlock(inhalt: string): string {
  return `
  <tr><td style="padding:22px 28px 0;">${inhalt}</td></tr>`;
}

/**
 * Dieselbe Hülle, aber mit freiem Inhalt statt Titel/Datenkasten.
 *
 * Für Mails, die ihren Text schon fertig mitbringen — Offerten und
 * Rechnungen. Deren Inhalt ist bewusst schlicht (ein E-Mail-Client kann das
 * Dokumentlayout nicht darstellen, die PDF hängt ohnehin an). Nur der Rahmen
 * ringsum war ein anderer als bei allen übrigen PPL-Mails; genau den
 * vereinheitlicht diese Funktion, ohne ein Wort am Text zu ändern.
 */
export function pplRahmen(inhalt: string, fussText?: string): string {
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f0ec;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">

  <tr><td style="padding:0;font-size:0;line-height:0;">
    <img src="https://pingponglounge.ch/assets/email/kopf.png" alt="Ping Pong Lounge" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
  </td></tr>

  <tr><td style="padding:22px 28px 0;font-size:15px;line-height:1.55;color:#080808;">${inhalt}</td></tr>

  <tr><td style="padding:26px 28px 30px;">
    <hr style="border:0;border-top:1px solid #eee;margin:0 0 18px;">
    <p style="margin:0;font-size:12px;color:#aaa;line-height:1.6;">
      ${fussText ?? 'Ping Pong Lounge &middot; <a href="mailto:events@pingponglounge.ch" style="color:#aaa;">events@pingponglounge.ch</a>'}<br>
      <a href="https://pingponglounge.ch" style="color:#aaa;">pingponglounge.ch</a>
    </p>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

/* ─── ENDGAME-HÜLLE FÜR KUNDENMAILS (08.12.2026) ─────────────────────────────
   Dieselbe Hülle wie pplMail(), in der Markenwelt ENDGAME: schwarzer Grund
   #0B0B0C, Karten in Anthrazit #161618, weisse Schrift, Nebentext hellgrau,
   Titel fett in Versalien, Logo mittig auf Schwarz (Brand Guide, Kapitel 6).

   Bewusst eine ZWEITE Funktion und keine Änderung an pplMail()/pplRahmen():
   die Mails des Verwaltungstools (Offerten, Rechnungen …) benutzen jene beiden
   weiter und bleiben Byte für Byte, wie sie sind. Ob eine Kundenmail diese
   Hülle bekommt, entscheidet der ENDGAME-Schalter in lib/mail/kundenmails.ts —
   hier steht kein Schalter und kein Import.

   Mailtauglich wie oben: Tabellen, Inline-Styles, keine Web-Schrift (Barlow
   steht vorne im Schriftstapel und greift nur, wo sie installiert ist).
   Der Verlaufsrand des Hauptknopfs ist eine Zelle mit Verlauf als Hintergrund
   und 2 px Innenabstand um eine dunkle Zelle. Outlook kennt keine Verläufe
   und zeigt stattdessen die Grundfarbe Violett — also einen violetten Rand.
   Kein Schatten, kein Neonlicht.                                            */

export const EG_MAIL = {
  grund: "#0B0B0C",
  karte: "#161618",
  linie: "#2A2A2E",
  text: "#FFFFFF",
  neben: "#B8B8BE",
  violett: "#8950F5",
  verlauf: "linear-gradient(90deg,#00BDCC 0%,#8950F5 50%,#DE2BD8 100%)",
  schrift: "Barlow,'Helvetica Neue',Arial,sans-serif",
  logo: "https://pingponglounge.ch/logo-ppl-white.png",
  /** Logo auf Schwarz mit Hue-Licht und Hue-Balken (Oliver, 30.12.2026), 1200 px breit. */
  kopf: "https://pingponglounge.ch/assets/email/kopf-endgame.jpg",
  /** Dasselbe mit dem Titel «DEINE BUCHUNG STEHT.» in Barlow. */
  kopfBuchung: "https://pingponglounge.ch/assets/email/kopf-endgame-buchung.jpg",
  /** Dasselbe mit dem Titel «DEIN TICKET.». */
  kopfTicket: "https://pingponglounge.ch/assets/email/kopf-endgame-ticket.jpg",
} as const;

/* ─── SCHUTZ GEGEN DAS UMFÄRBEN IN GMAIL (29.12.2026) ────────────────────────
   Gmail auf dem iPhone dreht im Dunkelmodus auch dunkle Mails um: aus Schwarz
   wird Hell, das weisse Logo verschwindet. Die color-scheme-Angaben helfen dort
   nicht. Was hilft:
   - Flächen: Verläufe und Bilder färbt Gmail nicht um. Jede Fläche bekommt
     darum zusätzlich einen einfarbigen Verlauf (egFlaeche).
   - Schrift: egText legt zwei Hüllen darum, die Gmails Umkehrung wieder
     zurückdrehen (mix-blend-mode, greift über «u + .body» nur in Gmail).
     Das geht nur mit Weiss und Grautönen – farbige Schrift in den Mails vermeiden.
   - Linien: border-Farben werden umgefärbt, darum egLinie statt border.      */

/** Style-Angabe für eine Fläche, die Gmail nicht umfärbt. */
export const egFlaeche = (farbe: string): string =>
  `background-color:${farbe};background-image:linear-gradient(${farbe},${farbe});`;

/** Text (nur Weiss oder Grau), dessen Farbe in Gmail erhalten bleibt. */
export const egText = (html: string): string =>
  `<div class="gs"><div class="gd">${html}</div></div>`;

/** Trennlinie als Tabellenzeile. */
export const egLinie = (spalten: number, farbe: string = EG_MAIL.linie, hoehe = 1): string =>
  `<tr><td colspan="${spalten}" height="${hoehe}" bgcolor="${farbe}" style="height:${hoehe}px;font-size:0;line-height:0;${egFlaeche(farbe)}">&nbsp;</td></tr>`;

/** Die fertige Kundenmail im ENDGAME-Design. Gleiche Eingabe wie pplMail().
    23.12.2026 nach Olivers Entwurf: Logo links auf Schwarz, violetter Balken, kleine Dachzeile,
    grosser Titel in Versalien, Datenkasten mit Überschrift und rechtsbündigen Werten,
    Hauptknopf über die ganze Breite, Gruss, Fuss in eigener Fläche. Inhalte und Links unverändert. */
export function pplMailEndgame(i: MailInhalt): string {
  const E = EG_MAIL, HELL = "#F0F0F2", KASTEN = "#101012";
  const zeilen = (i.zeilen ?? []).map((z, n) => `${n > 0 || i.datenTitel ? egLinie(2) : ""}
        <tr><td valign="top" width="38%" style="width:38%;padding:11px 8px 11px 17px;color:${E.neben};font-size:16px;line-height:1.4;">${egText(wertSicher(z.was))}</td><td valign="top" align="right" style="padding:11px 17px 11px 0;text-align:right;font-size:16px;line-height:1.4;font-weight:700;color:${E.text};word-break:break-word;overflow-wrap:anywhere;">${egText(wertSicher(z.wert))}</td></tr>`).join("");

  /* Rahmen als 1 px Innenabstand um die Fläche, nicht als border (siehe Schutz oben). */
  const datenBlock = zeilen ? `
  <tr><td class="r" style="padding:24px 28px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${E.linie}" style="width:100%;${egFlaeche(E.linie)}"><tr><td style="padding:1px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${E.karte}" style="width:100%;${egFlaeche(E.karte)}font-family:${E.schrift};color:${E.text};">
      ${i.datenTitel ? `<tr><td colspan="2" style="padding:15px 17px 12px;font-weight:700;font-size:18px;color:${E.text};">${egText(esc(i.datenTitel))}</td></tr>` : ""}${zeilen}
    </table></td></tr></table>
  </td></tr>` : "";

  const hinweisBlock = i.hinweis ? `
  <tr><td class="r" style="padding:18px 28px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${E.karte}" style="${egFlaeche(E.karte)}">
      <tr>
        <td width="4" bgcolor="${E.violett}" style="width:4px;background-color:${E.violett};background-image:linear-gradient(180deg,#00BDCC,#8950F5,#DE2BD8);font-size:0;line-height:0;">&nbsp;</td>
        <td style="padding:14px 16px;font-family:${E.schrift};font-size:16px;line-height:1.5;color:${HELL};">${egText(i.hinweis)}</td>
      </tr>
    </table>
  </td></tr>` : "";

  /* Hauptknopf wie auf der Webseite: dunkel mit Hue-Rand (Oliver, 30.12.2026). Outlook kennt keine
     Verläufe und zeigt den Rand in Violett. Weitere Knöpfe darunter mit grauem Rahmen. */
  const knoepfe = (i.aktionen ?? []).map((a, n) => {
    const oben = n === 0 ? 0 : 10;
    return a.haupt
      ? `<tr><td style="padding-top:${oben}px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${E.violett}" style="background-color:${E.violett};background-image:${E.verlauf};border-radius:6px;"><tr><td style="padding:2px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${E.grund}" style="${egFlaeche(E.grund)}border-radius:4px;mso-padding-alt:14px 18px;"><a href="${a.url}" style="display:block;padding:14px 18px;font-family:${E.schrift};font-size:16px;line-height:1.25;font-weight:700;color:#FFFFFF;text-decoration:none;">${egText(`${esc(a.text)}&nbsp;&nbsp;&rarr;`)}</a></td></tr></table></td></tr></table></td></tr>`
      : `<tr><td style="padding-top:${oben}px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#6A6A70" style="${egFlaeche("#6A6A70")}border-radius:6px;"><tr><td style="padding:1px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${KASTEN}" style="${egFlaeche(KASTEN)}border-radius:5px;mso-padding-alt:15px 18px;"><a href="${a.url}" style="display:block;padding:15px 18px;font-family:${E.schrift};font-size:16px;line-height:1.25;font-weight:700;color:#FFFFFF;text-decoration:none;">${egText(esc(a.text))}</a></td></tr></table></td></tr></table></td></tr>`;
  }).join("");

  const aktionsBlock = knoepfe ? `
  <tr><td class="r" style="padding:24px 28px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${knoepfe}</table>
  </td></tr>` : "";

  const gruss = i.gruss === false ? "" : `
  <tr><td class="r" style="padding:25px 28px 0;font-family:${E.schrift};font-size:16px;line-height:1.5;color:${HELL};">${egText(i.gruss ?? "Bis bald!<br>Euer Ping Pong Lounge Team")}</td></tr>`;

  /* Steckt der Titel im Kopfbild, entfallen Dachzeile und Textüberschrift. Zeigt ein
     Mailprogramm keine Bilder an, steht der Titel als Alternativtext da. */
  const kopfAlt = i.kopfBild ? `Ping Pong Lounge – ${esc(i.titel)}` : "Ping Pong Lounge";
  const titelBlock = i.kopfBild ? "" : `
    ${i.dach ? `<div style="margin:0 0 10px;font-size:14px;line-height:1.4;color:${E.neben};">${egText(esc(i.dach))}</div>` : ""}
    <h1 style="margin:0;font-family:${E.schrift};font-size:32px;line-height:1.05;color:${E.text};font-weight:800;text-transform:uppercase;letter-spacing:-.5px;">${egText(`<div style="padding:7px 0 2px;">${esc(i.titel)}</div>`)}</h1>`;
  const textBlock = i.anrede || i.einleitung
    ? `<div style="padding-top:${i.kopfBild ? 0 : 16}px;font-size:16px;line-height:1.5;color:${HELL};">${egText([i.anrede ? esc(i.anrede) : "", i.einleitung ?? ""].filter(Boolean).join("<br>"))}</div>` : "";

  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<style>u + .body .gs{background:#000000;mix-blend-mode:screen}u + .body .gd{background:#000000;mix-blend-mode:difference}u + .body .gd a{color:#FFFFFF!important}@media (min-width:600px){.r{padding-left:46px!important;padding-right:46px!important}}</style></head>
<body class="body" bgcolor="${E.grund}" style="margin:0;padding:0;${egFlaeche(E.grund)}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${E.grund}" style="${egFlaeche(E.grund)}font-family:${E.schrift};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${KASTEN}" style="width:100%;max-width:600px;${egFlaeche(KASTEN)}">

  <tr><td bgcolor="${KASTEN}" style="padding:0;font-size:0;line-height:0;${egFlaeche(KASTEN)}">
    <a href="https://pingponglounge.ch" style="text-decoration:none;color:${E.text};"><img src="${i.kopfBild ?? E.kopf}" alt="${kopfAlt}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:${E.text};font-family:${E.schrift};font-size:24px;line-height:1.3;font-weight:800;"></a>
  </td></tr>

  <tr><td class="r" style="padding:${i.kopfBild ? 4 : 30}px 28px 0;font-family:${E.schrift};">${titelBlock}
    ${textBlock}
  </td></tr>
${datenBlock}${i.extra ?? ""}${hinweisBlock}${aktionsBlock}${gruss}

  <tr><td class="r" style="padding:28px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td class="r" bgcolor="${E.karte}" style="padding:20px 28px;${egFlaeche(E.karte)}font-family:${E.schrift};font-size:14px;line-height:1.6;color:${E.neben};">${egText(`
    ${i.fussText ?? "Fragen? Antworte einfach auf diese Mail oder schreib uns auf WhatsApp."}<br><br>
    <strong style="color:#FFFFFF;">Ping Pong Lounge</strong><br>
    <a href="https://pingponglounge.ch" style="color:#FFFFFF;">pingponglounge.ch</a>`)}
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

/** Interne Meldung an PPL (30.12.2026, Oliver: auch die internen Mails im ENDGAME-Look).
    Gleiche Hülle wie die Kundenmails, mit Dachzeile «Intern» und ohne Gruss. */
export const pplMailIntern = (i: MailInhalt): string =>
  pplMailEndgame({ dach: "Intern", gruss: false, fussText: "Interne Meldung der Ping Pong Lounge.", ...i });

/** Interne Meldung aus einem fertigen Text: Zeilen «Bezeichnung: Wert» werden zum Datenkasten,
    alles Übrige steht darunter. Der Text selbst geht als Textfassung unverändert mit. */
export function pplMailInternAusText(titel: string, text: string): string {
  const zeilen: MailZeile[] = [], rest: string[] = [];
  let frei = false;
  for (const z of text.split("\n")) {
    if (z.startsWith("JSON: ") || /^—.*—$/.test(z.trim())) { frei = false; continue; }
    if (/^Nachricht:\s*$/.test(z)) { frei = true; continue; }
    const m = frei ? null : /^([^:]{2,40}):\s+(.+)$/.exec(z);
    if (m) zeilen.push({ was: m[1], wert: htmlSicher(m[2]) }); else rest.push(z);
  }
  const nachricht = rest.join("\n").trim();
  return pplMailIntern({ titel, zeilen, hinweis: nachricht ? htmlSicher(nachricht).replace(/\n/g, "<br>") : undefined });
}
