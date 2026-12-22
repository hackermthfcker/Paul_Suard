const test = require("node:test"), A = require("node:assert"), R = require("../public/regles.js");
const act = (joueur, skill, quantite, date, x = {}) => ({ joueur, skill, quantite, date, etat: "active", ...x });
test("XP et niveaux", () => {
  A.equal(R.xpPourNiveau(200), 398000); A.equal(R.niveau(0), 1); A.equal(R.niveau(19), 1); A.equal(R.niveau(20), 2); A.equal(R.niveau(398000), 200); A.equal(R.niveau(9e9), 200);
  A.equal(R.xpActivite(act("Pell", "lecteur", 30)), 600); A.equal(R.xpActivite(act("Pell", "marcheur", 1500)), 150);
  A.equal(R.xpActivite(act("Pell", "lecteur", 10, "", { livreTermine: true, pagesLivre: 300 })), 800);
});
test("semaine : lundi 0 h à Paris, changement d'heure compris", () => {
  A.equal(R.debutSemaine("2026-12-22T18:00:00Z").toISOString(), "2026-12-20T23:00:00.000Z");
  A.equal(R.cleSemaine("2027-03-28T20:00:00Z"), "2027-03-22"); A.equal(R.cleSemaine("2027-03-28T22:30:00Z"), "2027-03-29");
});
const p = { par: "Pell", contre: "Sayce", skill: "lecteur", etat: "acceptee", cree_le: "2026-12-22T09:00:00Z", debut: "2026-12-22T10:00:00Z", fin: "2026-12-24T10:00:00Z" };
test("provocation : fenêtre de 48 h, trophée, XP fixe pour chacun", () => {
  const l = [act("Pell", "lecteur", 50, "2026-12-22T12:00:00Z"), act("Pell", "lecteur", 500, "2026-12-22T09:59:00Z"), act("Sayce", "lecteur", 60, "2026-12-24T09:00:00Z"), act("Sayce", "lecteur", 90, "2026-12-24T10:01:00Z"), act("Pell", "sportif", 99, "2026-12-23T10:00:00Z")];
  A.deepEqual(R.scoresProvocation(p, l), { scores: { Pell: 50, Sayce: 60 }, gagnant: "Sayce" });
  A.equal(R.etatProvocation(p, "2026-12-24T09:59:59Z"), "encours"); A.equal(R.etatProvocation(p, "2026-12-24T10:00:00Z"), "finie");
  A.equal(R.bonusProvocations([p], l, "2026-12-23T00:00:00Z").length, 0);
  const b = R.bonusProvocations([p], l, "2026-12-25T00:00:00Z"); A.equal(b.length, 2);
  A.equal(R.bilan(l.concat(b), "Sayce").total - R.bilan(l, "Sayce").total, 300);
  A.equal(R.bonusProvocations([p], [l[0]], "2026-12-25T00:00:00Z").length, 1);
  A.equal(R.trophees([p], l, "Sayce", "2026-12-25T00:00:00Z"), 1); A.equal(R.trophees([p], l, "Pell", "2026-12-25T00:00:00Z"), 0);
  A.equal(R.scoresProvocation(p, []).gagnant, null);
});
test("provocation : une seule ouverte, un skill par semaine", () => {
  A.ok(R.refusProvocation([p], "sportif", "2026-12-23T00:00:00Z")); A.equal(R.refusProvocation([p], "sportif", "2026-12-25T00:00:00Z"), null);
  A.ok(R.refusProvocation([p], "lecteur", "2026-12-25T00:00:00Z")); A.equal(R.refusProvocation([p], "lecteur", "2026-12-28T10:00:00Z"), null);
  const q = { ...p, etat: "proposee" }; A.equal(R.etatProvocation(q, "2026-12-24T09:30:00Z"), "expiree"); A.equal(R.refusProvocation([{ ...p, etat: "refusee" }], "lecteur", "2026-12-23T00:00:00Z"), null);
});
test("boss : PV, dégâts, pause", () => {
  const now = "2026-12-22T18:00:00Z", s1 = act("Pell", "sportif", 600, "2026-12-15T10:00:00Z"), s2 = act("Sayce", "sportif", 400, "2026-12-09T10:00:00Z");
  A.equal(R.boss([], {}, now).pv, 5000); A.equal(R.boss([s1, s2], {}, now).pv, 5000); A.equal(R.boss([s1], {}, now).pv, 6000);
  A.equal(R.boss([s1, s2], { "2026-12-07": { pause: true } }, now).pv, 6000);
  A.equal(R.boss([act("Pell", "sportif", 1, "2026-12-15T10:00:00Z")], {}, now).pv, 3000);
  const b = R.boss([s1, act("Sayce", "sportif", 600, "2026-12-21T10:00:00Z")], {}, now); A.ok(b.vaincu); A.equal(b.reste, 0); A.equal(b.degats.Sayce, 6000);
  A.equal(R.historiqueBoss([s1, s2], {}, now).length, 2);
});
test("jokers et vetos", () => { A.equal(R.jokers(10, 10), 0); A.equal(R.jokers(15, 10), 2); A.equal(R.jokers(200, 1), 5);
  const d = [1, 2, 3].map(i => ({ gagnant: "Pell", perdant: "Sayce", date: "2026-12-0" + i })); A.equal(R.vetos(d, [], "Sayce").dispo, 1); });
