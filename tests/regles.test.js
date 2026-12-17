// Tests des règles : extrait le bloc <script id="regles"> de jeu/index.html et le vérifie.
// Lancer : node tests/regles.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "jeu", "index.html"), "utf8");
const code = html.match(/<script id="regles">([\s\S]*?)<\/script>/)[1];
const R = new Function(code + "; return REGLES;")();
let ok = 0; const t = (nom, f) => { f(); ok++; console.log("ok -", nom); };
const A = (joueur, skill, quantite, extra = {}) => ({ joueur, skill, quantite, date: "2026-12-17T10:00:00Z", etat: "active", ...extra });

t("XP cumulée des paliers", () => {
  for (const [n, xp] of [[5,200],[10,900],[50,24500],[100,99000],[200,398000]]) {
    assert.strictEqual(R.xpPourNiveau(n), xp);
    assert.strictEqual(R.niveau(xp), n); assert.strictEqual(R.niveau(xp - 1), n - 1);
  }
  assert.strictEqual(R.niveau(0), 1); assert.strictEqual(R.niveau(19), 1); assert.strictEqual(R.niveau(20), 2);
});
t("niveau exact sur toute la courbe", () => {
  for (let n = 1; n <= 200; n++) { assert.strictEqual(R.niveau(R.xpPourNiveau(n)), n); if (n > 1) assert.strictEqual(R.niveau(R.xpPourNiveau(n) - 1), n - 1); }
});
t("plusieurs niveaux d'un coup", () => {
  const b0 = R.bilan([A("Pell","cinephile",1)], "Pell"); // 600 XP
  assert.strictEqual(b0.skills.cinephile.niveau, 8);   // 560 ≤ 600 < 720
  const b1 = R.bilan([A("Pell","cinephile",1), A("Pell","cinephile",5)], "Pell"); // 3600
  assert.strictEqual(b1.skills.cinephile.niveau, 19);
});
t("plafond au niveau 200", () => {
  assert.strictEqual(R.niveau(398000), 200); assert.strictEqual(R.niveau(10e6), 200);
  const p = R.progression(10e6); assert.ok(p.max); assert.strictEqual(p.pct, 1); assert.strictEqual(p.haut, null);
  assert.strictEqual(R.palier(200), 20); assert.strictEqual(R.palier(199), 19); assert.strictEqual(R.palier(9), 0);
});
t("barèmes des 7 skills", () => {
  assert.strictEqual(R.SKILLS.length, 8);
  assert.strictEqual(R.xpActivite(A("Pell","artiste",30)), 1500);
  assert.strictEqual(R.xpActivite(A("Pell","lecteur",10)), 200);
  assert.strictEqual(R.xpActivite(A("Pell","cuisinier",45)), 450);
  assert.strictEqual(R.xpActivite(A("Pell","curieux",30)), 300);
  assert.strictEqual(R.xpActivite(A("Pell","cinephile",1)), 600);
  assert.strictEqual(R.xpActivite(A("Pell","polyglotte",15)), 150);
  assert.strictEqual(R.xpActivite(A("Pell","sportif",30)), 300);
  assert.strictEqual(R.xpActivite(A("Pell","marcheur",8000)), 800);
  assert.strictEqual(R.xpActivite(A("Pell","marcheur",8555)), 855);
  assert.strictEqual(R.xpActivite(A("Pell","inconnu",8)), 0);
});
t("bonus livre terminé", () => {
  assert.strictEqual(R.xpActivite(A("Pell","lecteur",30,{livreTermine:true,pagesLivre:250})), 600 + 500);
  assert.strictEqual(R.xpActivite(A("Pell","lecteur",30,{livreTermine:false,pagesLivre:250})), 600);
  assert.strictEqual(R.xpActivite(A("Pell","cuisinier",30,{livreTermine:true,pagesLivre:250})), 300);
});
t("suppression puis modification : l'XP se corrige", () => {
  let acts = [A("Sayce","sportif",30), A("Sayce","sportif",60), A("Pell","sportif",30)];
  assert.strictEqual(R.bilan(acts, "Sayce").total, 900);
  acts = acts.filter((_, i) => i !== 1);                  // suppression
  assert.strictEqual(R.bilan(acts, "Sayce").total, 300);
  acts = acts.map((a, i) => i === 0 ? { ...a, quantite: 45 } : a); // modification
  assert.strictEqual(R.bilan(acts, "Sayce").total, 450);
  acts = acts.map((a, i) => i === 0 ? { ...a, skill: "cuisinier" } : a); // changement de skill
  const b = R.bilan(acts, "Sayce"); assert.strictEqual(b.skills.sportif.xp, 0); assert.strictEqual(b.skills.cuisinier.xp, 450);
  assert.strictEqual(R.bilan(acts, "Pell").total, 300);   // l'autre joueur n'est pas touché
});
t("niveau du personnage = XP totale sur la même courbe", () => {
  const b = R.bilan([A("Pell","lecteur",10), A("Pell","sportif",70)], "Pell"); // 200 + 700 = 900
  assert.strictEqual(b.total, 900); assert.strictEqual(b.perso.niveau, 10); assert.strictEqual(b.dominant, "sportif");
});
t("base vide", () => {
  const b = R.bilan([], "Pell"); assert.strictEqual(b.total, 0); assert.strictEqual(b.perso.niveau, 1); assert.strictEqual(b.dominant, null);
  assert.strictEqual(R.bilan(undefined, "Sayce").total, 0);
});
t("validation des saisies", () => {
  assert.strictEqual(R.valider(A("Pell","sportif",30)), null);
  assert.ok(R.valider(A("Bob","sportif",30)));
  assert.ok(R.valider(A("Pell","sportif",0)));
  assert.ok(R.valider(A("Pell","sportif",-5)));
  assert.ok(R.valider(A("Pell","sportif",2.5)));
  assert.ok(R.valider(A("Pell","sportif",601)));
  assert.ok(R.valider(A("Pell","cinephile",6)));
  assert.ok(R.valider(A("Pell","lecteur",10,{livreTermine:true})));
  assert.strictEqual(R.valider(A("Pell","lecteur",10,{livreTermine:true,pagesLivre:320})), null);
  assert.ok(R.valider(A("Pell","sportif",30,{date:"pas une date"})));
});
t("semaine du lundi 00 h au dimanche 23 h 59, heure de Paris", () => {
  // hiver (UTC+1) : lundi 14/12/2026 00:00 Paris = 13/12 23:00 UTC
  assert.strictEqual(R.debutSemaine("2026-12-17T10:00:00Z").toISOString(), "2026-12-13T23:00:00.000Z");
  assert.strictEqual(R.debutSemaine("2026-12-13T22:59:00Z").toISOString(), "2026-12-06T23:00:00.000Z"); // dimanche 23:59 Paris
  assert.strictEqual(R.debutSemaine("2026-12-13T23:00:00Z").toISOString(), "2026-12-13T23:00:00.000Z"); // lundi 00:00 Paris
  // été (UTC+2)
  assert.strictEqual(R.debutSemaine("2026-07-08T12:00:00Z").toISOString(), "2026-07-05T22:00:00.000Z");
  // semaine du passage à l'heure d'été (29/03/2026) : lundi 23/03 est en UTC+1
  assert.strictEqual(R.debutSemaine("2026-03-29T12:00:00Z").toISOString(), "2026-03-22T23:00:00.000Z");
  assert.strictEqual(R.debutSemaine("2026-03-30T08:00:00Z").toISOString(), "2026-03-29T22:00:00.000Z");
  const debut = R.debutSemaine("2026-12-17T10:00:00Z");
  const b = R.bilan([A("Pell","sportif",30,{date:"2026-12-13T22:30:00Z"}), A("Pell","sportif",10,{date:"2026-12-14T08:00:00Z"})], "Pell", debut);
  assert.strictEqual(b.semaine, 100); assert.strictEqual(b.total, 400);
  assert.strictEqual(R.jourParis("2026-12-13T23:30:00Z"), "2026-12-14");
});
t("ornements, polices et plaques débloqués par niveau", () => {
  assert.deepStrictEqual(R.debloques("ornements", 1), [0]);
  assert.deepStrictEqual(R.debloques("ornements", 10), [0,1,2,3]);
  assert.strictEqual(R.debloques("ornements", 200).length, 10);
  assert.strictEqual(R.choix("ornements", undefined, 12), 3);   // sans choix : le meilleur débloqué
  assert.strictEqual(R.choix("ornements", 1, 12), 1);           // choix gardé
  assert.strictEqual(R.choix("ornements", 9, 12), 3);           // choix pas encore débloqué : repli
  assert.strictEqual(R.choix("polices", 0, 1), 0);
  assert.deepStrictEqual(R.nouveautes(2, 6).map(x => x.type + x.index), ["ornements1","ornements2","polices1","plaques1"]);
  assert.deepStrictEqual(R.nouveautes(6, 6), []);
  for (const k of Object.keys(R.DEBLOCAGES)) { const a = R.DEBLOCAGES[k]; assert.strictEqual(a[0], 1); for (let i = 1; i < a.length; i++) assert.ok(a[i] > a[i-1]); }
});
t("le thème a autant d'options que les déblocages", () => {
  const T = new Function(html.match(/<script id="theme">([\s\S]*?)<\/script>/)[1] + "; return THEME;")();
  assert.strictEqual(T.ornements.length, R.DEBLOCAGES.ornements.length);
  assert.strictEqual(T.polices.length, R.DEBLOCAGES.polices.length);
  assert.strictEqual(T.plaques.length, R.DEBLOCAGES.plaques.length);
  for (const s of R.SKILLS) { assert.ok(T.skills[s.id]); assert.ok(T.icones[s.id]); }
  for (const o of R.EQUIPEMENTS) assert.ok(T.objets[o.id], o.id);
  for (const c of R.CASES) { assert.ok(T.cases[c]); assert.ok(T.icoCases[R.TYPE_CASE[c]]); }
});
t("équipement : départ, déblocage tous les 10 niveaux, porter et retirer", () => {
  const lv = R.EQUIPEMENTS.filter(o => o.niveau > 1).map(o => o.niveau);
  assert.deepStrictEqual(lv, Array.from({length:20}, (_, i) => (i+1)*10));   // une pièce tous les 10 niveaux
  const e1 = R.equipement(undefined, 1);
  assert.deepStrictEqual([e1.haut, e1.pantalon, e1.chaussures, e1.chapeau, e1.mainD], ["tunique","braies","souliers",null,null]);
  const e60 = R.equipement(undefined, 60);
  assert.strictEqual(e60.haut, "pourpoint"); assert.strictEqual(e60.bague1, "anneau_cuivre"); assert.strictEqual(e60.bague2, null);
  const e200 = R.equipement({}, 200);
  assert.strictEqual(e200.bague1, "chevaliere"); assert.strictEqual(e200.bague2, "anneau_cuivre");
  assert.strictEqual(e200.boucle1, "pendant_rubis"); assert.strictEqual(e200.boucle2, "clou_argent");
  assert.strictEqual(R.equipement({chapeau:null}, 50).chapeau, null);            // retirée volontairement
  assert.strictEqual(R.equipement({haut:"tunique"}, 200).haut, "tunique");      // choix gardé
  assert.strictEqual(R.equipement({haut:"cotte"}, 50).haut, null);              // pas débloquée
  assert.strictEqual(R.equipement({haut:"epee_courte"}, 50).haut, null);        // mauvaise case
  const dbl = R.equipement({bague1:"chevaliere", bague2:"chevaliere"}, 200);
  assert.strictEqual(dbl.bague1, "chevaliere"); assert.strictEqual(dbl.bague2, null); // pas deux fois la même
  assert.strictEqual(R.equipement({haut:"tunique"}, 200).chapeau, "couronne_or"); // cases non choisies : meilleure pièce
});
console.log("\n" + ok + " tests OK");
