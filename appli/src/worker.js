// Serveur de SkilLife : un Worker Cloudflare + un Durable Object SQLite qui garde toute la partie.
import { DurableObject } from "cloudflare:workers";
import DEPART from "./depart.json";

const COLLECTIONS = new Set(["activites", "profils", "visuels", "questions", "duels", "vetos", "comptes", "provocations", "boss"]);
const ID = /^[\w-]{1,80}$/;
const MAX_IMAGE = 1_900_000, MAX_DOC = 40_000, MAX_OPS = 200, MAX_ESSAIS = 10, BLOCAGE = 15 * 60_000;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const erreur = (code, status) => json({ erreur: code }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const alea = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const hache = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/") && !u.pathname.startsWith("/img/")) return env.ASSETS.fetch(req);
    if (+(req.headers.get("content-length") || 0) > 4_000_000) return erreur("trop_gros", 413);
    return env.PARTIE.get(env.PARTIE.idFromName("partie")).fetch(req);
  }
};

export class Partie extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS docs (col TEXT, id TEXT, data TEXT, rev INTEGER, PRIMARY KEY (col, id));
      CREATE INDEX IF NOT EXISTS docs_rev ON docs (rev);
      CREATE TABLE IF NOT EXISTS meta (cle TEXT PRIMARY KEY, val TEXT);
      CREATE TABLE IF NOT EXISTS jetons (hash TEXT PRIMARY KEY, cree_le TEXT);
      CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT, data BLOB);`);
  }
  meta(c) { return this.sql.exec("SELECT val FROM meta WHERE cle = ?", c).toArray()[0]?.val ?? null; }
  setMeta(c, v) { this.sql.exec("INSERT OR REPLACE INTO meta VALUES (?, ?)", c, String(v)); }
  rev() { return +(this.meta("rev") || 0); }
  ecrire(col, id, data) { // data null = suppression (on garde une trace pour prévenir l'autre téléphone)
    const r = this.rev() + 1; this.setMeta("rev", r);
    this.sql.exec("INSERT OR REPLACE INTO docs VALUES (?, ?, ?, ?)", col, id, data === null ? null : JSON.stringify(data), r);
  }

  async fetch(req) {
    const u = new URL(req.url), m = req.method;
    try {
      if (m === "GET" && u.pathname.startsWith("/img/")) return this.image(u.pathname.slice(5));
      if (m === "GET" && u.pathname === "/api/etat") return json({ creee: !!this.meta("code") });
      if (m === "POST" && u.pathname === "/api/entrer") return await this.entrer(await req.json());
      const jeton = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
      if (!jeton || !this.sql.exec("SELECT 1 FROM jetons WHERE hash = ?", await hache(jeton)).toArray().length) return erreur("non_connecte", 401);
      if (m === "POST" && u.pathname === "/api/sync") return this.sync(await req.json());
      if (m === "POST" && u.pathname === "/api/image") return await this.deposer(req);
      return erreur("introuvable", 404);
    } catch (e) {
      if (e instanceof SyntaxError) return erreur("json_invalide", 400);
      console.error(e); return erreur("interne", 500);
    }
  }

  // Le premier qui ouvre le site crée la partie et choisit le code ; ensuite, ce code est demandé à chaque nouveau téléphone.
  async entrer(b) {
    const code = String(b?.code || "").trim();
    if (code.length < 8 || code.length > 100) return erreur("code_court", 400);
    const sel = this.meta("sel") || alea(16), h = await hache(sel + code);
    const attendu = this.meta("code");
    if (!attendu) {
      if (!b.creer) return erreur("pas_de_partie", 409);
      this.setMeta("sel", sel); this.setMeta("code", h);
      const mettre = o => Object.entries(o).forEach(([c, l]) => l.forEach(([id, d]) => this.ecrire(c, id, d)));
      mettre(DEPART.toujours);
      if (b.reprendre) mettre(DEPART.historique);
    } else {
      if (b.creer) return erreur("deja_creee", 409);
      const bloque = +(this.meta("bloque") || 0);
      if (bloque > Date.now()) return erreur("trop_essais", 429);
      if (h !== attendu) {
        const n = +(this.meta("essais") || 0) + 1;
        if (n >= MAX_ESSAIS) { this.setMeta("bloque", Date.now() + BLOCAGE); this.setMeta("essais", 0); } else this.setMeta("essais", n);
        return erreur("mauvais_code", 403);
      }
      this.setMeta("essais", 0);
    }
    const jeton = alea(32);
    this.sql.exec("INSERT INTO jetons VALUES (?, ?)", await hache(jeton), new Date().toISOString());
    return json({ jeton });
  }

  // Un seul aller-retour : applique les écritures en attente, renvoie ce qui a changé depuis la révision connue.
  sync(b) {
    const ops = Array.isArray(b?.ops) ? b.ops : [], depuis = Math.max(0, Math.floor(+b?.depuis || 0));
    if (ops.length > MAX_OPS) return erreur("trop_ecritures", 413);
    const refusees = [];
    this.ctx.storage.transactionSync(() => ops.forEach((o, i) => {
      const ok = o && COLLECTIONS.has(o.col) && ID.test(o.id || "") && ["set", "update", "delete"].includes(o.op) &&
        (o.op === "delete" || (o.data && typeof o.data === "object" && !Array.isArray(o.data) && JSON.stringify(o.data).length <= MAX_DOC));
      if (!ok) return refusees.push(i);
      if (o.op === "delete") return this.ecrire(o.col, o.id, null);
      if (o.op === "set") return this.ecrire(o.col, o.id, o.data);
      const l = this.sql.exec("SELECT data FROM docs WHERE col = ? AND id = ?", o.col, o.id).toArray()[0];
      if (l?.data) this.ecrire(o.col, o.id, { ...JSON.parse(l.data), ...o.data }); // supprimé entre-temps : on n'y touche pas
    }));
    const rev = this.rev(), complet = depuis === 0 || depuis > rev;
    const l = this.sql.exec("SELECT col, id, data FROM docs WHERE rev > ? ORDER BY rev", complet ? 0 : depuis).toArray();
    return json({ rev, complet, refusees, docs: l.filter(d => !complet || d.data !== null).map(d => [d.col, d.id, d.data === null ? null : JSON.parse(d.data)]) });
  }

  async deposer(req) {
    const type = (req.headers.get("content-type") || "").split(";")[0];
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(type)) return erreur("type_refuse", 415);
    const data = await req.arrayBuffer();
    if (!data.byteLength || data.byteLength > MAX_IMAGE) return erreur("trop_gros", 413);
    const id = alea(16);
    this.sql.exec("INSERT INTO images VALUES (?, ?, ?)", id, type, data);
    return json({ id });
  }
  image(id) {
    const l = this.sql.exec("SELECT type, data FROM images WHERE id = ?", id).toArray()[0];
    if (!l) return erreur("introuvable", 404);
    return new Response(l.data, { headers: { "content-type": l.type, "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, immutable" } });
  }
}
