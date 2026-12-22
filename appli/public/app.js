// AFFICHAGE
{
const VERSION = "appli-1";
const R = REGLES, T = THEME;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf = n => Math.round(n).toLocaleString("fr-FR");
const avecBonus = () => rows.concat(R.bonusProvocations(provocs, rows, new Date()));   // activités + XP des provocations terminées
const col = p => T.joueurs[p]?.couleur || "#888";
const ico = id => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (T.icones[id]||"") + '</svg>';

$("titre").textContent = T.titre;

// ---------- état ----------
let db = null, myId = null, linked = null, player = null, loaded = false;
let rows = [];                // activités lues dans la base
let profils = {};             // choix de fiche par joueur : ornement, police, plaque
let visuels = {};             // images importées : perso_<Joueur>, icone_<objet>, calque_<objet> → {asset}
let provocs = [], semaines = {};   // provocations de 48 h ; réglages du boss par semaine (récompense, pause)
let tab = "noter", filtre = "tous", editing = null;
let draft = {skill:null, q:"", note:"", livre:false, pagesLivre:"", jour:"auj", date:""};

// ---------- état gardé d'une ouverture à l'autre ----------
// iOS ferme les applis en arrière-plan : l'écran, le brouillon et le duel en cours sont gardés sur le téléphone.
const snap = () => { try { localStorage.setItem("sl_ecran", JSON.stringify({tab, draft, player, duel, quand: Date.now()})); } catch {} };

// ---------- joueur ----------
function setPlayer(p){
  player = p;
  document.querySelectorAll(".who button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p));
  document.body.classList.toggle("sayce", p === "Sayce");
  renderForm($("fNew"), draft, false);
  if (tab !== "noter") render();
  snap();
}
document.querySelectorAll(".who button").forEach(b => b.addEventListener("click", () => setPlayer(b.dataset.p)));

// ---------- onglets ----------
function setTab(t){
  tab = t;
  document.querySelectorAll("nav button").forEach(b => { if (b.dataset.tab === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  ["noter","fiches","duel","defis","histo"].forEach(x => $("v-"+x).hidden = x !== t);
  scrollTo(0, 0); render(); if (t === "duel" && duel && duel.etape !== "accueil") renderDuel(); snap();
}
document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
document.querySelectorAll(".filters button").forEach(b => b.addEventListener("click", () => {
  filtre = b.dataset.f;
  document.querySelectorAll(".filters button").forEach(x => x.setAttribute("aria-pressed", x === b));
  renderHisto();
}));

const status = (el, text, kind) => { el.hidden = false; el.textContent = text; el.className = "status" + (kind ? " " + kind : ""); };
let toastT;
function toast(msg){ const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }

// ---------- formulaire (nouvelle activité et modification) ----------
function dateDe(d){
  if (d.jour === "auj") return new Date().toISOString();
  if (d.jour === "hier") return new Date(Date.now() - 864e5).toISOString();
  if (d.jour === "date" && d.date) { const [y,m,j] = d.date.split("-").map(Number); return new Date(y, m-1, j, 12).toISOString(); }
  if (d.jour === "garder") return d.dateOrig;
  return "";
}
function activiteDe(d){
  return {joueur: d.joueur || player, skill: d.skill, quantite: Number(d.q), note: d.note.trim().slice(0,100),
          livreTermine: d.skill === "lecteur" && !!d.livre, pagesLivre: d.skill === "lecteur" && d.livre ? Number(d.pagesLivre) : null,
          date: dateDe(d)};
}
function renderForm(form, d, isEdit){
  const p = isEdit ? d.joueur : player, s = d.skill ? R.skill(d.skill) : null, th = s ? T.skills[s.id] : null;
  const pre = isEdit ? "e" : "n";
  const a = activiteDe(d), err = s && d.q !== "" ? R.valider({...a, joueur: p}) : null;
  const xp = s && !err ? R.xpActivite(a) : 0;
  const jours = isEdit ? [["garder","Date d'origine"],["auj","Aujourd'hui"],["hier","Hier"],["date","Autre date"]] : [["auj","Aujourd'hui"],["hier","Hier"],["date","Autre date"]];
  form.innerHTML =
    (isEdit ? '<p class="mute">Activité de <b>'+esc(p)+'</b></p>' : '<p class="mute">'+(p ? 'Pour <b>'+esc(p)+'</b>. Choisis le skill.' : 'Choisis d’abord le joueur, en haut à droite.')+'</p>') +
    '<div class="grid" role="group" aria-label="Skill">' + R.SKILLS.map(k =>
      '<button type="button" class="sk" data-sk="'+k.id+'" aria-pressed="'+(d.skill===k.id)+'">'+ico(k.id)+esc(T.skills[k.id].nom)+'<small>'+(k.par>1? nf(k.xp)+' XP / '+nf(k.par)+' '+k.unite : nf(k.xp)+' XP / '+k.unite.replace(/s$/,""))+'</small></button>').join("") + '</div>' +
    (s ? '<div class="field"><label class="l" for="'+pre+'q">'+esc(th.verbe)+'</label>' +
      '<div class="chips">' + th.chips.map(c => '<button type="button" data-chip="'+c+'" aria-pressed="'+(String(c)===String(d.q))+'">'+nf(c)+'</button>').join("") + '</div>' +
      '<input id="'+pre+'q" type="number" inputmode="numeric" min="1" step="1" value="'+esc(d.q)+'" placeholder="Autre quantité"></div>' +
      (s.id==="lecteur" ? '<label class="check"><input type="checkbox" id="'+pre+'livre" '+(d.livre?"checked":"")+'> Livre terminé (bonus '+R.BONUS_LIVRE_PAR_PAGE+' XP par page du livre)</label>' +
        (d.livre ? '<div class="field"><label class="l" for="'+pre+'pl">Pages du livre entier</label><input id="'+pre+'pl" type="number" inputmode="numeric" min="1" step="1" value="'+esc(d.pagesLivre)+'"></div>' : '') : '') +
      '<div class="field"><label class="l" for="'+pre+'note">Note facultative</label><input id="'+pre+'note" type="text" maxlength="100" value="'+esc(d.note)+'" placeholder="'+esc(th.note)+'"></div>' +
      '<div class="field"><span class="l small">Quand ?</span><div class="chips">' + jours.map(([k,l]) => '<button type="button" data-jour="'+k+'" aria-pressed="'+(d.jour===k)+'">'+l+'</button>').join("") + '</div>' +
        (d.jour==="date" ? '<input id="'+pre+'date" type="date" value="'+esc(d.date)+'" max="'+R.jourParis(new Date())+'">' : '') + '</div>' +
      '<p class="preview" aria-live="polite">'+(err ? '<span class="danger">'+esc(err)+'</span>' : d.q==="" ? 'Choisis une quantité.' : '<b>+'+nf(xp)+' XP</b> en '+esc(th.nom))+'</p>' +
      '<button type="submit" class="main" '+(!p || err || d.q==="" || !db || !loaded ? "disabled" : "")+'>'+(isEdit ? "Enregistrer les changements" : "Noter l'activité")+'</button>' : '');
}
// mise à jour légère : aperçu, bouton et pastilles, sans reconstruire le champ en cours de saisie
function refreshForm(form, d, isEdit){
  const tmp = document.createElement("form"); renderForm(tmp, d, isEdit);
  const pv = form.querySelector(".preview"), sb = form.querySelector("[type=submit]");
  if (!pv || !sb) return renderForm(form, d, isEdit);
  pv.innerHTML = tmp.querySelector(".preview").innerHTML;
  sb.disabled = tmp.querySelector("[type=submit]").disabled;
  form.querySelectorAll("[data-chip]").forEach(c => c.setAttribute("aria-pressed", c.dataset.chip === d.q));
}
function bindForm(form, getD, isEdit, onSubmit){
  const pre = isEdit ? "e" : "n";
  const re = (focusId) => { renderForm(form, getD(), isEdit); if (focusId){ const el = $(focusId); if (el){ el.focus(); const v = el.value; if (el.type==="text") el.setSelectionRange(v.length, v.length); } } if (!isEdit) snap(); };
  form.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.type === "submit") return;
    const d = getD();
    if (b.dataset.sk){ if (d.skill !== b.dataset.sk){ d.skill = b.dataset.sk; d.q = ""; d.livre = false; d.pagesLivre = ""; } re(); }
    else if (b.dataset.chip){ d.q = b.dataset.chip; re(); }
    else if (b.dataset.jour){ d.jour = b.dataset.jour; if (d.jour==="date" && !d.date) d.date = R.jourParis(new Date()); re(); }
  });
  form.addEventListener("input", e => {
    const d = getD(), id = e.target.id;
    if (id === pre+"q") d.q = e.target.value.trim();
    else if (id === pre+"note") { d.note = e.target.value; if (!isEdit) snap(); return; }   // la note ne change ni l'XP ni la validité
    else if (id === pre+"pl") d.pagesLivre = e.target.value.trim();
    else if (id === pre+"date") d.date = e.target.value;
    else if (id === pre+"livre") { d.livre = e.target.checked; re(); return; }
    else return;
    refreshForm(form, d, isEdit);
    if (!isEdit) snap();
  });
  form.addEventListener("submit", e => { e.preventDefault(); onSubmit(); });
}
const resetDraft = () => { draft = {skill:draft.skill, q:"", note:"", livre:false, pagesLivre:"", jour:"auj", date:""}; };

bindForm($("fNew"), () => draft, false, async () => {
  const a = activiteDe(draft); a.joueur = player;
  const err = R.valider(a); if (err) return toast(err);
  if (!db) return;
  const avant = R.bilan(avecBonus(), player), rowsAvant = rows;
  const btn = $("fNew").querySelector("[type=submit]"); btn.disabled = true;
  try {
    const now = new Date().toISOString();
    const nouvelle = await db.collection("activites").add({...a, etat:"active", compte: myId || null, cree_le: now, modifie_le: now, version: VERSION});
    const xp = R.xpActivite(a);
    const apres = R.bilan([...avecBonus().filter(x => x.id !== nouvelle.id), a], player);
    const sk = a.skill, nAv = avant.skills[sk].niveau, nAp = apres.skills[sk].niveau;
    let msg = "+" + nf(xp) + " XP " + T.skills[sk].nom;
    if (nAp > nAv) msg += " · niveau " + nAp + (nAp - nAv > 1 ? " (+" + (nAp - nAv) + ")" : "") + " !";
    const neufs = R.EQUIPEMENTS.filter(o => o.niveau > avant.perso.niveau && o.niveau <= apres.perso.niveau);
    if (neufs.length) msg += " Nouvelle pièce : " + neufs.map(o => T.objets[o.id].nom).join(", ") + ".";
    const nv = R.nouveautes(avant.perso.niveau, apres.perso.niveau);
    if (nv.length > 2) msg += " " + nv.length + " nouveautés pour ta fiche !";
    else if (nv.length) msg += " Débloqué pour ta fiche : " + nv.map(x => ({ornements:"ornement ", polices:"police ", plaques:"plaque "}[x.type] + T[x.type][x.index].nom)).join(", ") + ".";
    const bAv = R.boss(rowsAvant, semaines, new Date()), bAp = R.boss([...rows.filter(x => x.id !== nouvelle.id), a], semaines, new Date());
    if (bAp.vaincu && !bAv.vaincu) msg += " " + bossDe(bAp).nom + " est vaincu !";
    toast(msg);
    resetDraft(); renderForm($("fNew"), draft, false); snap();
  } catch (e) {
    btn.disabled = false;
    toast("Enregistrement impossible (" + (e?.code || "erreur") + "). Réessaie.");
  }
});

// ---------- modification / suppression ----------
let ed = null;
function peutModifier(r){ return !!db && (r.compte && r.compte === myId || (linked && r.joueur === linked)); }
function ouvrirEdition(r){
  editing = r;
  ed = {joueur:r.joueur, skill:r.skill, q:String(r.quantite), note:r.note||"", livre:!!r.livreTermine, pagesLivre:r.pagesLivre ? String(r.pagesLivre) : "", jour:"garder", date:"", dateOrig:r.date};
  $("suppr").textContent = "Supprimer"; $("suppr").dataset.arm = "";
  renderForm($("fEdit"), ed, true);
  $("sheet").hidden = false;
}
function fermer(){ $("sheet").hidden = true; editing = null; }
bindForm($("fEdit"), () => ed, true, async () => {
  const a = activiteDe(ed); const err = R.valider(a); if (err) return toast(err);
  try {
    await db.doc("activites/" + editing.id).update({...a, modifie_le: new Date().toISOString(), modifie_par: myId || null});
    toast("Activité modifiée. L'XP est recalculée."); fermer();
  } catch (e) { toast("Modification impossible (" + (e?.code || "erreur") + ")."); }
});
$("annuler").addEventListener("click", fermer);
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) fermer(); });
$("suppr").addEventListener("click", async () => {
  const b = $("suppr");
  if (!b.dataset.arm){ b.dataset.arm = "1"; b.textContent = "Confirmer la suppression"; return; }
  try { await db.doc("activites/" + editing.id).delete(); toast("Activité supprimée. L'XP est recalculée."); fermer(); }
  catch (e) { toast("Suppression impossible (" + (e?.code || "erreur") + ")."); }
});

// ---------- personnage ----------
let uid = 0;
function persoSvg(p, niveau, eq){
  const j = T.joueurs[p], coif = T.coiffures[j.coiffure] || T.coiffures.courte;
  const portes = R.CASES.map(c => eq[c]).filter(Boolean).map(id => T.objets[id]).filter(Boolean);
  const anneau = (x, y, id) => { const o = id && T.objets[id]; return o ? '<circle cx="'+x+'" cy="'+y+'" r="3.4" fill="none" stroke="'+o.bague+'" stroke-width="2.6"/>' : ''; };
  let s = '<svg class="fig" viewBox="0 0 220 380" role="img" aria-label="Personnage de '+esc(p)+', niveau '+niveau+'">'
    + '<defs><radialGradient id="hl'+(++uid)+'" cx=".5" cy=".55"><stop offset="0" stop-color="#e8b85a" stop-opacity=".42"/><stop offset="1" stop-color="#e8b85a" stop-opacity="0"/></radialGradient></defs>'
    + '<ellipse cx="110" cy="200" rx="110" ry="180" fill="url(#hl'+uid+')"/><ellipse cx="108" cy="356" rx="62" ry="9" fill="#000" opacity=".45"/>';
  T.calques.forEach(c => {
    if (c === "dos") s += coif.dos(j);
    if (c === "cheveux") s += coif.avant(j);
    if (T.nu[c]) s += T.nu[c](j);
    portes.forEach(o => { if (typeof o[c] === "function") s += o[c](j); });
    if (c === "mainPres") s += anneau(64, 202, eq.bague1);
    if (c === "mainLoin") s += anneau(147, 195, eq.bague2);
    if (c === "oreille"){
      const b1 = eq.boucle1 && T.objets[eq.boucle1], b2 = eq.boucle2 && T.objets[eq.boucle2];
      if (b1) s += '<path d="M92 74 v5" stroke="'+b1.boucle+'" stroke-width="1.6"/><path d="M92 79 l-3 5 3 4 3 -4z" fill="'+b1.boucle+'" stroke="#0f1117" stroke-width="1"/>';
      if (b2) s += '<circle cx="91" cy="63" r="2.4" fill="'+b2.boucle+'" stroke="#0f1117" stroke-width="1"/>';
    }
  });
  return s + '</svg>';
}
const img = k => { const v = visuels[k]; return v && typeof v.asset === "string" && /^[\w-]+$/.test(v.asset) ? DONNEES.urlImage(v.asset) : null; };
// Figure : image importée du joueur (+ calques des pièces portées) si elle existe, sinon le dessin par défaut.
function figureHtml(p, niveau, eq){
  const base = img("perso_" + p);
  if (!base) return persoSvg(p, niveau, eq);
  // Pour chaque pièce portée : son calque s'il existe, sinon son icône posée à l'endroit réglé.
  const poses = ORDRE_POSE.filter(c => eq[c]).map(c => {
    const id = eq[c], cal = img("calque_" + id); if (cal) return '<img class="cal" src="'+esc(cal)+'" alt="">';
    const ic = img("icone_" + id); return ic ? poseHtml(ic, placement(c, id)) : '';
  });
  return '<div class="figimg"><img src="'+esc(base)+'" alt="Personnage de '+esc(p)+'">' + poses.join("") + '</div>';
}
// Ordre de superposition et position de départ de chaque case (centre en % du cadre, taille = % de la largeur).
const ORDRE_POSE = ["pantalon","chaussures","haut","gants","bague1","bague2","boucle1","boucle2","chapeau","mainG","mainD"];
const POSE_DEFAUT = {chapeau:{x:51,y:11,t:32}, boucle1:{x:43,y:21,t:6}, boucle2:{x:44,y:17,t:5}, haut:{x:50,y:38,t:40}, gants:{x:30,y:53,t:12},
  bague1:{x:29,y:54,t:6}, bague2:{x:67,y:51,t:6}, pantalon:{x:50,y:68,t:36}, chaussures:{x:50,y:92,t:34}, mainG:{x:24,y:52,t:30}, mainD:{x:74,y:40,t:32}};
const num = (v, d, a, b) => { v = Number(v); return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
function placement(c, id){
  const d = POSE_DEFAUT[c], v = visuels["place_" + c + "_" + id] || {};
  return {x: num(v.x, d.x, -20, 120), y: num(v.y, d.y, -20, 120), t: num(v.t, d.t, 2, 150), r: num(v.r, 0, -180, 180), m: !!v.m};
}
function poseHtml(u, pl){
  return '<img class="pose" src="'+esc(u)+'" alt="" style="left:'+pl.x+'%;top:'+pl.y+'%;width:'+pl.t+'%;transform:translate(-50%,-50%) rotate('+pl.r+'deg)'+(pl.m?' scaleX(-1)':'')+'">';
}
function equipDe(p, niveau){ return R.equipement((profils[p] || {}).equipement, niveau); }
const icoCase = c => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+T.icoCases[R.TYPE_CASE[c]]+'</svg>';
function slotHtml(p, c, eq){
  const id = eq[c], o = id && R.objet(id), r = o ? T.rarete(o.niveau) : null;
  const u = o && img("icone_" + id);
  return '<button class="slot'+(o?' on':'')+'" data-p="'+esc(p)+'" data-case="'+c+'" style="'+(r?'--r:'+r.c+';color:'+r.c:'color:#4b5266')+'" aria-label="'+esc(T.cases[c])+' : '+(o?esc(T.objets[id].nom):'vide')+'">'+(u ? '<img src="'+esc(u)+'" alt="">' : icoCase(c))+'</button>';
}
function choixFiche(p, niveau){
  const pr = profils[p] || {};
  return {o: R.choix("ornements", pr.ornement, niveau), f: R.choix("polices", pr.police, niveau), c: R.choix("plaques", pr.plaque, niveau)};
}
function plaqueHtml(p, niveau, ch){
  const j = T.joueurs[p], pol = T.polices[ch.f];
  return '<div class="plaque" style="--c:'+j.couleur+'"><svg viewBox="0 0 340 124" aria-hidden="true">'+T.plaque(j, T.ornements[ch.o], T.plaques[ch.c], "p"+(++uid))+'</svg>' +
    '<span class="badge'+(niveau>=100?' b3':'')+'">'+niveau+'</span><span class="nom" style="font-family:'+esc(pol.css)+';font-weight:'+pol.poids+'">'+esc(p)+'</span></div>';
}
function renderFiches(){
  const debut = R.debutSemaine(new Date());
  const B = Object.fromEntries(R.JOUEURS.map(p => [p, R.bilan(avecBonus(), p, debut)]));
  $("duo").innerHTML = R.JOUEURS.map(p => {
    const b = B[p], pr = b.perso;
    const eq = equipDe(p, pr.niveau);
    const suiv = R.EQUIPEMENTS.find(o => o.niveau > pr.niveau);
    const prochain = suiv ? 'Prochaine pièce au niveau ' + suiv.niveau + ' : ' + esc(T.objets[suiv.id].nom) : 'Tout l’équipement est débloqué';
    const L = ["chapeau","boucle1","boucle2","haut","gants"], Rr = ["bague1","bague2","pantalon","chaussures"];
    return '<div class="carte" style="--c:'+col(p)+'">' + plaqueHtml(p, pr.niveau, choixFiche(p, pr.niveau)) +
      '<div class="inv"><div class="col">'+L.map(c => slotHtml(p, c, eq)).join("")+'</div>' +
      '<div class="stage">'+figureHtml(p, pr.niveau, eq)+(b.dominant ? '<span class="emb" title="Skill favori : '+esc(T.skills[b.dominant].nom)+'">'+ico(b.dominant)+'</span>' : '')+'</div>' +
      '<div class="col">'+Rr.map(c => slotHtml(p, c, eq)).join("")+'</div></div>' +
      '<div class="bas">'+slotHtml(p, "mainG", eq)+slotHtml(p, "mainD", eq)+'</div>' +
      '<div class="bar"><i style="width:'+(pr.pct*100).toFixed(1)+'%"></i></div>' +
      '<div class="small">'+(pr.max ? 'Niveau maximum' : nf(pr.xp - pr.bas)+' / '+nf(pr.haut - pr.bas)+' XP vers le niveau '+(pr.niveau+1))+'</div>' +
      '<div class="stats"><span><b>'+nf(b.total)+'</b>XP au total</span><span><b>'+nf(b.semaine)+'</b>cette semaine</span><span><b>'+(b.dominant ? esc(T.skills[b.dominant].nom) : '–')+'</b>skill favori</span><span><b>'+R.trophees(provocs, rows, p, new Date())+'</b>trophées</span></div>' +
      '<p class="small" style="margin:8px 0 0">'+prochain+'</p>' +
      (peutPersonnaliser(p) ? '<div class="row" style="justify-content:center"><button class="perso-btn" data-perso="'+esc(p)+'">Ornement et police du nom</button>' + '<button class="perso-btn" data-images="1">Mes images</button>' + '</div>' : '') + '</div>';
  }).join("");
  $("skills").innerHTML = '<div class="skrow head"><span></span><span>Pell</span><span>Sayce</span></div>' + R.SKILLS.map(s =>
    '<div class="skrow"><span class="n">'+esc(T.skills[s.id].nom)+'<br><span class="small">'+(s.type==="savoir"?"savoir":"physique")+'</span></span>' +
    R.JOUEURS.map(p => { const g = B[p].skills[s.id]; return '<span class="p" style="--c:'+col(p)+'">niv. <b>'+g.niveau+'</b><span class="bar"><i style="width:'+(g.pct*100).toFixed(1)+'%"></i></span><span class="small">'+nf(g.xp)+' XP</span></span>'; }).join("") + '</div>').join("");
}

// ---------- personnaliser sa fiche ----------
// Confiance totale : n'importe quel compte de la partie peut personnaliser les deux fiches.
function peutPersonnaliser(p){ return !!db && loaded && R.JOUEURS.includes(p); }  // chacun peut changer les deux fiches
let persoP = null;
function renderPerso(){
  const p = persoP, niv = R.bilan(avecBonus(), p).perso.niveau, ch = choixFiche(p, niv), j = T.joueurs[p];
  const grp = (type, cle, cur, cell) => '<h2>'+({ornements:"Ornement",polices:"Police du nom",plaques:"Couleur de plaque"}[type])+'</h2><div class="opts">' +
    T[type].map((o, i) => { const req = R.DEBLOCAGES[type][i], ok = req <= niv;
      return '<button class="opt" data-type="'+cle+'" data-i="'+i+'" aria-pressed="'+(i===cur)+'" '+(ok?'':'disabled')+'>'+cell(o, i)+'<span>'+esc(o.nom)+(ok ? '' : ' · niv. '+req)+'</span></button>'; }).join("") + '</div>';
  $("persoBody").innerHTML =
    plaqueHtml(p, niv, ch) +
    grp("ornements", "ornement", ch.o, (o, i) => plaqueHtml(p, niv, {...ch, o:i})) +
    grp("polices", "police", ch.f, o => '<span class="ft" style="font-family:'+esc(o.css)+';font-weight:'+o.poids+'">'+esc(p)+'</span>') +
    grp("plaques", "plaque", ch.c, o => '<span class="sw" style="background:'+o.fond+'"></span>');
}
$("duo").addEventListener("click", e => { const b = e.target.closest("[data-perso]"); if (!b) return; persoP = b.dataset.perso; renderPerso(); $("persoSheet").hidden = false; });
$("persoFermer").addEventListener("click", () => $("persoSheet").hidden = true);
$("persoSheet").addEventListener("click", async e => {
  if (e.target === $("persoSheet")) return $("persoSheet").hidden = true;
  const b = e.target.closest(".opt"); if (!b || b.disabled || !persoP) return;
  const champ = b.dataset.type, i = Number(b.dataset.i);
  profils[persoP] = {...(profils[persoP] || {}), [champ]: i};
  renderPerso(); render();
  try { await db.doc("profils/" + persoP).set({...profils[persoP], modifie_le: new Date().toISOString()}); }
  catch (er) { toast("Choix non enregistré (" + (er?.code || "erreur") + ")."); }
});

// ---------- inventaire : choisir la pièce d'une case ----------
let slotP = null, slotC = null;
function renderSlot(){
  const p = slotP, c = slotC, niv = R.bilan(avecBonus(), p).perso.niveau, eq = equipDe(p, niv), type = R.TYPE_CASE[c];
  const autre = R.CASES.filter(x => x !== c && R.TYPE_CASE[x] === type);
  const list = R.EQUIPEMENTS.filter(o => o.type === type);
  const porte = eq[c], peutAjuster = porte && img("perso_" + p) && img("icone_" + porte) && !img("calque_" + porte);
  $("slotBody").innerHTML = '<h2>'+esc(T.cases[c])+' · '+esc(p)+'</h2>' +
    (peutAjuster ? '<button type="button" class="perso-btn" id="ajuster" style="width:100%">Ajuster « '+esc(T.objets[porte].nom)+' » sur le perso</button>' : '') +
    '<div class="items">' +
    '<button class="item" data-id="" aria-pressed="'+(!eq[c])+'"><span class="ic" style="--r:#3a4153;color:#4b5266">'+icoCase(c)+'</span><span class="tx">Rien<span>Case vide</span></span></button>' +
    list.map(o => { const r = T.rarete(o.niveau), ok = o.niveau <= niv, ailleurs = autre.some(x => eq[x] === o.id);
      return '<button class="item" data-id="'+o.id+'" aria-pressed="'+(eq[c]===o.id)+'" '+(ok?'':'disabled')+'><span class="ic" style="--r:'+r.c+';color:'+r.c+'">'+(img("icone_" + o.id) ? '<img src="'+esc(img("icone_" + o.id))+'" alt="">' : icoCase(c))+'</span><span class="tx">'+esc(T.objets[o.id].nom)+'<span>'+r.nom+' · niveau '+o.niveau+(ok ? (eq[c]===o.id ? ' · porté' : ailleurs ? ' · porté dans l’autre case' : '') : ' · à débloquer')+'</span></span></button>'; }).join("") + '</div>';
}
$("duo").addEventListener("click", e => {
  const b = e.target.closest("[data-case]"); if (!b) return;
  if (!peutPersonnaliser(b.dataset.p)) return toast("Chargement en cours…");
  slotP = b.dataset.p; slotC = b.dataset.case; renderSlot(); $("slotSheet").hidden = false;
});
$("slotFermer").addEventListener("click", () => $("slotSheet").hidden = true);
$("slotSheet").addEventListener("click", async e => {
  if (e.target === $("slotSheet")) return $("slotSheet").hidden = true;
  if (e.target.closest("#ajuster")) return ouvrirAjust();
  const b = e.target.closest(".item"); if (!b || b.disabled) return;
  const id = b.dataset.id || null, p = slotP, c = slotC;
  const ch = {...((profils[p] || {}).equipement || {})};
  if (id) R.CASES.forEach(x => { if (x !== c && R.TYPE_CASE[x] === R.TYPE_CASE[c] && equipDe(p, R.bilan(avecBonus(), p).perso.niveau)[x] === id) ch[x] = null; });
  ch[c] = id;
  profils[p] = {...(profils[p] || {}), equipement: ch};
  $("slotSheet").hidden = true; render();
  try { await db.doc("profils/" + p).set({...profils[p], modifie_le: new Date().toISOString()}); }
  catch (er) { toast("Équipement non enregistré (" + (er?.code || "erreur") + ")."); }
});

// ---------- ajuster une pièce sur le perso ----------
let aj = null;
const CHAMPS_AJ = [["x","Horizontal",-20,120,1],["y","Vertical",-20,120,1],["t","Taille",2,150,1],["r","Rotation",-180,180,1]];
function ouvrirAjust(){
  const p = slotP, c = slotC, id = equipDe(p, R.bilan(avecBonus(), p).perso.niveau)[c];
  aj = {p, c, id, ...placement(c, id)};
  $("slotSheet").hidden = true;
  $("ajBody").innerHTML = '<h2>'+esc(T.objets[id].nom)+'</h2><p class="mute">Réglage commun aux deux persos pour cette case.</p><div class="ajust" id="ajPrev"></div>' +
    CHAMPS_AJ.map(([k, l, a, b, st]) => '<label class="rng"><span>'+l+'</span><input type="range" id="aj_'+k+'" min="'+a+'" max="'+b+'" step="'+st+'" value="'+aj[k]+'"><output id="ajo_'+k+'">'+aj[k]+'</output></label>').join("") +
    '<label class="check"><input type="checkbox" id="aj_m" '+(aj.m?'checked':'')+'> Miroir</label>' +
    '<div class="row"><button type="button" id="ajReset">Position de départ</button><button type="button" class="main" id="ajSave" style="margin-top:0">Enregistrer</button></div>';
  previewAjust(); $("ajSheet").hidden = false;
}
function previewAjust(){
  const base = img("perso_" + aj.p), ic = img("icone_" + aj.id);
  $("ajPrev").innerHTML = '<div class="figimg"><img src="'+esc(base)+'" alt="">' + (ic ? poseHtml(ic, aj) : '') + '</div>';
}
$("ajSheet").addEventListener("input", e => {
  const m = /^aj_(\w)$/.exec(e.target.id); if (!m || !aj) return;
  if (m[1] === "m") aj.m = e.target.checked; else { aj[m[1]] = Number(e.target.value); $("ajo_" + m[1]).textContent = e.target.value; }
  previewAjust();
});
$("ajSheet").addEventListener("click", async e => {
  if (e.target === $("ajSheet") || e.target.id === "ajFermer") return $("ajSheet").hidden = true;
  if (e.target.id === "ajReset"){ const d = POSE_DEFAUT[aj.c]; Object.assign(aj, {x:d.x, y:d.y, t:d.t, r:0, m:false});
    CHAMPS_AJ.forEach(([k]) => { $("aj_" + k).value = aj[k]; $("ajo_" + k).textContent = aj[k]; }); $("aj_m").checked = false; previewAjust(); }
  if (e.target.id === "ajSave"){
    const v = {x:aj.x, y:aj.y, t:aj.t, r:aj.r, m:aj.m, modifie_le: new Date().toISOString()};
    visuels["place_" + aj.c + "_" + aj.id] = v; render(); $("ajSheet").hidden = true;
    try { await db.doc("visuels/place_" + aj.c + "_" + aj.id).set(v); toast("Position enregistrée."); }
    catch (er) { toast("Position non enregistrée (" + (er?.code || "erreur") + ")."); }
  }
});

// ---------- mes images : importer ses propres visuels ----------
let cible = null;
function ligneImg(cle, titre, aide){
  const u = img(cle);
  return '<div class="imgrow"><span class="th">'+(u ? '<img src="'+esc(u)+'" alt="">' : '<span class="small">aucune</span>')+'</span><span class="tx">'+esc(titre)+'<span>'+esc(aide)+'</span></span>' +
    '<button type="button" data-up="'+cle+'">'+(u ? 'Changer' : 'Importer')+'</button>' + (u ? '<button type="button" class="danger" data-rm="'+cle+'">Retirer</button>' : '') + '</div>';
}
function renderImages(){
  $("imgBody").innerHTML = '<h2>Mes images</h2><p class="mute">PNG à fond transparent conseillé. Les calques se posent par-dessus l’image du perso quand la pièce est portée : fais-les au même format et au même cadrage que le perso.</p>' +
    '<h2>Persos</h2>' + R.JOUEURS.map(p => ligneImg("perso_" + p, p, "Image du personnage en pied")).join("") +
    '<h2>Équipement</h2>' + R.EQUIPEMENTS.map(o => '<div class="imgobj"><b>'+esc(T.objets[o.id].nom)+'</b> <span class="small">'+esc(T.cases[R.CASES.find(c => R.TYPE_CASE[c] === o.type)])+' · niveau '+o.niveau+'</span>' +
      ligneImg("icone_" + o.id, "Icône", "Dans la case, et posée sur le perso (réglable via la case)") + ligneImg("calque_" + o.id, "Calque", "Image au cadrage du perso, posée telle quelle (prioritaire sur l’icône)") + '</div>').join("");
}
$("duo").addEventListener("click", e => { if (!e.target.closest("[data-images]")) return; renderImages(); $("imgSheet").hidden = false; });
$("imgFermer").addEventListener("click", () => $("imgSheet").hidden = true);
$("imgSheet").addEventListener("click", async e => {
  if (e.target === $("imgSheet")) return $("imgSheet").hidden = true;
  const up = e.target.closest("[data-up]"), rm = e.target.closest("[data-rm]");
  if (up){ cible = up.dataset.up; $("fichier").value = ""; $("fichier").click(); }
  if (rm){
    const cle = rm.dataset.rm;
    try { await db.doc("visuels/" + cle).delete(); toast("Image retirée."); }
    catch (er) { toast("Impossible de retirer l’image (" + (er?.code || "erreur") + ")."); }
  }
});
$("fichier").addEventListener("change", async () => {
  const f = $("fichier").files[0], cle = cible; if (!f || !cle) return;
  if (!/^image\//.test(f.type)) return toast("Choisis une image (PNG, JPEG, WebP).");
  toast("Import de l’image…");
  try {
    const a = await DONNEES.envoyerImage(f);
    await db.doc("visuels/" + cle).set({asset: a.id, nom_fichier: f.name.slice(0, 120), modifie_le: new Date().toISOString()});
    toast("Image importée.");
  } catch (er) { toast(er?.code === "hors_ligne" ? "Pas de réseau : réessaie une fois connecté." : "Import impossible (" + (er?.code || "erreur") + ")."); }
});

// ---------- historique ----------
function libelle(r){
  const s = R.skill(r.skill), th = T.skills[r.skill];
  if (!s) return "Skill inconnu";
  let t = nf(r.quantite) + " " + (s.unite === "films" && r.quantite == 1 ? "film" : s.unite === "pages" && r.quantite == 1 ? "page" : s.unite) + " · " + th.nom;
  return t;
}
function renderHisto(){
  const list = rows.filter(r => R.JOUEURS.includes(r.joueur) && (filtre === "tous" || r.joueur === filtre))
                   .sort((a,b) => String(b.date).localeCompare(String(a.date)));
  if (!loaded && !list.length){ $("liste").innerHTML = '<p class="mute">Chargement…</p>'; return; }
  if (!list.length){ $("liste").innerHTML = '<p class="mute">Aucune activité pour l’instant. Note la première dans l’onglet Noter.</p>'; return; }
  let html = "", jour = "";
  const today = R.jourParis(new Date()), hier = R.jourParis(new Date(Date.now() - 864e5));
  list.slice(0, 300).forEach(r => {
    const j = R.jourParis(r.date);
    if (j !== jour){ jour = j; html += '<div class="day">' + (j === today ? "Aujourd'hui" : j === hier ? "Hier" : new Date(r.date).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris",weekday:"long",day:"numeric",month:"long"})) + '</div>'; }
    const ok = peutModifier(r);
    const extra = [r.note, r.livreTermine ? "livre terminé (" + nf(r.pagesLivre) + " p.)" : ""].filter(Boolean).join(" · ");
    html += '<button class="act'+(ok?'':' ro')+'" '+(ok?'data-id="'+esc(r.id)+'"':'aria-disabled="true"')+' style="--c:'+col(r.joueur)+'"><span class="dot"></span><span class="t">'+esc(r.joueur)+' · '+esc(libelle(r)) +
      (extra ? '<span>'+esc(extra)+'</span>' : '') + '</span><span class="x">+'+nf(R.xpActivite(r))+' XP</span></button>';
  });
  if (list.length > 300) html += '<p class="small">Les 300 plus récentes sont affichées. L’export contient tout.</p>';
  $("liste").innerHTML = html;
}
$("liste").addEventListener("click", e => {
  const b = e.target.closest("[data-id]"); if (!b) return;
  const r = rows.find(x => x.id === b.dataset.id); if (r) ouvrirEdition(r);
});

// ===================== DUEL ÉCLAIR =====================
let questions = [], duels = [], vetosDocs = [];
let duel = null;                 // duel en cours, gardé lors d'une nouvelle version de la page
let tick = null, attente = null, motSuivant = null; // minuteurs en cours
const D = R.DUEL, TD = T.duel;
const autreJ = p => R.JOUEURS.find(x => x !== p);
const nomSk = id => T.skills[id]?.nom || id;
const qParId = id => questions.find(q => q.id === id);
const stopTick = () => { if (tick){ clearInterval(tick); tick = null; } if (attente){ clearTimeout(attente); attente = null; } };
const virg = x => String(Math.round(x*100)/100).replace(".", ",");
const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const norm = s => String(s||"").trim().toLowerCase().replace(/\s+/g, " ");
function vuesDe(p){ const v = {}; duels.forEach(d => (d.joueurs?.[p]?.questions || []).forEach(id => v[id] = 1)); return v; }
function jokersRestants(p){ return (duel.jokers[p] || 0) - (duel.j[p].jokersUtilises || 0); }
function texteDefi(id, variante){ const t = TD.defis[id]; return variante ? t.variante + ". Même durée, même façon de compter." : t.texte; }
function scoreTxt(p){
  const J = duel.j[p];
  if (duel.type === "savoir") return virg(J.score) + " / " + D.QUESTIONS;
  return virg(J.score);
}
function detailTxt(p){
  const J = duel.j[p];
  if (duel.type === "savoir") return J.bonnes + " bonne" + (J.bonnes > 1 ? "s" : "") + " sur " + J.posees + (J.jokersUtilises ? " · " + J.jokersUtilises + " joker" + (J.jokersUtilises > 1 ? "s" : "") : "");
  const u = TD.defis[duel.defi].unite;
  return nf(J.resultat) + " " + u + (J.variante ? " (variante)" : "") + " · " + (J.record ? "record " + nf(J.record) : "premier essai = record") + (duel.jokers[p] ? " · bonus +" + virg(D.BONUS_PHYSIQUE * duel.jokers[p]) : "");
}
function setDuel(d){ stopTick(); duel = d; renderDuel(true); snap(); }
function nouveauDuel(){ setDuel({etape:"accueil", enjeu: ""}); }

// ---------- écrans ----------
function renderDuel(anim){
  const el = $("duelBody"); if (!el) return;
  if (!duel) duel = {etape:"accueil", enjeu:""};
  const e = duel.etape;
  if (e === "accueil") return renderAccueil(el);
  if (e === "tirage") return renderTirage(el, anim);
  if (e === "passe") return renderPasse(el);
  if (e === "jeu") return duel.type === "savoir" ? renderQuestion(el) : renderDefi(el);
  if (e === "revele") return renderRevele(el);
  if (e === "resultat") return renderResultat(el, anim);
  if (e === "dep_passe" || e === "dep_saisie") return renderDepartage(el);
  nouveauDuel();
}
function histoDuels(){
  const l = duels.slice().sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
  if (!l.length) return '';
  return '<h2>Derniers duels</h2><div class="duels">' + l.map(d => {
    const sc = R.JOUEURS.map(p => esc(p) + ' ' + esc(d.joueurs?.[p]?.score_txt ?? "?")).join(" – ");
    return '<div class="ligne"><span>' + esc(new Date(d.date).toLocaleDateString("fr-FR", {timeZone:"Europe/Paris", day:"numeric", month:"short"})) + ' · ' + esc(d.enjeu) + ' · ' + esc(nomSk(d.skill)) + '<br>' + sc + '</span><b>' + esc(d.gagnant || "") + '</b></div>';
  }).join("") + '</div>';
}
function renderAccueil(el){
  const sk = R.skillsDuel(rows), enj = duel.enjeu || "";
  const parSkill = {}; questions.forEach(q => { if (R.estQcm(q)) parSkill[q.skill] = (parSkill[q.skill] || 0) + 1; });
  const vt = R.JOUEURS.map(p => [p, R.vetos(duels, vetosDocs, p)]);
  el.innerHTML =
    '<p class="mute">5 minutes pour trancher un enjeu du soir. Un skill est tiré au sort, chacun joue à son tour sur ce téléphone, puis les deux scores sont révélés ensemble.</p>' +
    '<h2>L’enjeu</h2><div class="chips">' + TD.enjeux.map(x => '<button type="button" data-enjeu="' + esc(x) + '" aria-pressed="' + (x === enj) + '">' + esc(x) + '</button>').join("") + '</div>' +
    '<input type="text" id="enjeuLibre" maxlength="80" placeholder="Autre enjeu" value="' + (TD.enjeux.includes(enj) ? "" : esc(enj)) + '">' +
    vt.filter(([, v]) => v.dispo > 0).map(([p, v]) => '<div class="status">' + esc(p) + ' a ' + (v.dispo > 1 ? v.dispo + ' vetos' : 'un veto') + ' après 3 défaites de suite : ' + esc(p) + ' peut refuser l’enjeu choisi.<button type="button" data-veto="' + esc(p) + '" style="width:100%;margin-top:6px" ' + (enj.trim() ? "" : "disabled") + '>' + esc(p) + ' refuse cet enjeu</button></div>').join("") +
    '<p class="small" style="margin-top:12px">Skill tiré parmi ceux que vous pratiquez tous les deux : ' + sk.map(nomSk).map(esc).join(", ") + '.</p>' +
    '<button type="button" class="main" data-a="tirer" ' + (!enj.trim() || !loaded || !db ? "disabled" : "") + '>Tirer le skill</button>' +
    histoDuels() +
    '<h2>Banque de questions</h2><p class="mute">' + R.SKILLS.filter(s => s.type === "savoir").map(s => esc(nomSk(s.id)) + ' ' + (parSkill[s.id] || 0)).join(" · ") + '</p>' +
    '<p class="small">Questions tirées de vos notes (livres, films, plats…), chacune confirmée par une source. Pour une œuvre, note le titre complet avec l’auteur ou l’année.</p>' +
    '<button type="button" data-a="gen" style="width:100%">Nouvelles questions</button>';
}
function lancerTirage(){
  const sk = R.tirer(R.skillsDuel(rows)), s = R.skill(sk);
  const debut = R.debutSemaine(new Date()), recent = new Date(Date.now() - D.RECENT_JOURS * 864e5);
  const niv = Object.fromEntries(R.JOUEURS.map(p => [p, R.bilan(avecBonus(), p).skills[sk].niveau]));
  const d = {etape:"tirage", enjeu: duel.enjeu, skill: sk, type: s.type, ordre: R.melanger(R.JOUEURS), tour: 0, niv, jokers: {}, j: {}};
  R.JOUEURS.forEach(p => d.jokers[p] = R.jokers(niv[p], niv[autreJ(p)]));
  if (s.type === "savoir") R.JOUEURS.forEach(p => {
    const perso = R.aPratiqueDepuis(rows, p, sk, debut);
    const qs = R.choisirQuestions(questions, {joueur: p, skill: sk, niveau: niv[p], perso, recentDepuis: recent, vues: vuesDe(p)});
    d.j[p] = {perso, qs: qs.map(q => q.id), perms: qs.map(() => R.melanger([0,1,2,3])), caches: [], ok: [], i: 0, jokersUtilises: 0, foireuses: []};
  });
  else { d.defi = R.tirer(R.defisDe(sk)).id; R.JOUEURS.forEach(p => d.j[p] = {variante: false, phase: "pret"}); }
  setDuel(d);
}
function renderTirage(el, anim){
  const s = R.skill(duel.skill), manque = duel.type === "savoir" && R.JOUEURS.some(p => duel.j[p].qs.length < D.QUESTIONS);
  el.innerHTML = '<div class="dcard"><p class="mute">' + esc(duel.enjeu) + '</p><p class="small">Skill tiré</p><div class="roul" id="roul">' + esc(nomSk(duel.skill)) + '</div><div id="tirInfo"></div></div>';
  const info = () => {
    $("tirInfo").innerHTML = '<p class="small">' + (s.type === "savoir" ? "Quiz : 5 questions chacun, " + D.SECONDES_QUESTION + " secondes par question." : "Défi réel") + '</p>' +
      (duel.type === "physique" ? '<p class="big pop" style="font-size:24px">' + esc(TD.defis[duel.defi].nom) + '</p><p>' + esc(TD.defis[duel.defi].texte) + '</p>' : '') +
      '<div class="vs">' + R.JOUEURS.map(p => '<div style="--c:' + col(p) + '"><b>' + esc(p) + '</b>niv. ' + duel.niv[p] + '<br><span class="small">' +
        (duel.type === "savoir" ? (duel.jokers[p] ? duel.jokers[p] + ' joker' + (duel.jokers[p] > 1 ? 's' : '') + ' 50/50' : 'pas de joker') + '<br>' + (duel.j[p].perso ? '3 questions sur ses activités + 2 générales' : '5 questions générales') + (duel.j[p].qs.length < D.QUESTIONS ? '<br><span class="danger">' + duel.j[p].qs.length + ' question(s) seulement</span>' : '')
          : (duel.jokers[p] ? 'bonus d’avance +' + virg(D.BONUS_PHYSIQUE * duel.jokers[p]) : 'pas de bonus')) + '</span></div>').join("") + '</div>' +
      (manque ? '<p class="danger">Pas assez de questions en ' + esc(nomSk(duel.skill)) + '. Génère-en avec « Nouvelles questions », ou retire un skill.</p><button type="button" data-a="retirer" style="width:100%">Retirer un skill</button>' :
        '<p>' + esc(duel.ordre[0]) + ' commence.</p><button type="button" class="main" data-a="go">C’est parti</button>') +
      '<button type="button" data-a="annuler" style="width:100%;margin-top:8px">Annuler le duel</button>';
  };
  if (!anim || reduit()) return info();
  const noms = R.skillsDuel(rows).map(nomSk); let k = 0;
  tick = setInterval(() => { $("roul").textContent = noms[k++ % noms.length]; }, 90);
  attente = setTimeout(() => { stopTick(); $("roul").textContent = nomSk(duel.skill); $("roul").classList.add("pop"); info(); }, 1400);
}
function renderPasse(el){
  const p = duel.ordre[duel.tour];
  el.innerHTML = '<div class="dcard" style="--c:' + col(p) + '"><p class="small">' + esc(duel.enjeu) + ' · ' + esc(nomSk(duel.skill)) + '</p>' +
    (duel.tour === 1 ? '<p>Score de ' + esc(duel.ordre[0]) + ' : <b class="big">?</b></p>' : '') +
    '<p class="big">' + esc(p) + '</p><p>Donne le téléphone à ' + esc(p) + '. ' + esc(autreJ(p)) + ' ne regarde pas l’écran.</p>' +
    '<button type="button" class="main" data-a="commencer" style="background:' + col(p) + ';border-color:' + col(p) + '">Je suis ' + esc(p) + ', c’est parti</button></div>';
}

// ---------- quiz ----------
function lancerMinuteur(secondes, bar, fin){
  stopTick();
  const t0 = Date.now(), total = secondes * 1000;
  tick = setInterval(() => {
    const reste = Math.max(0, total - (Date.now() - t0));
    if (bar) bar(reste, total);
    if (reste <= 0){ stopTick(); fin(); }
  }, 200);
}
function renderQuestion(el){
  const p = duel.ordre[duel.tour], J = duel.j[p];
  while (J.ok[J.i] !== undefined) J.i++;   // appli fermée juste après une réponse
  if (J.i >= J.qs.length) return finTour();
  const q = qParId(J.qs[J.i]);
  if (!q || !R.estQcm(q)) return remplacer(true);
  const caches = J.caches[J.i] || [], reste = jokersRestants(p);
  el.innerHTML = '<div class="qhead"><span style="color:' + col(p) + ';font-weight:700">' + esc(p) + ' · ' + esc(nomSk(duel.skill)) + '</span><span>Question ' + (J.i + 1) + ' / ' + J.qs.length + '</span></div>' +
    '<div class="timer"><i id="tbar" style="width:100%"></i></div>' +
    '<p class="q">' + esc(q.question) + '</p>' + (q.origine ? '<p class="small">D’après ton activité : ' + esc(q.origine.note) + '</p>' : '') +
    '<div class="choix">' + J.perms[J.i].map(k => '<button type="button" data-rep="' + k + '" class="' + (caches.includes(k) ? 'cache' : '') + '">' + esc(q.choix[k]) + '</button>').join("") + '</div>' +
    '<div class="outils">' + (duel.jokers[p] ? '<button type="button" class="joker" data-a="joker" ' + (reste <= 0 || caches.length ? 'disabled' : '') + '>Joker 50/50 (' + reste + ')</button>' : '') +
    '<button type="button" data-a="foireuse">Question foireuse</button></div>';
  lancerMinuteur(D.SECONDES_QUESTION, (r, t) => { const b = $("tbar"); if (b) b.style.width = (r / t * 100) + "%"; }, () => repondre(-1));
}
function repondre(k){
  const p = duel.ordre[duel.tour], J = duel.j[p], i = J.i;
  if (J.ok[i] !== undefined) return;
  stopTick();
  const q = qParId(J.qs[i]), bonne = q ? q.bonne : -2;
  J.ok[i] = k === bonne;
  document.querySelectorAll("#duelBody [data-rep]").forEach(b => { b.disabled = true; const v = +b.dataset.rep; if (v === bonne) b.classList.add("ok"); else if (v === k) b.classList.add("ko"); });
  snap();
  attente = setTimeout(() => { attente = null; J.i++; renderDuel(); snap(); }, k === -1 ? 1400 : 900);
}
function utiliserJoker(){
  const p = duel.ordre[duel.tour], J = duel.j[p], q = qParId(J.qs[J.i]);
  if (!q || jokersRestants(p) <= 0 || (J.caches[J.i] || []).length) return;
  J.caches[J.i] = R.cinquante(q.bonne); J.jokersUtilises++;
  J.caches[J.i].forEach(k => document.querySelector('#duelBody [data-rep="' + k + '"]')?.classList.add("cache"));
  const b = document.querySelector('#duelBody [data-a="joker"]'); if (b){ b.disabled = true; b.textContent = "Joker 50/50 (" + jokersRestants(p) + ")"; }
  snap();
}
// Question foireuse (ou disparue) : retirée de la banque et remplacée.
function remplacer(disparue){
  stopTick();
  const p = duel.ordre[duel.tour], J = duel.j[p], i = J.i, id = J.qs[i], q = qParId(id);
  if (q && !disparue){
    q.retiree = true;
    db?.doc("questions/" + id).update({retiree: true, retiree_le: new Date().toISOString(), retiree_par: p}).catch(() => toast("Question non retirée de la banque."));
  }
  J.foireuses.push(id);
  const exclure = {}; R.JOUEURS.forEach(x => (duel.j[x].qs || []).forEach(y => exclure[y] = 1)); J.foireuses.forEach(y => exclure[y] = 1);
  const [n] = R.choisirQuestions(questions, {joueur: p, skill: duel.skill, niveau: duel.niv[p], perso: !!q?.origine, recentDepuis: new Date(Date.now() - D.RECENT_JOURS * 864e5), vues: vuesDe(p), exclure, n: 1});
  if (n){ J.qs[i] = n.id; J.perms[i] = R.melanger([0,1,2,3]); J.caches[i] = []; if (!disparue) toast("Question retirée de la banque et remplacée."); }
  else { J.qs.splice(i, 1); J.perms.splice(i, 1); J.caches.splice(i, 1); toast("Pas de question de rechange : celle-ci est annulée, le score est ramené sur 5."); }
  snap(); renderDuel();
}
function finTour(){
  stopTick();
  const p = duel.ordre[duel.tour], J = duel.j[p];
  if (duel.type === "savoir"){ J.posees = J.qs.length; J.bonnes = J.ok.slice(0, J.posees).filter(Boolean).length; J.score = R.scoreQuiz(J.bonnes, J.posees); }
  if (duel.tour === 0){ duel.tour = 1; duel.etape = "passe"; } else duel.etape = "revele";
  snap(); renderDuel();
}

// ---------- défi réel ----------
function renderDefi(el){
  const p = duel.ordre[duel.tour], J = duel.j[p], df = R.defi(duel.defi), t = TD.defis[df.id];
  if (J.phase === "compte" || J.phase === "go") J.phase = "pret";   // reprise après rechargement : on recommence l'essai
  const cle = R.cleRecord(df.id, J.variante), rec = R.recordAvant(R.essais(duels), p, cle, new Date());
  const tete = '<div class="qhead"><span style="color:' + col(p) + ';font-weight:700">' + esc(p) + ' · ' + esc(t.nom) + '</span><span>' + esc(nomSk(duel.skill)) + '</span></div>';
  if (J.phase === "pret"){
    el.innerHTML = tete + '<div class="dcard"><p class="big" style="font-size:26px">' + esc(J.variante ? t.variante : t.nom) + '</p><p>' + esc(texteDefi(df.id, J.variante)) + '</p>' +
      '<p class="small">' + (rec ? 'Ton record sur 30 jours : ' + nf(rec) + ' ' + esc(t.unite) + '. Score = résultat ÷ record, plafonné à ' + virg(D.PLAFOND_SCORE) + '.' : 'Premier essai sur 30 jours : il devient ton record (score 1).') +
      (duel.jokers[p] ? ' Bonus d’avance : +' + virg(D.BONUS_PHYSIQUE * duel.jokers[p]) + '.' : '') + '</p>' +
      '<label class="check" style="justify-content:center"><input type="checkbox" data-a="variante" ' + (J.variante ? 'checked' : '') + '> Variante si fatigue ou blessure</label>' +
      '<button type="button" class="main" data-a="partez">Partez !</button></div>';
    return;
  }
  if (J.phase === "saisie"){
    el.innerHTML = tete + '<div class="dcard"><label class="l" for="res">Combien de ' + esc(t.unite) + ' ?</label><input id="res" type="number" inputmode="numeric" min="0" step="1" style="font-size:28px;text-align:center;margin:8px 0">' +
      '<button type="button" class="main" data-a="valider">Valider</button></div>';
    setTimeout(() => $("res")?.focus(), 50);
  }
}
function partez(){
  const p = duel.ordre[duel.tour], J = duel.j[p], df = R.defi(duel.defi), el = $("duelBody");
  J.phase = "compte"; let n = 3;
  const tete = '<div class="qhead"><span style="color:' + col(p) + ';font-weight:700">' + esc(p) + ' · ' + esc(TD.defis[df.id].nom) + '</span></div>';
  const montre = () => el.innerHTML = tete + '<div class="dcard"><div class="compte" key="' + n + '">' + n + '</div></div>';
  montre();
  tick = setInterval(() => { n--; if (n > 0) return montre(); stopTick(); go(); }, 1000);
  function go(){
    J.phase = "go";
    if (df.mode === "compte"){
      el.innerHTML = tete + '<div class="dcard"><div class="chrono" id="chrono">' + df.duree + '</div><p>' + esc(texteDefi(df.id, J.variante)) + '</p><button type="button" data-a="finTot" style="width:100%">Fini plus tôt</button></div>';
      lancerMinuteur(df.duree, r => { const c = $("chrono"); if (c) c.textContent = Math.ceil(r / 1000); }, () => { J.phase = "saisie"; snap(); renderDuel(); });
    } else if (df.mode === "tenir"){
      const t0 = Date.now();
      el.innerHTML = tete + '<div class="dcard"><div class="chrono" id="chrono">0</div><p>' + esc(texteDefi(df.id, J.variante)) + '</p><button type="button" class="main" data-a="stop" style="min-height:90px;font-size:24px">Stop</button></div>';
      J.t0 = t0;
      lancerMinuteur(df.max, r => { const c = $("chrono"); if (c) c.textContent = Math.floor((df.max * 1000 - r) / 1000); }, () => finEssai(df.max));
    } else {
      J.mots = 0; const liste = R.melanger(TD.mots); let k = 0;
      const mot = () => $("mot").textContent = liste[k++ % liste.length];
      el.innerHTML = tete + '<div class="dcard"><div class="chrono" id="chrono" style="font-size:48px">' + df.duree + '</div><p class="small">' + (J.variante ? "Mime" : "Dessine") + ' sans parler :</p><div class="mot" id="mot"></div>' +
        '<p>Devinés : <b id="nbMots">0</b></p><div class="row"><button type="button" data-a="passer">Passer</button><button type="button" class="main" data-a="devine" style="margin-top:0">Deviné</button></div></div>';
      mot(); motSuivant = mot;
      lancerMinuteur(df.duree, r => { const c = $("chrono"); if (c) c.textContent = Math.ceil(r / 1000); }, () => finEssai(J.mots));
    }
    snap();
  }
}
function finEssai(resultat){
  stopTick();
  const p = duel.ordre[duel.tour], J = duel.j[p];
  J.cle = R.cleRecord(duel.defi, J.variante);
  J.resultat = Math.max(0, Math.floor(+resultat || 0));
  J.record = R.recordAvant(R.essais(duels), p, J.cle, new Date());
  J.score = R.scorePhysique(J.resultat, J.record, duel.jokers[p]);
  J.phase = "fini"; motSuivant = null;
  finTour();
}

// ---------- révélation ----------
function renderRevele(el){
  el.innerHTML = '<div class="dcard"><p class="small">' + esc(duel.enjeu) + ' · ' + esc(nomSk(duel.skill)) + '</p><p class="big">Les deux ont joué</p><p>Mettez-vous côte à côte.</p>' +
    '<div class="vs">' + R.JOUEURS.map(p => '<div style="--c:' + col(p) + '"><b>' + esc(p) + '</b><span class="score">?</span></div>').join("") + '</div>' +
    '<button type="button" class="main" data-a="reveler">Révéler les scores</button></div>';
}
function reveler(){
  const el = $("duelBody"); let n = 3;
  const montre = () => el.innerHTML = '<div class="dcard"><div class="compte">' + n + '</div></div>';
  if (reduit()) n = 1;
  montre();
  tick = setInterval(() => { n--; if (n > 0) return montre(); stopTick(); duel.etape = "resultat"; decider(); snap(); renderDuel(true); }, 900);
}
function decider(){
  if (duel.gagnant) return;
  const [a, b] = R.JOUEURS, v = R.vainqueur(duel.j[a].score, duel.j[b].score);
  if (v >= 0) conclure(R.JOUEURS[v], "score");
}
function conclure(g, methode){
  duel.gagnant = g; duel.perdant = autreJ(g); duel.methode = methode;
  enregistrer();
}
async function enregistrer(){
  if (duel.enregistre || !db) return;
  duel.enregistre = true;
  const doc = {enjeu: duel.enjeu, skill: duel.skill, type: duel.type, defi: duel.defi || null, ordre: duel.ordre, gagnant: duel.gagnant, perdant: duel.perdant, methode: duel.methode,
    date: new Date().toISOString(), compte: myId || null, version: VERSION, departage: duel.dep ? {question: duel.dep.q || null, estimations: duel.dep.est || {}, reponse: duel.dep.reponse ?? null} : null,
    joueurs: Object.fromEntries(R.JOUEURS.map(p => { const J = duel.j[p]; return [p, duel.type === "savoir"
      ? {niveau: duel.niv[p], jokers: duel.jokers[p], jokers_utilises: J.jokersUtilises, questions: J.qs, foireuses: J.foireuses, bonnes: J.bonnes, posees: J.posees, score: J.score, score_txt: scoreTxt(p)}
      : {niveau: duel.niv[p], jokers: duel.jokers[p], variante: !!J.variante, cle: J.cle, resultat: J.resultat, record: J.record, score: J.score, score_txt: scoreTxt(p)}]; }))};
  duel.doc = doc;
  try { await db.collection("duels").add(doc); }
  catch (e) { duel.enregistre = false; toast("Duel non enregistré (" + (e?.code || "erreur") + ")."); }
  snap();
}
function renderResultat(el, anim){
  const [a, b] = R.JOUEURS, g = duel.gagnant;
  const carte = p => '<div style="--c:' + col(p) + '" class="' + (g === p ? 'gagne' : '') + '"><b>' + esc(p) + '</b><span class="score ' + (anim ? 'pop' : '') + '">' + esc(scoreTxt(p)) + '</span><span class="small">' + esc(detailTxt(p)) + '</span></div>';
  let bas = '';
  if (!g) bas = '<p class="big">Égalité !</p><p>Une question d’estimation départage : le plus proche gagne.</p><button type="button" class="main" data-a="departage">Question d’estimation</button>';
  else {
    const sans = duels.filter(d => !duel.doc || d.date !== duel.doc.date), avec = duel.doc ? sans.concat([duel.doc]) : sans;
    const nouveauVeto = R.vetos(avec, vetosDocs, duel.perdant).gagnes > R.vetos(sans, vetosDocs, duel.perdant).gagnes;
    const dep = duel.dep && duel.dep.q ? (() => { const q = qParId(duel.dep.q); return '<p class="small">' + esc(q?.question || "") + '<br>Réponse : <b>' + esc(String(duel.dep.reponse)) + '</b> · ' + R.JOUEURS.map(p => esc(p) + ' : ' + esc(String(duel.dep.est[p]))).join(" · ") + '</p>'; })() : '';
    bas = '<p class="big pop">Victoire de ' + esc(g) + '</p><p>' + esc(g) + ' remporte l’enjeu « ' + esc(duel.enjeu) + ' ».' + (duel.methode === "estimation" ? " Départagé à l’estimation." : duel.methode === "pile" ? " Départagé à pile ou face." : "") + '</p>' + dep +
      (nouveauVeto ? '<p class="status ok">' + esc(duel.perdant) + ' perd 3 duels de suite : ' + esc(duel.perdant) + ' gagne un veto sur un prochain enjeu.</p>' : '') +
      '<p class="small">' + (duel.enregistre ? 'Duel enregistré.' : 'Enregistrement…') + '</p><button type="button" class="main" data-a="nouveau">Nouveau duel</button>';
  }
  el.innerHTML = '<div class="dcard"><p class="small">' + esc(duel.enjeu) + ' · ' + esc(nomSk(duel.skill)) + (duel.defi ? ' · ' + esc(TD.defis[duel.defi].nom) : '') + '</p><div class="vs">' + carte(a) + carte(b) + '</div>' + bas + '</div>';
}

// ---------- départage ----------
function lancerDepartage(){
  const q = R.tirer(R.estimations(questions, duel.skill));
  if (!q){ conclure(R.tirer(R.JOUEURS), "pile"); duel.dep = {q: null}; snap(); return renderDuel(true); }
  duel.dep = {q: q.id, reponse: +q.reponse, est: {}, tour: 0};
  duel.etape = "dep_passe"; snap(); renderDuel();
}
function renderDepartage(el){
  const p = duel.ordre[duel.dep.tour], q = qParId(duel.dep.q);
  if (duel.etape === "dep_passe"){
    el.innerHTML = '<div class="dcard"><p class="small">Départage</p><p class="big">' + esc(p) + '</p><p>Donne le téléphone à ' + esc(p) + '. ' + esc(autreJ(p)) + ' ne regarde pas.</p><button type="button" class="main" data-a="depGo" style="background:' + col(p) + ';border-color:' + col(p) + '">Je suis ' + esc(p) + '</button></div>';
    return;
  }
  el.innerHTML = '<div class="dcard"><p class="small">' + esc(p) + ' · le plus proche gagne</p><p class="q" style="text-align:center">' + esc(q?.question || "") + '</p>' +
    '<input id="estim" type="number" inputmode="decimal" style="font-size:28px;text-align:center"><button type="button" class="main" data-a="estimer">Valider</button></div>';
  setTimeout(() => $("estim")?.focus(), 50);
}
function estimer(){
  const v = Number(String($("estim")?.value || "").replace(",", "."));
  if (!isFinite(v) || $("estim").value === "") return toast("Entre un nombre.");
  const p = duel.ordre[duel.dep.tour]; duel.dep.est[p] = v;
  if (duel.dep.tour === 0){ duel.dep.tour = 1; duel.etape = "dep_passe"; snap(); return renderDuel(); }
  const [a, b] = R.JOUEURS, w = R.departage(duel.dep.est[a], duel.dep.est[b], duel.dep.reponse);
  duel.etape = "resultat";
  conclure(w >= 0 ? R.JOUEURS[w] : R.tirer(R.JOUEURS), w >= 0 ? "estimation" : "pile");
  snap(); renderDuel(true);
}

// ---------- banque de questions : l'appli prépare la demande, Claude cherche, on colle la réponse ----------
let lotQ = null;
function preparerLot(){
  const recent = new Date(Date.now() - D.RECENT_JOURS * 864e5), deja = {}, vus = {}, items = [];
  questions.forEach(q => { if (q.origine?.note){ const k = q.origine.joueur + "|" + q.skill + "|" + norm(q.origine.note); deja[k] = (deja[k] || 0) + 1; } });
  rows.filter(a => a.etat !== "supprimee" && R.skill(a.skill)?.type === "savoir" && norm(a.note).length >= 3 && new Date(a.date) >= recent)
    .sort((x, y) => String(y.date).localeCompare(String(x.date)))
    .forEach(a => { const k = a.joueur + "|" + a.skill + "|" + norm(a.note); if (vus[k] || (deja[k] || 0) >= 4) return; vus[k] = 1;
      items.push({skill: a.skill, titre: a.note.trim(), sujet: TD.objet[a.skill](a.note.trim()), nq: 4, ne: 1, origine: {joueur: a.joueur, activite: a.id, note: a.note.trim().slice(0, 100), date: a.date}}); });
  R.SKILLS.filter(s => s.type === "savoir").forEach(s => {
    const n = questions.filter(q => q.skill === s.id && !q.origine && R.estQcm(q)).length;
    if (n < 20) items.push({skill: s.id, titre: "Général : " + nomSk(s.id), sujet: TD.sujets[s.id], nq: 6, ne: 1, origine: null});
  });
  return items.slice(0, 5);
}
function demandeQuestions(lot){
  const deja = questions.filter(q => !q.retiree && lot.some(x => !x.origine && x.skill === q.skill) && !q.origine).map(q => "- " + q.question);
  return "Prépare des questions de quiz en français pour un petit jeu à deux. Utilise la recherche web.\n\nSujets :\n" +
    lot.map((x, i) => (i + 1) + ". " + x.sujet + " → " + x.nq + " questions à choix multiples et " + x.ne + " question d'estimation (réponse = un nombre).").join("\n") +
    "\n\nRègles :\n- Vérifie chaque réponse sur le web et donne l'URL https de la page qui la confirme. Sans confirmation, n'écris pas la question.\n" +
    "- Choix multiples : 4 choix de moins de 80 caractères, une seule bonne réponse, les autres plausibles, jamais « toutes ces réponses ».\n" +
    "- Mélange les difficultés : 1 facile, 2 moyen, 3 difficile.\n- Si un titre est ambigu ou introuvable, mets \"ambigu\": true et aucune question pour ce sujet.\n" +
    (deja.length ? "\nDéjà posées, à ne pas refaire :\n" + deja.join("\n") + "\n" : "") +
    "\nRéponds uniquement avec ce JSON, dans un bloc de code :\n" +
    '{"sujets":[{"n":1,"ambigu":false,"questions":[{"type":"qcm","question":"…","choix":["…","…","…","…"],"bonne":2,"difficulte":1,"source":{"titre":"…","url":"https://…"}},{"type":"estimation","question":"…","reponse":1954,"difficulte":2,"source":{"titre":"…","url":"https://…"}}]}]}\n("bonne" = position de la bonne réponse, de 0 à 3)';
}
function lireReponse(t){
  const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b <= a) return null;
  try { const o = JSON.parse(t.slice(a, b + 1)); return Array.isArray(o.sujets) ? o.sujets : null; } catch { return null; }
}
function ouvrirQuestions(){
  try { lotQ = JSON.parse(localStorage.getItem("sl_lot")); } catch { lotQ = null; }
  const enAttente = Array.isArray(lotQ) && lotQ.length > 0;
  if (!enAttente) lotQ = preparerLot();
  $("qBody").innerHTML = '<h2>Nouvelles questions</h2>' + (!lotQ.length ? '<p>La banque est à jour pour vos activités récentes. Note un livre, un plat ou un film avec son titre, puis reviens.</p>' :
    '<p class="mute">L’appli prépare la demande, Claude trouve les questions avec leurs sources.</p><ol class="etapes"><li><b>Copie la demande</b> pour : ' + lotQ.map(x => esc(x.titre)).join(", ") + '.<button type="button" id="qCopier" class="main">Copier la demande</button></li>' +
    '<li><b>Colle-la dans Claude</b>, puis copie sa réponse.</li>' +
    '<li><b>Colle la réponse ici.</b><textarea id="qTexte" rows="5" placeholder="{&quot;sujets&quot;: …" aria-label="Réponse de Claude"></textarea><button type="button" id="qAjouter" class="main">Ajouter à la banque</button></li></ol>' +
    (enAttente ? '<button type="button" id="qRefaire" style="width:100%">Préparer une autre demande</button>' : '')) +
    '<div class="status" id="qStatut" hidden></div>';
  $("qSheet").hidden = false;
}
async function ajouterQuestions(){
  const sujets = lireReponse($("qTexte").value); if (!sujets) return status($("qStatut"), "Réponse illisible : colle tout le JSON, de la première à la dernière accolade.", "bad");
  const textes = {}; questions.forEach(q => textes[norm(q.question)] = 1);
  let ajout = 0, rejet = 0; const ambigus = [];
  for (const s of sujets){
    const it = lotQ[Number(s?.n) - 1]; if (!it) continue;
    if (s.ambigu){ ambigus.push(it.titre); continue; }
    for (const g of (Array.isArray(s.questions) ? s.questions : [])){
      const q = {type: g?.type === "estimation" ? "estimation" : "qcm", question: String(g?.question || "").trim(), skill: it.skill, difficulte: Math.round(+g?.difficulte || 2),
        source: {titre: String(g?.source?.titre || "").slice(0, 160), url: String(g?.source?.url || "").slice(0, 500)}};
      if (q.type === "estimation") q.reponse = g?.reponse === null || g?.reponse === undefined ? NaN : Number(g.reponse);
      else { q.choix = Array.isArray(g?.choix) ? g.choix.map(c => String(c).trim()) : []; q.bonne = Number(g?.bonne); }
      if (!R.questionValide(q) || textes[norm(q.question)]){ rejet++; continue; }
      textes[norm(q.question)] = 1;
      await db.collection("questions").add({...q, origine: it.origine, retiree: false, cree_le: new Date().toISOString(), cree_par: myId, version: VERSION}); ajout++;
    }
  }
  const pl = (n, t) => n + " " + t + (n > 1 ? "s" : "");
  status($("qStatut"), pl(ajout, "question") + (ajout > 1 ? " ajoutées" : " ajoutée") + (rejet ? ", " + pl(rejet, "écartée") + " (doublon, sans source ou incomplète)" : "") + "." +
    (ambigus.length ? " À préciser dans le Journal (auteur ou année) : " + ambigus.join(", ") + "." : ""), ajout ? "ok" : "bad");
  if (ajout){ localStorage.removeItem("sl_lot"); $("qTexte").value = ""; $("qAjouter").disabled = true; }
}
$("qSheet").addEventListener("click", async e => {
  if (e.target === $("qSheet") || e.target.id === "qFermer") return $("qSheet").hidden = true;
  if (e.target.id === "qCopier"){
    localStorage.setItem("sl_lot", JSON.stringify(lotQ));
    try { await navigator.clipboard.writeText(demandeQuestions(lotQ)); status($("qStatut"), "Demande copiée. Tu peux fermer l’appli, elle attendra ta réponse.", "ok"); }
    catch { status($("qStatut"), "Copie refusée par le téléphone.", "bad"); }
  }
  if (e.target.id === "qAjouter") ajouterQuestions();
  if (e.target.id === "qRefaire"){ localStorage.removeItem("sl_lot"); ouvrirQuestions(); }
});

// ---------- actions ----------
$("duelBody").addEventListener("click", async e => {
  const b = e.target.closest("button, input[type=checkbox]"); if (!b || b.disabled) return;
  if (b.dataset.enjeu){ duel.enjeu = b.dataset.enjeu; renderDuel(); snap(); return; }
  if (b.dataset.rep !== undefined) return repondre(+b.dataset.rep);
  if (b.dataset.veto){
    const p = b.dataset.veto, enj = duel.enjeu;
    try { await db.collection("vetos").add({joueur: p, enjeu: enj, date: new Date().toISOString(), compte: myId || null}); toast(p + " utilise son veto : « " + enj + " » est refusé."); duel.enjeu = ""; renderDuel(); snap(); }
    catch (er) { toast("Veto non enregistré (" + (er?.code || "erreur") + ")."); }
    return;
  }
  const a = b.dataset.a, p = duel?.ordre?.[duel.tour], J = p && duel.j?.[p];
  if (a === "tirer") return lancerTirage();
  if (a === "retirer") return lancerTirage();
  if (a === "annuler" || a === "nouveau") return nouveauDuel();
  if (a === "go"){ duel.etape = "passe"; duel.tour = 0; snap(); return renderDuel(); }
  if (a === "commencer"){ duel.etape = "jeu"; snap(); return renderDuel(); }
  if (a === "joker") return utiliserJoker();
  if (a === "foireuse") return remplacer(false);
  if (a === "variante"){ J.variante = b.checked; snap(); return renderDuel(); }
  if (a === "partez") return partez();
  if (a === "finTot"){ stopTick(); J.phase = "saisie"; snap(); return renderDuel(); }
  if (a === "stop") return finEssai((Date.now() - J.t0) / 1000);
  if (a === "devine" || a === "passer"){ if (a === "devine"){ J.mots++; $("nbMots").textContent = J.mots; } motSuivant?.(); return; }
  if (a === "valider"){ const v = Number($("res")?.value); if (!$("res")?.value || !isFinite(v) || v < 0 || v > 1000) return toast("Entre ton résultat (nombre entier)."); return finEssai(v); }
  if (a === "reveler") return reveler();
  if (a === "departage") return lancerDepartage();
  if (a === "depGo"){ duel.etape = "dep_saisie"; snap(); return renderDuel(); }
  if (a === "estimer") return estimer();
  if (a === "gen") return ouvrirQuestions();
});
$("duelBody").addEventListener("input", e => {
  if (e.target.id === "enjeuLibre"){
    duel.enjeu = e.target.value.trim().slice(0, 80);
    document.querySelectorAll("#duelBody [data-enjeu]").forEach(x => x.setAttribute("aria-pressed", x.dataset.enjeu === duel.enjeu));
    const t = document.querySelector('#duelBody [data-a="tirer"]'); if (t) t.disabled = !duel.enjeu || !loaded || !db;
    document.querySelectorAll("#duelBody [data-veto]").forEach(x => x.disabled = !duel.enjeu);
    snap();
  }
});
$("duelBody").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  if (e.target.id === "res") document.querySelector('#duelBody [data-a="valider"]')?.click();
  if (e.target.id === "estim") document.querySelector('#duelBody [data-a="estimer"]')?.click();
});

function render(){
  if (tab === "fiches") renderFiches();
  if (tab === "histo") renderHisto();
  if (tab === "defis") renderDefis();
  signalDefis();
  if (tab === "noter") refreshForm($("fNew"), draft, false);
  if (tab === "duel" && (!duel || duel.etape === "accueil")) renderDuel();
}

// ===================== DÉFIS : boss de la semaine et provocation =====================
const bossDe = b => T.boss[((b.numero % T.boss.length) + T.boss.length) % T.boss.length];
const provocOuverte = () => provocs.find(p => ["proposee", "encours"].includes(R.etatProvocation(p, new Date())));
let provSkill = null;
function dureeTxt(ms){ const m = Math.max(0, Math.ceil(ms / 6e4)), j = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return m > 2880 ? j + " j " + h + " h" : h ? h + " h " + (m % 60) + " min" : m + " min"; }
function quantiteTxt(sk, n){ const u = R.skill(sk).unite; return nf(n) + " " + (n <= 1 ? { films: "film", pages: "page", minutes: "minute" }[u] || u : u); }
function signalDefis(){ const p = provocOuverte(); $("ndefis").hidden = !(p && p.etat === "proposee" && p.contre === player); }
function bossHtml(){
  const now = new Date(), b = R.boss(rows, semaines, now), th = bossDe(b), fin = R.debutSemaine(new Date(+b.debut + 8 * 864e5));
  return '<section class="dcard boss' + (b.vaincu ? ' vaincu' : '') + '"><p class="small">Boss de la semaine</p><h2>' + esc(th.nom) + '</h2>' +
    '<svg class="bossfig" viewBox="0 0 200 172" role="img" aria-label="' + esc(th.nom) + '">' + th.svg + '</svg>' +
    (b.pause ? '<p>Semaine en pause : pas de combat, et elle ne comptera pas dans la force des prochains boss.</p>' :
      '<p class="mute">' + esc(th.histoire) + '</p>' +
      '<div class="pv" role="img" aria-label="' + nf(b.reste) + ' points de vie restants sur ' + nf(b.pv) + '"><i style="width:' + (b.reste / b.pv * 100).toFixed(1) + '%"></i></div>' +
      '<p class="pvtxt"><b>' + (b.vaincu ? 'Vaincu !' : nf(b.reste) + ' PV') + '</b> <span class="small">sur ' + nf(b.pv) + (b.vaincu ? '' : ' · encore ' + dureeTxt(fin - now)) + '</span></p>' +
      '<div class="vs">' + R.JOUEURS.map(p => '<div style="--c:' + col(p) + '"><b>' + esc(p) + '</b>' + nf(b.degats[p]) + ' dégâts</div>').join("") + '</div>' +
      '<div class="field recomp"><label class="l" for="recomp">' + (b.vaincu ? 'Votre récompense' : 'Récompense commune si vous gagnez') + '</label><div class="row"><input type="text" id="recomp" maxlength="80" value="' + esc(b.recompense) + '" placeholder="Resto, ciné…"><button type="button" data-d="recomp">OK</button></div></div>' +
      '<p class="small">Chaque XP que vous notez lui enlève un point de vie. S’il survit dimanche soir, aucune punition.</p>') +
    '<button type="button" data-d="pause" style="width:100%">' + (b.pause ? 'Reprendre le combat' : 'Mettre cette semaine en pause') + '</button></section>';
}
function histoBossHtml(){
  const hist = R.historiqueBoss(rows, semaines, new Date(), 6);
  return (hist.length ? '<h2>Boss précédents</h2><div class="duels">' + hist.map(h => '<div class="ligne"><span>Semaine du ' + h.debut.toLocaleDateString("fr-FR", {timeZone:"Europe/Paris", day:"numeric", month:"long"}) + '<br>' + esc(bossDe(h).nom) + (h.vaincu && h.recompense ? ' · ' + esc(h.recompense) : '') + '</span><b>' + (h.pause ? 'Pause' : h.vaincu ? 'Vaincu' : 'Échappé') + '</b></div>').join("") + '</div>' : '');
}
function provocHtml(){
  const now = new Date(), p = provocOuverte(), X = R.PROVOC.XP;
  let h = '<section class="dcard"><p class="small">Provocation de 48 h</p>';
  if (p && p.etat === "proposee"){
    h += '<h2>' + esc(p.par) + ' provoque ' + esc(p.contre) + '</h2><p>Qui fera le plus de ' + esc(R.skill(p.skill).unite) + ' en <b>' + esc(nomSk(p.skill)) + '</b> ?</p>' +
      (player === p.contre ? '<div class="row"><button type="button" data-d="refuser">Refuser</button><button type="button" class="main" style="margin-top:0" data-d="accepter">Accepter</button></div><p class="small">Les 48 h démarrent dès que tu acceptes. Refuser ne coûte rien.</p>'
        : '<p class="mute">En attente de la réponse de ' + esc(p.contre) + '.</p>' + (player === p.par ? '<button type="button" data-d="annulerP" style="width:100%">Retirer la provocation</button>' : ''));
  } else if (p){
    const s = R.scoresProvocation(p, rows);
    h += '<h2>' + esc(nomSk(p.skill)) + '</h2><p>Encore <b>' + dureeTxt(new Date(p.fin) - now) + '</b></p><div class="vs">' + R.JOUEURS.map(j => '<div style="--c:' + col(j) + '" class="' + (s.gagnant === j ? 'gagne' : '') + '"><b>' + esc(j) + '</b>' + esc(quantiteTxt(p.skill, s.scores[j])) + '</div>').join("") + '</div>' +
      '<button type="button" class="main" data-d="noterP">Noter en ' + esc(nomSk(p.skill)) + '</button>';
  } else {
    const fin = provocs.filter(x => R.etatProvocation(x, now) === "finie").sort((a, b) => String(b.fin).localeCompare(String(a.fin)))[0];
    if (fin){ const s = R.scoresProvocation(fin, rows);
      h += '<div class="status">Dernière : ' + esc(nomSk(fin.skill)) + ', ' + R.JOUEURS.map(j => esc(j) + ' ' + nf(s.scores[j])).join(" – ") + '. ' + (s.gagnant ? 'Trophée pour <b>' + esc(s.gagnant) + '</b>.' : 'Égalité, pas de trophée.') + '</div>'; }
    if (!player) h += '<p>Choisis d’abord le joueur, en haut à droite.</p>';
    else {
      const autre = autreJ(player), raison = provSkill ? R.refusProvocation(provocs, provSkill, now) : null;
      h += '<h2>Provoquer ' + esc(autre) + '</h2><p>Qui en fera le plus en 48 h ? ' + X + ' XP pour chacun dès la première activité notée, et un trophée au gagnant.</p>' +
        '<div class="chips">' + R.SKILLS.map(s => { const pris = !!R.refusProvocation(provocs, s.id, now); return '<button type="button" data-ps="' + s.id + '" aria-pressed="' + (provSkill === s.id) + '" ' + (pris ? 'disabled' : '') + '>' + esc(nomSk(s.id)) + '</button>'; }).join("") + '</div>' +
        '<button type="button" class="main" data-d="provoquer" ' + (!provSkill || raison ? 'disabled' : '') + '>Provoquer ' + esc(autre) + '</button><p class="small">Un même skill sert une fois par semaine au plus.</p>';
    }
  }
  return h + '</section>';
}
function renderDefis(){
  if ($("defisBody").contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;   // ne pas couper une saisie
  $("defisBody").innerHTML = loaded ? '<div class="duoD">' + '<div>' + bossHtml() + '</div><div>' + provocHtml() + histoBossHtml() + '</div></div>' : '<p class="mute">Chargement…</p>';
}
$("defisBody").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.ps){ provSkill = b.dataset.ps; return renderDefis(); }
  const a = b.dataset.d, p = provocOuverte(), now = new Date(), cle = R.cleSemaine(now), sem = semaines[cle] || {};
  try {
    if (a === "recomp"){ const v = $("recomp").value.trim().slice(0, 80); $("recomp").blur(); await db.doc("boss/" + cle).set({...sem, recompense: v}); toast(v ? "Récompense choisie : " + v : "Récompense retirée."); }
    if (a === "pause") await db.doc("boss/" + cle).set({...sem, pause: !sem.pause});
    if (a === "provoquer" && player && !R.refusProvocation(provocs, provSkill, now)){
      await db.collection("provocations").add({par: player, contre: autreJ(player), skill: provSkill, etat: "proposee", cree_le: now.toISOString()}); provSkill = null; toast("Provocation lancée !"); }
    if (a === "accepter" && p){ await db.doc("provocations/" + p.id).update({etat: "acceptee", debut: now.toISOString(), fin: new Date(+now + R.PROVOC.HEURES * 36e5).toISOString()}); toast("C’est parti pour 48 h."); }
    if (a === "refuser" && p) await db.doc("provocations/" + p.id).update({etat: "refusee"});
    if (a === "annulerP" && p) await db.doc("provocations/" + p.id).update({etat: "annulee"});
    if (a === "noterP" && p){ draft.skill = p.skill; draft.q = ""; renderForm($("fNew"), draft, false); setTab("noter"); }
  } catch (er) { toast("Non enregistré (" + (er?.code || "erreur") + ")."); }
});
setInterval(() => { if (tab === "defis" && !document.hidden) renderDefis(); }, 30000);

// ---------- export ----------
const exportText = () => JSON.stringify({
  jeu: T.titre, exporte_le: new Date().toISOString(), version: VERSION,
  bilan: Object.fromEntries(R.JOUEURS.map(p => { const b = R.bilan(avecBonus(), p); return [p, {xp_total: b.total, niveau_personnage: b.perso.niveau, skills: Object.fromEntries(R.SKILLS.map(s => [s.id, {xp: b.skills[s.id].xp, niveau: b.skills[s.id].niveau}]))}]; })),
  donnees: DONNEES.tout()
}, null, 2);
$("dl").addEventListener("click", async () => {
  if (!loaded) return status($("xStatus"), "Les données ne sont pas encore chargées.", "bad");
  const nom = "skillife-" + R.jourParis(new Date()) + ".json", f = new File([exportText()], nom, {type: "application/json"});
  try {
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({files: [f]})) await navigator.share({files: [f]});
    else { const l = document.createElement("a"); l.href = URL.createObjectURL(f); l.download = nom; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); }
    status($("xStatus"), "Sauvegarde prête (" + rows.length + " activités).", "ok");
  } catch (e) { if (e?.name !== "AbortError") status($("xStatus"), "Export impossible sur ce téléphone.", "bad"); }
});
$("quitter").addEventListener("click", e => {
  const b = e.currentTarget; if (!b.dataset.arm){ b.dataset.arm = "1"; b.textContent = etatSync.attente ? "Des notes non envoyées seront perdues. Confirmer" : "Confirmer la déconnexion"; return; }
  DONNEES.quitter();
});

// ---------- téléphone → joueur ----------
async function lier(p){ try { await db.doc("comptes/" + myId).set({joueur: p, date: new Date().toISOString()}); setPlayer(p); } catch (e) { toast("Choix non enregistré (" + (e?.code || "erreur") + ")."); } }
$("bindPell").addEventListener("click", () => lier("Pell"));
$("bindSayce").addEventListener("click", () => lier("Sayce"));

// ---------- entrée dans la partie ----------
async function ecranEntree(){
  $("entree").hidden = false; $("jeu").hidden = true;
  $("astuce").hidden = navigator.standalone !== false;   // Safari iPhone, pas encore installée
  const dire = (t, k) => status($("eStatut"), t, k);
  let creee;
  try { creee = await DONNEES.partieCreee(); }
  catch (e) { dire(e.code === "hors_ligne" ? "Pas de réseau. Il en faut une fois, pour rejoindre la partie." : "Le serveur du jeu ne répond pas. L’appli doit être déployée (voir LISEZMOI).", "bad"); $("eRetry").hidden = false; return; }
  $("eRetry").hidden = true; $("eStatut").hidden = true; $("eForm").hidden = false;
  $("eTitre").textContent = creee ? "Rejoindre la partie" : "Créer la partie";
  $("eAide").textContent = creee ? "Entre le code choisi à la création." : "Choisis un code à deux, 8 caractères au moins. Il sera demandé une fois sur chaque téléphone.";
  $("eReprise").hidden = $("eNote").hidden = creee; $("eOk").textContent = creee ? "Rejoindre" : "Créer la partie";
  $("eForm").onsubmit = async ev => {
    ev.preventDefault(); $("eOk").disabled = true;
    try { await DONNEES.entrer({code: $("eCode").value, creer: !creee, reprendre: $("eRep").checked}); location.reload(); }
    catch (e) {
      dire({mauvais_code: "Ce n’est pas le bon code.", code_court: "Il faut 8 caractères au moins.", trop_essais: "Trop d’essais. Réessaie dans 15 minutes.", hors_ligne: "Pas de réseau."}[e.code] || "Impossible d’entrer (" + e.code + ").", "bad");
      if (e.code === "deja_creee" || e.code === "pas_de_partie") ecranEntree();
      $("eOk").disabled = false;
    }
  };
}
$("eRetry").addEventListener("click", ecranEntree);

// ---------- démarrage ----------
let etatSync = {attente: 0};
function demarrer(){
  let data = null; try { data = JSON.parse(localStorage.getItem("sl_ecran")); } catch {}
  $("jeu").hidden = false;
  document.querySelectorAll("nav [data-tab]").forEach(b => b.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + T.onglets[b.dataset.tab] + '</svg>'));
  db = DONNEES.db; myId = DONNEES.appareil;
  const t0 = DONNEES.tout(), liste = o => Object.entries(o).map(([id, d]) => ({id, ...d}));
  rows = liste(t0.activites); questions = liste(t0.questions); duels = liste(t0.duels); vetosDocs = liste(t0.vetos); provocs = liste(t0.provocations);
  profils = t0.profils; visuels = t0.visuels; semaines = t0.boss;
  if (data?.draft) draft = {...draft, ...data.draft};
  if (data?.duel?.etape && Date.now() - data.quand < 2 * 36e5 && questions.length) duel = data.duel;   // un duel abandonné depuis 2 h est oublié
  setPlayer(data?.player || null);
  setTab(duel && duel.etape !== "accueil" ? "duel" : data?.tab || "noter");
  const suivre = (c, f) => db.collection(c).onSnapshot(s => { f(s.docs.map(d => ({id: d.id, ...d.data()})), s); render(); });
  const dico = l => Object.fromEntries(l.map(({id, ...d}) => [id, d]));
  suivre("activites", (l, s) => { rows = l; loaded = !s.metadata.fromCache; });
  suivre("visuels", l => { visuels = dico(l); if (!$("imgSheet").hidden) renderImages(); });
  suivre("profils", l => { profils = dico(l); if (!$("persoSheet").hidden && persoP) renderPerso(); });
  suivre("questions", l => questions = l); suivre("duels", l => duels = l); suivre("vetos", l => vetosDocs = l);
  suivre("provocations", l => provocs = l); suivre("boss", l => semaines = dico(l));
  db.doc("comptes/" + myId).onSnapshot(s => {
    if (s.metadata.fromCache) return;
    linked = s.exists ? s.data().joueur : null; $("choixJoueur").hidden = !!linked;
    if (linked && !player) setPlayer(linked);
    render();
  });
  DONNEES.surEtat(e => { etatSync = e; const el = $("dbStatus"), n = e.attente;
    if (e.enLigne === false) status(el, "Hors ligne." + (n ? " " + n + (n > 1 ? " changements partiront" : " changement partira") + " au retour du réseau." : ""));
    else if (e.enLigne === null && !loaded) status(el, "Chargement de la partie…"); else el.hidden = true; });
  DONNEES.demarrer();
}
DONNEES.connecte() ? demarrer() : ecranEntree();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
