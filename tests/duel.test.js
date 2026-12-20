// Tests des règles du duel éclair (bloc <script id="regles"> de jeu/index.html).
// Lancer : node tests/duel.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "jeu", "index.html"), "utf8");
const R = new Function(html.match(/<script id="regles">([\s\S]*?)<\/script>/)[1] + "; return REGLES;")();
const T = new Function(html.match(/<script id="theme">([\s\S]*?)<\/script>/)[1] + "; return THEME;")();
let ok = 0; const t = (nom, f) => { f(); ok++; console.log("ok -", nom); };
const A = (joueur, skill, quantite, date = "2026-12-17T10:00:00Z", extra = {}) => ({ joueur, skill, quantite, date, etat: "active", ...extra });
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const Q = (id, skill, extra = {}) => ({ id, type: "qcm", question: "Q " + id, choix: ["a","b","c","d"], bonne: 1, skill, difficulte: 1, origine: null, source: {url: "https://exemple.fr/x"}, ...extra });

t("skill tiré parmi ceux que les deux pratiquent", () => {
  const acts = [A("Pell","lecteur",10), A("Sayce","lecteur",10), A("Pell","sportif",30), A("Sayce","cuisinier",30), A("Sayce","sportif",20, undefined, {etat:"supprimee"})];
  assert.deepStrictEqual(R.skillsDuel(acts), ["lecteur"]);
  assert.deepStrictEqual(R.skillsDuel([A("Pell","sportif",30)]), ["sportif"]);          // personne en commun : ceux d'au moins un joueur
  assert.strictEqual(R.skillsDuel([]).length, R.SKILLS.length);                          // base vide : tous
  for (let i = 0; i < 200; i++) assert.ok(["lecteur","cuisinier"].includes(R.tirer(["lecteur","cuisinier"], rnd)));
  assert.strictEqual(R.tirer([], rnd), null);
});
t("jokers : 1 par tranche de 25 % d'avance, plafond 5, rien pour le moins fort", () => {
  assert.strictEqual(R.jokers(10, 10), 0);
  assert.strictEqual(R.jokers(12, 10), 0);   // 20 %
  assert.strictEqual(R.jokers(13, 10), 1);   // 30 %
  assert.strictEqual(R.jokers(15, 10), 2);   // 50 % pile
  assert.strictEqual(R.jokers(20, 10), 4);   // 100 %
  assert.strictEqual(R.jokers(40, 10), 5);   // plafond
  assert.strictEqual(R.jokers(10, 40), 0);
  assert.strictEqual(R.jokers(5, 1), 5);
});
t("5 questions : 3 sur ses activités + 2 générales, jamais celles de l'autre", () => {
  const recent = "2026-12-17T10:00:00Z";
  const banque = [
    ...[1,2,3,4].map(i => Q("p" + i, "lecteur", {origine: {joueur: "Pell", note: "Livre", date: recent}})),
    ...[1,2,3,4].map(i => Q("s" + i, "lecteur", {origine: {joueur: "Sayce", note: "Autre", date: recent}})),
    ...[1,2,3,4,5,6].map(i => Q("g" + i, "lecteur")),
    Q("c1", "cuisinier"), Q("x1", "lecteur", {retiree: true}), {id: "e1", type: "estimation", question: "?", reponse: 3, skill: "lecteur"}
  ];
  const o = {joueur: "Pell", skill: "lecteur", niveau: 3, perso: true, rnd};
  const qs = R.choisirQuestions(banque, o);
  assert.strictEqual(qs.length, 5);
  assert.strictEqual(qs.filter(q => q.id[0] === "p").length, 3);
  assert.strictEqual(qs.filter(q => q.id[0] === "g").length, 2);
  assert.ok(!qs.some(q => ["s","c","x","e"].includes(q.id[0])));
  const gen = R.choisirQuestions(banque, {...o, perso: false});                              // rien noté cette semaine
  assert.deepStrictEqual(gen.map(q => q.id[0]).sort().join(""), "ggggg");
  const peu = R.choisirQuestions(banque.filter(q => q.id[0] !== "g" || q.id === "g1"), {...o, perso: false});
  assert.strictEqual(peu.length, 5); assert.ok(!peu.some(q => q.id[0] === "s"));          // complète avec les siennes
  const vieux = R.choisirQuestions(banque, {...o, recentDepuis: new Date("2026-12-18")});   // activités trop anciennes
  assert.strictEqual(vieux.filter(q => q.id[0] === "p").length, 0);
});
t("questions déjà vues et difficulté visée passent après", () => {
  const banque = [Q("a", "cinephile", {difficulte: 3}), Q("b", "cinephile", {difficulte: 1}), Q("c", "cinephile", {difficulte: 1})];
  const qs = R.choisirQuestions(banque, {joueur: "Pell", skill: "cinephile", niveau: 2, perso: false, vues: {b: 1}, n: 1, rnd});
  assert.strictEqual(qs[0].id, "c");
  assert.strictEqual(R.difficulteCible(1), 1); assert.strictEqual(R.difficulteCible(30), 2); assert.strictEqual(R.difficulteCible(120), 3);
});
t("question remplacée : exclusion des questions déjà prises", () => {
  const banque = [Q("a", "curieux"), Q("b", "curieux"), Q("c", "curieux")];
  const r = R.choisirQuestions(banque, {joueur: "Sayce", skill: "curieux", niveau: 1, perso: false, exclure: {a: 1, b: 1}, n: 1, rnd});
  assert.deepStrictEqual(r.map(q => q.id), ["c"]);
  assert.deepStrictEqual(R.choisirQuestions(banque, {joueur: "Sayce", skill: "curieux", niveau: 1, exclure: {a: 1, b: 1, c: 1}, n: 1}), []);
});
t("joker 50/50 : retire deux mauvaises réponses, jamais la bonne", () => {
  for (let b = 0; b < 4; b++) for (let i = 0; i < 50; i++) { const c = R.cinquante(b, rnd); assert.strictEqual(c.length, 2); assert.ok(!c.includes(b)); assert.notStrictEqual(c[0], c[1]); }
});
t("score du quiz, égalité et départage à l'estimation", () => {
  assert.strictEqual(R.scoreQuiz(4, 5), 4);
  assert.strictEqual(R.scoreQuiz(3, 4), 3.8);   // une question annulée : ramené sur 5
  assert.strictEqual(R.scoreQuiz(0, 0), 0);
  assert.strictEqual(R.vainqueur(4, 3), 0); assert.strictEqual(R.vainqueur(2, 3), 1); assert.strictEqual(R.vainqueur(3, 3), -1);
  assert.strictEqual(R.departage(1950, 1960, 1954), 0);
  assert.strictEqual(R.departage(1990, 1956, 1954), 1);
  assert.strictEqual(R.departage(1952, 1956, 1954), -1);   // aussi proches : pile ou face
  const b = [{id: "e1", type: "estimation", reponse: 5, skill: "lecteur"}, {id: "e2", type: "estimation", reponse: 9, skill: "cinephile"}, {id: "e3", type: "estimation", reponse: 1, skill: "cinephile", retiree: true}];
  assert.deepStrictEqual(R.estimations(b, "cinephile").map(q => q.id), ["e2"]);
  assert.deepStrictEqual(R.estimations(b, "curieux").map(q => q.id), ["e1","e2"]);   // aucune du skill : n'importe laquelle
});
t("défi physique : premier essai = record, meilleur des 30 jours, plafond 1,2", () => {
  const d = (date, p, cle, resultat) => ({type: "physique", date, joueurs: {[p]: {cle, resultat}}});
  const duels = [d("2026-11-01T20:00:00Z", "Pell", "pompes", 60), d("2026-12-10T20:00:00Z", "Pell", "pompes", 30), d("2026-12-15T20:00:00Z", "Pell", "pompes", 35),
                 d("2026-12-15T20:00:00Z", "Pell", "pompes~variante", 50), d("2026-12-15T20:00:00Z", "Sayce", "pompes", 80)];
  const ess = R.essais(duels);
  assert.strictEqual(R.recordAvant(ess, "Pell", "pompes", "2026-12-20T20:00:00Z"), 35);     // le 60 a plus de 30 jours
  assert.strictEqual(R.recordAvant(ess, "Pell", "pompes~variante", "2026-12-20T20:00:00Z"), 50);
  assert.strictEqual(R.recordAvant(ess, "Pell", "squats", "2026-12-20T20:00:00Z"), null);
  assert.strictEqual(R.recordAvant(ess, "Pell", "pompes", "2026-12-15T20:00:00Z"), 30);     // l'essai lui-même ne compte pas
  assert.strictEqual(R.scorePhysique(20, null, 0), 1);            // premier essai
  assert.strictEqual(R.scorePhysique(0, null, 0), 0);
  assert.strictEqual(R.scorePhysique(28, 35, 0), 0.8);
  assert.strictEqual(R.scorePhysique(70, 35, 0), 1.2);            // plafonné
  assert.strictEqual(R.scorePhysique(70, 35, 5), 1.3);            // bonus d'avance ajouté après le plafond
  assert.strictEqual(R.cleRecord("gainage", true), "gainage~variante");
  for (const s of ["sportif","marcheur","artiste"]) { assert.ok(R.defisDe(s).length >= 1); assert.strictEqual(R.skill(s).type, "physique"); }
  for (const df of R.DEFIS) { const x = T.duel.defis[df.id]; assert.ok(x && x.nom && x.texte && x.unite && x.variante, df.id); assert.ok((df.duree || df.max) <= 120); }
});
t("bonus physique : le favori reste sous ~75 % de victoires", () => {
  // Simulation : chaque essai vaut record × (1 + bruit), écart-type 12 %, score plafonné à 1,2, 5 jokers d'avance.
  let s2 = 7; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(r2() || 1e-9)) * Math.cos(2 * Math.PI * r2());
  let g = 0; const N = 20000;
  for (let i = 0; i < N; i++) { const a = R.scorePhysique(100 * (1 + 0.12 * gauss()), 100, 5), b = R.scorePhysique(100 * (1 + 0.12 * gauss()), 100, 0); if (a > b) g++; }
  const p = g / N; console.log("   favori avec 5 jokers : " + Math.round(p * 100) + " %");
  assert.ok(p > 0.6 && p <= 0.76);
});
t("trois défaites de suite : un veto", () => {
  const D = (date, gagnant, perdant) => ({date, gagnant, perdant});
  const l = [D("2026-12-01", "Pell", "Sayce"), D("2026-12-02", "Pell", "Sayce")];
  assert.strictEqual(R.vetos(l, [], "Sayce").dispo, 0);
  const l3 = l.concat([D("2026-12-03", "Pell", "Sayce")]);
  assert.deepStrictEqual(R.vetos(l3, [], "Sayce"), {serie: 0, gagnes: 1, dispo: 1});
  assert.strictEqual(R.vetos(l3, [{joueur: "Sayce"}], "Sayce").dispo, 0);                 // veto utilisé
  const coupe = [D("2026-12-01", "Pell", "Sayce"), D("2026-12-02", "Sayce", "Pell"), D("2026-12-03", "Pell", "Sayce"), D("2026-12-04", "Pell", "Sayce")];
  assert.strictEqual(R.vetos(coupe, [], "Sayce").dispo, 0);                                // série coupée par une victoire
  assert.strictEqual(R.vetos(l3.slice().reverse(), [], "Sayce").dispo, 1);                  // ordre de lecture indifférent
  assert.strictEqual(R.vetos(l3, [], "Pell").dispo, 0);
});
t("question générée gardée seulement si complète et sourcée", () => {
  const q = {type: "qcm", question: "Qui ?", choix: ["A","B","C","D"], bonne: 2, skill: "lecteur", difficulte: 1, source: {url: "https://fr.wikipedia.org/wiki/X"}};
  assert.ok(R.questionValide(q));
  assert.ok(!R.questionValide({...q, source: {url: ""}}));
  assert.ok(!R.questionValide({...q, source: {url: "http://x.fr"}}));
  assert.ok(!R.questionValide({...q, source: {url: "javascript:alert(1)"}}));
  assert.ok(!R.questionValide({...q, choix: ["A","B","C"]}));
  assert.ok(!R.questionValide({...q, choix: ["A","a","C","D"]}));
  assert.ok(!R.questionValide({...q, bonne: 4}));
  assert.ok(!R.questionValide({...q, skill: "sportif"}));
  assert.ok(!R.questionValide({...q, difficulte: 0}));
  assert.ok(R.questionValide({type: "estimation", question: "Combien ?", reponse: 1954, skill: "cinephile", difficulte: 2, source: {url: "https://a.fr/b"}}));
  assert.ok(!R.questionValide({type: "estimation", question: "Combien ?", reponse: "beaucoup", skill: "cinephile", difficulte: 2, source: {url: "https://a.fr/b"}}));
});
console.log("\n" + ok + " tests OK");
