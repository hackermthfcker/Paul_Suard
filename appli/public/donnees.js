// DONNÉES : copie locale + file d'attente + synchro avec le serveur. Marche hors ligne ; tout repart au retour du réseau.
// Même forme d'API que la première version du jeu (collection().add/onSnapshot, doc().set/update/delete/onSnapshot).
const DONNEES = (() => {
  const lire = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
  const garder = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  let jeton = lire("sl_jeton", null), appareil = lire("sl_appareil", null);
  if (!appareil) { appareil = "tel_" + alea(); garder("sl_appareil", appareil); }
  let base = lire("sl_base", { rev: 0, cols: {} }), file = lire("sl_file", []);
  let pret = base.rev > 0, enCours = false, encore = false, minuteur = null;
  const abonnes = new Set(), surEtat = new Set();
  let etat = { enLigne: null, attente: file.length };

  function alea() { return [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, "0")).join(""); }
  const err = code => Object.assign(new Error(code), { code });
  function dire(o) { etat = { ...etat, ...o, attente: file.length }; surEtat.forEach(f => f(etat)); }
  async function appel(chemin, corps, entetes = {}) {
    let r;
    try { r = await fetch(chemin, { method: "POST", headers: { ...(jeton ? { authorization: "Bearer " + jeton } : {}), ...entetes }, body: corps, signal: AbortSignal.timeout(20000) }); }
    catch { throw err("hors_ligne"); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(j.erreur || "http_" + r.status);
    return j;
  }
  // Vue = données du serveur + écritures pas encore envoyées.
  function vue(col) {
    const o = { ...(base.cols[col] || {}) };
    file.forEach(x => { if (x.col !== col) return;
      if (x.op === "delete") delete o[x.id]; else if (x.op === "set") o[x.id] = x.data; else if (o[x.id]) o[x.id] = { ...o[x.id], ...x.data }; });
    return o;
  }
  function emettre(cols) { abonnes.forEach(a => { if (!cols || cols.has(a.col)) a.f(); }); }
  function ecrire(op) {
    file.push(op);
    if (!garder("sl_file", file)) { file.pop(); throw err("stockage_plein"); }
    emettre(new Set([op.col])); dire({}); sync();
  }
  async function sync() {
    if (!jeton) return;
    if (enCours) { encore = true; return; }
    enCours = true;
    const lot = file.slice(0, 100);
    try {
      const r = await appel("/api/sync", JSON.stringify({ depuis: base.rev, ops: lot }), { "content-type": "application/json" });
      file = file.slice(lot.length);
      const touchees = new Set(lot.map(x => x.col)), premier = !pret;
      if (r.complet) { Object.keys(base.cols).forEach(c => touchees.add(c)); base = { rev: 0, cols: {} }; }
      r.docs.forEach(([c, id, d]) => { touchees.add(c); const o = base.cols[c] ||= {}; if (d === null) delete o[id]; else o[id] = d; });
      const change = r.docs.length || lot.length || r.complet;
      base.rev = r.rev; pret = true;
      if (change) { garder("sl_base", base); garder("sl_file", file); }
      if (premier) emettre(); else if (touchees.size) emettre(touchees);
      dire({ enLigne: true });
      if (file.length) encore = true;
    } catch (e) {
      if (e.code === "non_connecte") { jeton = null; localStorage.removeItem("sl_jeton"); location.reload(); return; }
      encore = false; dire({ enLigne: e.code === "hors_ligne" ? false : etat.enLigne, probleme: e.code });
    } finally { enCours = false; }
    if (encore) { encore = false; sync(); }
  }
  function demarrer() {
    sync(); clearInterval(minuteur);
    minuteur = setInterval(() => { if (!document.hidden) sync(); }, 5000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
    addEventListener("online", sync);
  }
  const abonner = (col, f) => { const a = { col, f }; abonnes.add(a); queueMicrotask(f); return () => abonnes.delete(a); };
  const meta = () => ({ fromCache: !pret });
  const db = {
    collection: col => ({
      add: async data => { const id = alea(); ecrire({ op: "set", col, id, data }); return { id }; },
      onSnapshot: f => abonner(col, () => f({ docs: Object.entries(vue(col)).map(([id, d]) => ({ id, data: () => d })), metadata: meta() }))
    }),
    doc: chemin => { const [col, id] = chemin.split("/"); return {
      set: async data => ecrire({ op: "set", col, id, data }),
      update: async data => ecrire({ op: "update", col, id, data }),
      delete: async () => ecrire({ op: "delete", col, id }),
      onSnapshot: f => abonner(col, () => { const d = vue(col)[id]; f({ exists: !!d, data: () => d, metadata: meta() }); })
    }; }
  };
  // Images : réduites sur le téléphone avant l'envoi (transparence gardée).
  async function envoyerImage(fichier) {
    const u = URL.createObjectURL(fichier);
    try {
      const im = new Image(); im.src = u;
      try { await im.decode(); } catch { throw err("image_illisible"); }
      let k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), b = null;
      for (let i = 0; i < 6; i++, k *= .8) {
        const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        b = await new Promise(r => c.toBlob(r, "image/webp", .88));
        if (b && b.size < 1_800_000) break;
      }
      if (!b) throw err("image_illisible");
      return await appel("/api/image", b, { "content-type": b.type });
    } finally { URL.revokeObjectURL(u); }
  }
  return {
    db, appareil, demarrer, sync, envoyerImage,
    connecte: () => !!jeton,
    surEtat: f => { surEtat.add(f); f(etat); },
    urlImage: id => /^fixe_\w+$/.test(id) ? "images/" + id + ".webp" : "/img/" + id,
    tout: () => Object.fromEntries(["activites", "profils", "duels", "vetos", "provocations", "boss", "questions", "visuels"].map(c => [c, vue(c)])),
    partieCreee: async () => { let r; try { r = await fetch("/api/etat", { cache: "no-store", signal: AbortSignal.timeout(15000) }); } catch { throw err("hors_ligne"); } if (!r.ok) throw err("serveur_absent"); try { return (await r.json()).creee; } catch { throw err("serveur_absent"); } },
    entrer: async o => { const r = await appel("/api/entrer", JSON.stringify(o), { "content-type": "application/json" }); jeton = r.jeton; garder("sl_jeton", jeton); },
    quitter: () => { ["sl_jeton", "sl_base", "sl_file", "sl_ecran"].forEach(k => localStorage.removeItem(k)); location.reload(); }
  };
})();
