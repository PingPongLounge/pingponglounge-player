/* ── SINGLE NIGHT: PREISREGEL VON DER DATENBANK BIS STRIPE ───────────────────
   Laeuft im normalen `npm test`, ohne Zugang zu Datenbank oder Stripe:
   - Postgres laeuft im Speicher (PGlite) mit den ECHTEN Migrationen 0001 + 0002.
   - Checkout, Gutschein-Vorschau, Event-Liste und Webhook sind die echten Routen.
   - Von Stripe ist nur das Anlegen der Zahlung ersetzt; mitgelesen wird, welcher
     Betrag verlangt wuerde. Die Webhook-Signatur prueft die echte Bibliothek.   */
import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { PGlite } from "@electric-sql/pglite"

const H = vi.hoisted(() => ({ stripe: [] as any[], mails: [] as any[], db: null as any, rpcFehler: false }))

vi.mock("stripe", async (orig) => {
  const Echt = ((await orig()) as any).default
  class TestStripe extends Echt {
    constructor(k: string) {
      super(k)
      ;(this as any).checkout = { sessions: { create: async (a: any) => { H.stripe.push(a); return { id: `cs_test_${H.stripe.length}`, url: "https://stripe.example/pay" } } } }
    }
  }
  return { default: TestStripe }
})
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => H.db }))
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }))
vi.mock("@/lib/ratelimit", () => ({ rateLimited: () => false, clientIp: () => "127.0.0.1" }))
vi.mock("@/lib/email", () => ({
  melde: vi.fn(), sendBookingConfirm: vi.fn(), sendTournamentConfirm: vi.fn(), sendTournamentStaffNotice: vi.fn(),
  sendEmail: async (o: any) => { H.mails.push(o); return { ok: true } },
}))

const pg = new PGlite()
const EV = "44444444-4444-4444-8444-444444444444"
const SECRET = "whsec_test_nur_lokal"
const q = (n: string) => `"${n}"`

/* Kleinster Supabase-Ersatz: uebersetzt die benutzten Aufrufe in echtes SQL. */
class Abfrage {
  private wo: string[] = []; private p: any[] = []; private op = "select"; private d: any; private eins = false; private ende = ""
  constructor(private t: string) {}
  private b(c: string, o: string, v: any) { this.p.push(v); this.wo.push(`${q(c)} ${o} $${this.p.length}`); return this }
  select() { return this }
  insert(d: any) { this.op = "insert"; this.d = d; return this }
  update(d: any) { this.op = "update"; this.d = d; return this }
  eq(c: string, v: any) { return this.b(c, "=", v) }
  neq(c: string, v: any) { return this.b(c, "<>", v) }
  gte(c: string, v: any) { return this.b(c, ">=", v) }
  in(c: string, v: any[]) { this.wo.push(v.length ? `${q(c)}::text in (${v.map(x => { this.p.push(x); return `$${this.p.length}` }).join(",")})` : "false"); return this }
  order(c: string) { this.ende = ` order by ${q(c)}`; return this }
  limit() { return this }
  maybeSingle() { this.eins = true; return this }
  single() { this.eins = true; return this }
  then(ok: any, f: any) { return this.lauf().then(ok, f) }
  private async lauf() {
    const wo = this.wo.length ? ` where ${this.wo.join(" and ")}` : ""
    let sql = `select * from public.${q(this.t)}${wo}${this.ende}`; let p = this.p
    if (this.op === "insert") { const k = Object.keys(this.d); p = Object.values(this.d); sql = `insert into public.${q(this.t)} (${k.map(q)}) values (${k.map((_, i) => `$${i + 1}`)}) returning *` }
    if (this.op === "update") { const k = Object.keys(this.d); p = [...this.p, ...Object.values(this.d)]; sql = `update public.${q(this.t)} set ${k.map((x, i) => `${q(x)}=$${this.p.length + i + 1}`)}${wo} returning *` }
    try {
      const r = (await pg.query<any>(sql, p)).rows.map(z => { const o = { ...z }; for (const k in o) if (o[k] instanceof Date) o[k] = k === "date" ? o[k].toISOString().slice(0, 10) : o[k].toISOString(); return o })
      return { data: this.eins ? r[0] ?? null : r, error: null }
    } catch (e: any) { return { data: null, error: { message: e.message } } }
  }
}
H.db = {
  from: (t: string) => new Abfrage(t),
  rpc: async (n: string, a: any) => {
    if (H.rpcFehler) return { data: null, error: { message: "Testfehler" } }
    // Die Uhr der Datenbank folgt der Testuhr.
    const args = n === "single_night_preise" ? { ...a, p_jetzt: new Date().toISOString() } : a
    const k = Object.keys(args)
    const r = (await pg.query<any>(`select * from public.${n}(${k.map((x, i) => `${x} => $${i + 1}`)})`, Object.values(args))).rows
    return { data: n === "single_night_preise" ? r : r[0]?.[n] ?? null, error: null }
  },
}

const uhr = (iso: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(iso) })
const anfrage = (body: any): any => ({ json: async () => body, headers: new Headers() })
const buchen = async (ticket_type: string, code?: string, extra = {}) => {
  const { POST } = await import("@/app/api/single-night/checkout/route")
  const r = await POST(anfrage({ event_id: EV, ticket_type, gutschein_code: code, guest: { name: "Test Gast", email: "sn@example.com" }, ...extra }))
  return { status: r.status, j: await r.json() }
}
const vorschau = async (ticket_type: string, code: string) => {
  const { POST } = await import("@/app/api/gutschein/pruefen/route")
  return (await POST(anfrage({ code, art: "single_night", event_id: EV, ticket_type }))).json()
}
const liste = async () => { const { GET } = await import("@/app/api/single-night/route"); return (await GET()).json() }
const buchung = async () => (await pg.query<any>("select * from single_night_bookings order by created_at desc limit 1")).rows[0]
const webhook = async (type: string, meta: any) => {
  const Stripe = (await import("stripe")).default
  const body = JSON.stringify({ id: "evt_test", object: "event", type, data: { object: { id: "cs_test_1", object: "checkout.session", payment_status: "paid", payment_intent: "pi_test_1", metadata: meta } } })
  const sig = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload: body, secret: SECRET, timestamp: Math.floor(Date.now() / 1000) })
  const { POST } = await import("@/app/api/booking/webhook/route")
  return POST({ headers: new Headers({ "stripe-signature": sig }), text: async () => body } as any)
}

beforeAll(async () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_platzhalter"
  process.env.STRIPE_WEBHOOK_SECRET = SECRET
  const mig = (n: string) => fs.readFileSync(path.resolve(__dirname, "../supabase/migrations", n), "utf8")
  await pg.exec(`
    create role anon; create role authenticated; create role service_role;
    create table discount_codes (id uuid primary key default gen_random_uuid(), code text not null unique, kind text not null default 'percent',
      value numeric not null, is_active boolean not null default true, expires_at timestamptz, max_uses int, times_used int not null default 0, label text, created_at timestamptz default now());
    create table open_game_players (id uuid primary key default gen_random_uuid());
    create table open_games (id uuid primary key, kind text, status text, date date, start_hour int, location_name text, max_players int, price_per_player numeric);
    create table single_night_bookings (id uuid primary key default gen_random_uuid(), event_id uuid references open_games(id), user_id uuid, guest_name text, guest_email text, guest_phone text,
      ticket_type text, persons int not null default 1 check (persons between 1 and 2), amount_chf numeric, payment_status text default 'reserved', stripe_session_id text, stripe_payment_intent text,
      reserved_until timestamptz, cancelled_at timestamptz, cancel_token uuid, created_at timestamptz default now(), updated_at timestamptz default now());`)
  await pg.exec(mig("0001_event_gutscheine.sql"))
  await pg.exec(mig("0002_single_night_preise.sql"))
  for (const p of [20, 30, 50, 100]) await pg.query("insert into discount_codes(code,value,scope) values ($1,$2,'{single_night}')", [`T${p}`, p])
}, 60_000)
beforeEach(async () => {
  H.stripe.length = 0; H.mails.length = 0; H.rpcFehler = false
  await pg.exec(`truncate single_night_bookings, voucher_redemptions, open_games cascade;
    insert into open_games values ('${EV}','single_night','open','2027-01-29',19,'Oerlikon',32,29)`)
})
afterEach(() => vi.useRealTimers())

describe("Stichtag in Schweizer Zeit", () => {
  const preis = async (datum: string, jetzt: string) => {
    await pg.query("update open_games set date=$1", [datum])
    return (await pg.query<any>("select * from single_night_preise(array[$1::uuid], $2)", [EV, jetzt])).rows.map(r => Number(r.preis_chf))
  }
  it.each([
    ["2027-01-29", "2026-12-17T23:59:59+01:00", 29],
    ["2027-01-29", "2026-12-18T00:00:00+01:00", 39],
    ["2027-01-29", "2026-12-31T23:59:59+01:00", 39],
    ["2027-01-29", "2027-01-01T00:00:00+01:00", 45],     // Ausnahme: 45 schon ab 1. Januar
    ["2027-01-29", "2026-12-31T23:30:00Z", 45],          // in der Schweiz schon Neujahr
    ["2027-02-26", "2027-01-14T23:59:59+01:00", 29],
    ["2027-02-26", "2027-01-15T00:00:00+01:00", 39],
    ["2027-02-26", "2027-02-04T23:59:59+01:00", 39],
    ["2027-02-26", "2027-02-05T00:00:00+01:00", 45],
    ["2027-04-16", "2027-03-25T23:59:59+01:00", 39],     // Zeitumstellung liegt dazwischen
    ["2027-04-16", "2027-03-26T00:00:00+01:00", 45],
    ["2027-07-30", "2027-06-17T23:59:59+02:00", 29],     // Sommerzeit
    ["2027-07-30", "2027-06-18T00:00:00+02:00", 39],
    ["2027-07-30", "2027-07-09T00:00:00+02:00", 45],
    ["2027-11-19", "2027-10-28T23:59:59+02:00", 39],
    ["2027-11-19", "2027-10-29T00:00:00+02:00", 45],
  ])("Event %s, jetzt %s → CHF %i, beide Tickets", async (d, j, soll) => {
    expect(await preis(d, j)).toEqual([soll, soll])
  })
  it("andere Events haben hier keinen Preis, und nur der Server darf fragen", async () => {
    await pg.exec("update open_games set kind='open_game'")
    expect(await preis("2027-01-29", "2026-12-25T12:00:00Z")).toEqual([])
    const r = (await pg.query<any>("select has_function_privilege('anon','single_night_preise(uuid[],timestamptz)','execute') a, has_function_privilege('service_role','single_night_preise(uuid[],timestamptz)','execute') s")).rows[0]
    expect(r).toEqual({ a: false, s: true })
  })
})

describe.each([
  ["als Super Early Bird", "2026-12-17T23:59:00+01:00", 29],
  ["als Early Bird", "2026-12-31T23:59:00+01:00", 39],
  ["zum Normalpreis", "2027-01-01T00:01:00+01:00", 45],
])("Buchung %s", (_n, zeit, voll) => {
  describe.each([["herren", 1], ["damen2for1", 2]])("%s", (art, personen) => {
    it("Anzeige, Datenbank und Stripe nennen denselben Preis; Webhook bestaetigt", async () => {
      uhr(zeit)
      const e = (await liste()).events[0]
      expect(e.tickets.find((t: any) => t.key === art)).toMatchObject({ price: voll, persons: personen })
      const { status, j } = await buchen(art, undefined, { price: 1, preis: 1, persons: 9 })
      expect(status).toBe(200)
      expect(j).toMatchObject({ preis: voll, preisVorher: voll })
      const li = H.stripe[0].line_items[0]
      expect(li.quantity).toBe(1)
      expect(li.price_data.unit_amount).toBe(voll * 100)
      expect(li.price_data.product_data.description.includes("2 Personen")).toBe(personen === 2)
      const b = await buchung()
      expect([Number(b.amount_chf), b.persons, b.payment_status]).toEqual([voll, personen, "reserved"])

      await webhook("checkout.session.completed", H.stripe[0].metadata)
      const n = await buchung()
      expect([Number(n.amount_chf), n.persons, n.payment_status]).toEqual([voll, personen, "paid"])
      expect((await liste()).events[0].frei).toBe(32 - personen)
      expect(H.mails[0].html).toContain(`CHF ${voll}`)
      expect(H.mails[0].html).toContain(personen === 2 ? "2 Personen" : "1 Person")
    })
    it.each([20, 30, 50])("Gutschein %i %%: Vorschau = Datenbank = Stripe", async (pz) => {
      uhr(zeit)
      const soll = Math.round(voll * (100 - pz)) / 100
      expect(await vorschau(art, `T${pz}`)).toMatchObject({ ok: true, preisVorher: voll, preisNachher: soll })
      const { j } = await buchen(art, `T${pz}`)
      expect(j).toMatchObject({ preis: soll, preisVorher: voll, prozent: pz })
      expect(H.stripe[0].line_items[0].price_data.unit_amount).toBe(Math.round(soll * 100))
      const b = await buchung()
      expect([Number(b.amount_chf), b.persons]).toEqual([soll, personen])
      const v = (await pg.query<any>("select * from voucher_redemptions")).rows
      expect(v).toHaveLength(1)
      expect([Number(v[0].preis_vorher), Number(v[0].preis_nachher)]).toEqual([voll, soll])
      await webhook("checkout.session.completed", H.stripe[0].metadata)
      expect((await pg.query<any>("select status from voucher_redemptions")).rows[0].status).toBe("confirmed")
    })
    it("Gutschein 100 %: gratis, ohne Stripe, richtige Personenzahl", async () => {
      uhr(zeit)
      expect(await vorschau(art, "T100")).toMatchObject({ preisVorher: voll, preisNachher: 0 })
      expect((await buchen(art, "T100")).j.gratis).toBe(true)
      expect(H.stripe).toHaveLength(0)
      const b = await buchung()
      expect([Number(b.amount_chf), b.persons, b.payment_status]).toEqual([0, personen, "paid"])
    })
  })
  it("falscher Code: abgewiesen, Platz wieder frei", async () => {
    uhr(zeit)
    expect((await buchen("herren", "GIBTSNICHT")).status).toBe(400)
    expect(H.stripe).toHaveLength(0)
    expect((await buchung()).payment_status).toBe("cancelled")
  })
})

describe("Randfaelle", () => {
  it("Zahlung kurz vor dem Stichtag begonnen, danach bezahlt: es bleibt bei CHF 39", async () => {
    uhr("2026-12-31T23:55:00+01:00")
    await buchen("damen2for1")
    uhr("2027-01-01T00:10:00+01:00")
    await webhook("checkout.session.completed", H.stripe[0].metadata)
    const b = await buchung()
    expect([Number(b.amount_chf), b.persons, b.payment_status]).toEqual([39, 2, "paid"])
  })
  it("Preis nicht lesbar: keine Buchung und keine Zahlung statt eines geratenen Preises", async () => {
    uhr("2026-12-28T12:00:00+01:00")
    H.rpcFehler = true
    expect((await buchen("herren")).status).toBe(503)
    expect(H.stripe).toHaveLength(0)
    expect(await buchung()).toBeUndefined()
  })
  it("ein letzter Platz reicht nicht fuer zwei Damen", async () => {
    uhr("2026-12-28T12:00:00+01:00")
    await pg.exec("update open_games set max_players=1")
    expect((await buchen("damen2for1")).status).toBe(400)
    expect((await buchen("herren")).status).toBe(200)
  })
})
