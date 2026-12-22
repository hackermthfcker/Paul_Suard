// RÈGLES : fonctions pures, sans page ni base. Testées par tests/regles.test.cjs
var REGLES = (function(){
  // Barème : xp gagnés pour "par" unités. ~10 XP par minute d'effort.
  var SKILLS = [
    {id:"lecteur",    type:"savoir",   xp:20,  par:1,    unite:"pages",   max:2000},
    {id:"cuisinier",  type:"savoir",   xp:10,  par:1,    unite:"minutes", max:600},
    {id:"curieux",    type:"savoir",   xp:10,  par:1,    unite:"minutes", max:600},
    {id:"cinephile",  type:"savoir",   xp:600, par:1,    unite:"films",   max:5},
    {id:"polyglotte", type:"savoir",   xp:10,  par:1,    unite:"minutes", max:600},
    {id:"sportif",    type:"physique", xp:10,  par:1,    unite:"minutes", max:600},
    {id:"marcheur",   type:"physique", xp:100, par:1000, unite:"pas",     max:80000},
    {id:"artiste",    type:"physique", xp:50,  par:1,    unite:"minutes", max:600}   // demandé par Pell : 50 XP/min
  ];
  var BONUS_LIVRE_PAR_PAGE = 2, MAX_PAGES_LIVRE = 5000, NIVEAU_MAX = 200, PALIER = 10;
  var JOUEURS = ["Pell","Sayce"];
  function skill(id){ for (var i=0;i<SKILLS.length;i++) if (SKILLS[i].id===id) return SKILLS[i]; return null; }
  function xpPourNiveau(n){ return 10*n*(n-1); }
  function niveau(xp){
    xp = Math.max(0, Math.floor(+xp||0));
    var n = Math.floor((1+Math.sqrt(1+0.4*xp))/2);
    while (xpPourNiveau(n+1) <= xp) n++;
    while (n>1 && xpPourNiveau(n) > xp) n--;
    return Math.max(1, Math.min(NIVEAU_MAX, n));
  }
  function progression(xp){
    var n = niveau(xp), bas = xpPourNiveau(n), haut = n>=NIVEAU_MAX ? null : xpPourNiveau(n+1);
    return {niveau:n, xp:xp, bas:bas, haut:haut, pct: haut===null ? 1 : (xp-bas)/(haut-bas), max: n>=NIVEAU_MAX};
  }
  function xpActivite(a){
    var s = skill(a && a.skill); if (!s) return 0;
    if (a.xpFixe) return Math.max(0, Math.floor(+a.xpFixe||0));
    var q = Math.max(0, +a.quantite||0);
    var x = Math.floor(q*s.xp/s.par);
    if (s.id==="lecteur" && a.livreTermine && +a.pagesLivre>0) x += BONUS_LIVRE_PAR_PAGE*Math.floor(+a.pagesLivre);
    return x;
  }
  function valider(a){
    if (!a || JOUEURS.indexOf(a.joueur)<0) return "Choisis le joueur.";
    var s = skill(a.skill); if (!s) return "Choisis un skill.";
    var q = +a.quantite;
    if (!isFinite(q) || q<=0 || Math.floor(q)!==q) return "La quantité doit être un nombre entier positif.";
    if (q > s.max) return "Ça fait beaucoup : " + s.max + " " + s.unite + " maximum par activité.";
    if (s.id==="lecteur" && a.livreTermine){
      var p = +a.pagesLivre;
      if (!isFinite(p) || p<=0 || Math.floor(p)!==p) return "Indique le nombre de pages du livre terminé.";
      if (p > MAX_PAGES_LIVRE) return "Un livre de plus de " + MAX_PAGES_LIVRE + " pages ? Vérifie le nombre.";
    }
    if (!a.date || isNaN(new Date(a.date))) return "Date invalide.";
    return null;
  }
  function estActive(a){ return a && a.etat!=="supprimee"; }
  // Bilan d'un joueur : tout est recalculé à partir des activités, jamais stocké.
  function bilan(activites, joueur, depuis){
    var parSkill = {}, total = 0, semaine = 0;
    SKILLS.forEach(function(s){ parSkill[s.id] = 0; });
    (activites||[]).forEach(function(a){
      if (!estActive(a) || a.joueur!==joueur || !skill(a.skill)) return;
      var x = xpActivite(a); parSkill[a.skill] += x; total += x;
      if (depuis && new Date(a.date) >= depuis) semaine += x;
    });
    var dominant = null, best = 0;
    SKILLS.forEach(function(s){ if (parSkill[s.id] > best){ best = parSkill[s.id]; dominant = s.id; } });
    var skills = {}; SKILLS.forEach(function(s){ skills[s.id] = progression(parSkill[s.id]); });
    return {joueur:joueur, total:total, semaine:semaine, perso:progression(total), skills:skills, dominant:dominant};
  }
  function palier(n){ return Math.floor(Math.min(NIVEAU_MAX, n)/PALIER); } // 0..20
  // Début de semaine (lundi 00 h 00, heure de Paris) contenant la date donnée.
  function partsParis(d){
    var f = new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",weekday:"short"});
    var o = {}; f.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return o;
  }
  function decalageParis(d){ // minutes d'avance de Paris sur UTC à cet instant
    var o = partsParis(d);
    var asUtc = Date.UTC(+o.year, +o.month-1, +o.day, +o.hour, +o.minute, +o.second);
    return Math.round((asUtc - Math.floor(d.getTime()/1000)*1000)/60000);
  }
  function debutSemaine(date){
    var d = new Date(date), o = partsParis(d);
    var jours = {Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5,Sun:6}[o.weekday];
    var lundiUtc = Date.UTC(+o.year, +o.month-1, +o.day - jours, 0, 0, 0);
    var essai = new Date(lundiUtc - decalageParis(new Date(lundiUtc))*60000);
    return new Date(lundiUtc - decalageParis(essai)*60000);
  }
  // Cosmétiques de la fiche : niveau du personnage requis pour chaque option (index = n° d'option du thème).
  var DEBLOCAGES = {
    ornements: [1, 3, 6, 10, 15, 25, 40, 60, 100, 200],
    polices:   [1, 4, 8, 12, 20, 30, 45, 70],
    plaques:   [1, 5, 12, 20, 35, 60]
  };
  function debloques(type, niveau){ return (DEBLOCAGES[type]||[]).map(function(n, i){ return n <= niveau ? i : -1; }).filter(function(i){ return i >= 0; }); }
  // Choix affiché : celui du joueur s'il est débloqué, sinon le meilleur débloqué.
  function choix(type, voulu, niveau){
    var ok = debloques(type, niveau);
    return (typeof voulu === "number" && ok.indexOf(voulu) >= 0) ? voulu : ok[ok.length-1];
  }
  function nouveautes(nivAvant, nivApres){
    var out = [];
    Object.keys(DEBLOCAGES).forEach(function(t){ DEBLOCAGES[t].forEach(function(n, i){ if (n > nivAvant && n <= nivApres) out.push({type:t, index:i}); }); });
    return out;
  }
  // Équipement : 11 cases. Un départ au niveau 1, puis une pièce tous les 10 niveaux.
  var CASES = ["chapeau","boucle1","boucle2","haut","gants","bague1","bague2","pantalon","chaussures","mainG","mainD"];
  var TYPE_CASE = {chapeau:"chapeau", boucle1:"boucle", boucle2:"boucle", haut:"haut", gants:"gants", bague1:"bague", bague2:"bague", pantalon:"pantalon", chaussures:"chaussures", mainG:"mainG", mainD:"mainD"};
  var EQUIPEMENTS = [
    {id:"tunique", type:"haut", niveau:1}, {id:"braies", type:"pantalon", niveau:1}, {id:"souliers", type:"chaussures", niveau:1},
    {id:"capuche", type:"chapeau", niveau:10}, {id:"gants_cuir", type:"gants", niveau:20}, {id:"epee_courte", type:"mainD", niveau:30},
    {id:"rondache", type:"mainG", niveau:40}, {id:"anneau_cuivre", type:"bague", niveau:50}, {id:"pourpoint", type:"haut", niveau:60},
    {id:"bottes_marche", type:"chaussures", niveau:70}, {id:"clou_argent", type:"boucle", niveau:80}, {id:"chausses", type:"pantalon", niveau:90},
    {id:"casque", type:"chapeau", niveau:100}, {id:"grimoire", type:"mainG", niveau:110}, {id:"chevaliere", type:"bague", niveau:120},
    {id:"gantelets", type:"gants", niveau:130}, {id:"cotte", type:"haut", niveau:140}, {id:"lame_runique", type:"mainD", niveau:150},
    {id:"pendant_rubis", type:"boucle", niveau:160}, {id:"bottes_acier", type:"chaussures", niveau:170}, {id:"couronne_or", type:"chapeau", niveau:180},
    {id:"pavois", type:"mainG", niveau:190}, {id:"manteau_heros", type:"haut", niveau:200}
  ];
  function objet(id){ for (var i=0;i<EQUIPEMENTS.length;i++) if (EQUIPEMENTS[i].id===id) return EQUIPEMENTS[i]; return null; }
  function objetsDebloques(niveau){ return EQUIPEMENTS.filter(function(o){ return o.niveau <= niveau; }); }
  function compatible(c, id, niveau){ var o = objet(id); return !!o && o.type === TYPE_CASE[c] && o.niveau <= niveau; }
  // Ce que porte le perso. Sans choix enregistré : la meilleure pièce débloquée dans chaque case.
  // Avec un choix : on le garde (null = case vide voulue), sauf pièce pas débloquée ou déjà portée ailleurs.
  function equipement(choix, niveau){
    var out = {}, pris = {};
    CASES.forEach(function(c){
      var v = choix && Object.prototype.hasOwnProperty.call(choix, c) ? choix[c] : undefined;
      if (v === null) { out[c] = null; return; }
      if (v !== undefined && compatible(c, v, niveau) && !pris[v]) { out[c] = v; pris[v] = 1; return; }
      if (v !== undefined) { out[c] = null; return; }
      var best = objetsDebloques(niveau).filter(function(o){ return o.type === TYPE_CASE[c] && !pris[o.id]; }).pop();
      out[c] = best ? best.id : null; if (best) pris[best.id] = 1;
    });
    return out;
  }
  function jourParis(date){ var o = partsParis(new Date(date)); return o.year+"-"+o.month+"-"+o.day; }

  // ---------- Duel éclair ----------
  // Décisions de Pell : 3 questions sur ses activités récentes + 2 générales (5 générales si rien noté dans le skill
  // cette semaine) ; 1 joker 50/50 par tranche de 25 % de niveau d'avance sur le skill tiré, 5 max ;
  // défi physique : score = résultat ÷ record (premier essai = record, puis meilleur des 30 derniers jours), plafonné à 1,2.
  var DUEL = {QUESTIONS:5, PERSO:3, JOKER_TRANCHE:0.25, JOKERS_MAX:5, BONUS_PHYSIQUE:0.02, PLAFOND_SCORE:1.2,
              RECORD_JOURS:30, RECENT_JOURS:30, VETO_DEFAITES:3, SECONDES_QUESTION:30};
  // Défis réels sans matériel. mode : "compte" (chrono puis on saisit le nombre), "tenir" (chrono montant jusqu'à Stop),
  // "mots" (l'autre devine, la page compte). Chaque défi a une variante (fatigue, blessure) avec son propre record.
  var DEFIS = [
    {id:"pompes",    skill:"sportif",  mode:"compte", duree:60},
    {id:"squats",    skill:"sportif",  mode:"compte", duree:60},
    {id:"gainage",   skill:"sportif",  mode:"tenir",  max:120},
    {id:"genoux",    skill:"marcheur", mode:"compte", duree:30},
    {id:"pointes",   skill:"marcheur", mode:"compte", duree:60},
    {id:"equilibre", skill:"marcheur", mode:"tenir",  max:120},
    {id:"dessin",    skill:"artiste",  mode:"mots",   duree:90}
  ];
  function defisDe(sk){ return DEFIS.filter(function(d){ return d.skill === sk; }); }
  function defi(id){ for (var i=0;i<DEFIS.length;i++) if (DEFIS[i].id===id) return DEFIS[i]; return null; }
  function cleRecord(id, variante){ return id + (variante ? "~variante" : ""); }
  function pratiques(activites, joueur){
    var s = {}; (activites||[]).forEach(function(a){ if (estActive(a) && a.joueur===joueur && skill(a.skill)) s[a.skill] = 1; }); return s;
  }
  // Skills tirables : ceux que les deux pratiquent ; à défaut ceux d'au moins un joueur ; à défaut tous.
  function skillsDuel(activites){
    var a = pratiques(activites, JOUEURS[0]), b = pratiques(activites, JOUEURS[1]);
    var ids = function(l){ return l.map(function(s){ return s.id; }); };
    var communs = SKILLS.filter(function(s){ return a[s.id] && b[s.id]; });
    if (communs.length) return ids(communs);
    var un = SKILLS.filter(function(s){ return a[s.id] || b[s.id]; });
    return ids(un.length ? un : SKILLS);
  }
  function tirer(liste, rnd){ if (!liste || !liste.length) return null; var i = Math.floor((rnd||Math.random)()*liste.length); return liste[Math.min(i, liste.length-1)]; }
  // Jokers du joueur en avance : 1 par tranche de 25 % de niveau d'avance sur l'autre, plafond 5.
  function jokers(nivMoi, nivAutre){
    nivMoi = +nivMoi||1; nivAutre = Math.max(1, +nivAutre||1);
    if (nivMoi <= nivAutre) return 0;
    return Math.min(DUEL.JOKERS_MAX, Math.floor((nivMoi - nivAutre) / nivAutre / DUEL.JOKER_TRANCHE + 1e-9));
  }
  function difficulteCible(niv){ return niv < 15 ? 1 : niv < 50 ? 2 : 3; }
  function aPratiqueDepuis(activites, joueur, sk, depuis){
    return (activites||[]).some(function(a){ return estActive(a) && a.joueur===joueur && a.skill===sk && new Date(a.date) >= depuis; });
  }
  function estQcm(q){ return !!q && !q.retiree && q.type !== "estimation" && Array.isArray(q.choix) && q.choix.length===4 && q.bonne>=0 && q.bonne<4; }
  // Tri : jamais vue d'abord, puis proche de la difficulté visée, puis hasard.
  function piocher(liste, n, cible, vues, rnd){
    var r = rnd || Math.random;
    return liste.map(function(q){ return {q:q, k:(vues[q.id] ? 100 : 0) + Math.abs((+q.difficulte||2) - cible)*10 + r()}; })
      .sort(function(a,b){ return a.k-b.k; }).slice(0, Math.max(0, n)).map(function(x){ return x.q; });
  }
  // o : {joueur, skill, niveau, perso (a noté ce skill cette semaine), recentDepuis, vues {id:1}, exclure {id:1}, n, rnd}
  function choisirQuestions(banque, o){
    var n = o.n || DUEL.QUESTIONS, cible = difficulteCible(o.niveau||1), vues = o.vues||{}, ex = o.exclure||{};
    var dispo = (banque||[]).filter(function(q){ return estQcm(q) && q.skill===o.skill && !ex[q.id]; });
    var miennes = dispo.filter(function(q){ return q.origine && q.origine.joueur===o.joueur && (!o.recentDepuis || new Date(q.origine.date) >= o.recentDepuis); });
    var generales = dispo.filter(function(q){ return !q.origine; });
    var out = o.perso ? piocher(miennes, Math.min(DUEL.PERSO, n), cible, vues, o.rnd) : [];
    out = out.concat(piocher(generales, n - out.length, cible, vues, o.rnd));
    if (out.length < n){   // pas assez de générales : on complète avec ses propres questions (jamais celles de l'autre)
      var pris = {}; out.forEach(function(q){ pris[q.id] = 1; });
      out = out.concat(piocher(miennes.filter(function(q){ return !pris[q.id]; }), n - out.length, cible, vues, o.rnd));
    }
    return melanger(out, o.rnd);
  }
  function melanger(l, rnd){ var a = l.slice(), r = rnd||Math.random; for (var i=a.length-1;i>0;i--){ var j = Math.floor(r()*(i+1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Joker 50/50 : retire deux mauvaises réponses.
  function cinquante(bonne, rnd){ return melanger([0,1,2,3].filter(function(i){ return i !== bonne; }), rnd).slice(0, 2); }
  // Score du quiz sur 5, même si une question foireuse n'a pas pu être remplacée.
  function scoreQuiz(bonnes, posees){ return posees > 0 ? Math.round(bonnes / posees * DUEL.QUESTIONS * 10) / 10 : 0; }
  function vainqueur(a, b){ return a > b ? 0 : b > a ? 1 : -1; }
  // Égalité : question d'estimation, le plus proche gagne (-1 si aussi proches).
  function departage(estA, estB, vrai){ return vainqueur(-Math.abs(+estA - vrai), -Math.abs(+estB - vrai)); }
  function estimations(banque, sk){
    var ok = (banque||[]).filter(function(q){ return q && !q.retiree && q.type === "estimation" && isFinite(+q.reponse); });
    var du = ok.filter(function(q){ return q.skill === sk; });
    return du.length ? du : ok;
  }
  // Records : meilleur résultat des 30 jours précédant l'essai ; aucun essai = celui-ci devient le record.
  function recordAvant(essais, joueur, cle, date){
    var t = new Date(date).getTime(), lim = t - DUEL.RECORD_JOURS*864e5, best = null;
    (essais||[]).forEach(function(e){ var te = new Date(e.date).getTime();
      if (e.joueur===joueur && e.cle===cle && te < t && te >= lim && +e.resultat > 0) best = Math.max(best||0, +e.resultat); });
    return best;
  }
  function scorePhysique(resultat, record, nbJokers){
    var r = Math.max(0, +resultat||0);
    var base = record ? Math.min(DUEL.PLAFOND_SCORE, r / record) : (r > 0 ? 1 : 0);
    return Math.round((base + DUEL.BONUS_PHYSIQUE*(nbJokers||0)) * 1000) / 1000;
  }
  // Essais physiques tirés de l'historique des duels.
  function essais(duels){
    var out = [];
    (duels||[]).forEach(function(d){ if (d && d.type === "physique" && d.joueurs) JOUEURS.forEach(function(p){ var j = d.joueurs[p];
      if (j && j.cle && +j.resultat > 0) out.push({joueur:p, cle:j.cle, resultat:+j.resultat, date:d.date}); }); });
    return out;
  }
  // Veto : à chaque série de 3 défaites de suite, le perdant gagne un veto sur un enjeu.
  function vetos(duels, utilises, joueur){
    var serie = 0, gagnes = 0;
    (duels||[]).filter(function(d){ return d && d.gagnant && d.perdant; })
      .sort(function(a,b){ return String(a.date).localeCompare(String(b.date)); })
      .forEach(function(d){
        if (d.perdant === joueur){ serie++; if (serie >= DUEL.VETO_DEFAITES){ gagnes++; serie = 0; } }
        else if (d.gagnant === joueur) serie = 0;
      });
    var pris = (utilises||[]).filter(function(v){ return v && v.joueur === joueur; }).length;
    return {serie: serie, gagnes: gagnes, dispo: Math.max(0, gagnes - pris)};
  }
  // Une question générée n'est gardée que si elle est complète et confirmée par une source https.
  function questionValide(q){
    if (!q || typeof q.question !== "string" || !q.question.trim() || q.question.length > 300) return false;
    if (!q.source || typeof q.source.url !== "string" || !/^https:\/\/[^\s]+\.[^\s]+/.test(q.source.url)) return false;
    var d = +q.difficulte; if (!(d >= 1 && d <= 3)) return false;
    var s = skill(q.skill); if (!s || s.type !== "savoir") return false;
    if (q.type === "estimation") return isFinite(+q.reponse) && q.reponse !== "" && q.reponse !== null;
    if (!Array.isArray(q.choix) || q.choix.length !== 4) return false;
    var vus = {};
    for (var i=0;i<4;i++){ var c = q.choix[i]; if (typeof c !== "string" || !c.trim() || c.length > 120 || vus[c.trim().toLowerCase()]) return false; vus[c.trim().toLowerCase()] = 1; }
    return Number.isInteger(+q.bonne) && +q.bonne >= 0 && +q.bonne <= 3;
  }

  // ---------- Provocation de 48 h ----------
  // Un montant fixe d'XP pour chaque joueur qui a noté au moins une activité, un trophée pour le gagnant.
  var PROVOC = {HEURES:48, XP:300, REPONSE_HEURES:48};
  function etatProvocation(p, maintenant){
    var t = +new Date(maintenant);
    if (p.etat === "proposee") return t > +new Date(p.cree_le) + PROVOC.REPONSE_HEURES*36e5 ? "expiree" : "proposee";
    if (p.etat === "acceptee") return t < +new Date(p.fin) ? "encours" : "finie";
    return p.etat; // refusee, annulee
  }
  function scoresProvocation(p, activites){
    var d = +new Date(p.debut), f = +new Date(p.fin), s = {};
    JOUEURS.forEach(function(j){ s[j] = 0; });
    (activites||[]).forEach(function(a){ var t = +new Date(a.date);
      if (estActive(a) && a.skill === p.skill && t >= d && t <= f && s[a.joueur] !== undefined) s[a.joueur] += Math.max(0, +a.quantite||0); });
    var v = vainqueur(s[JOUEURS[0]], s[JOUEURS[1]]);
    return {scores:s, gagnant: v < 0 ? null : JOUEURS[v]};
  }
  function refusProvocation(provocs, sk, maintenant){ // null si on peut provoquer, sinon la raison
    if (!skill(sk)) return "Choisis un skill.";
    var debut = debutSemaine(maintenant), raison = null;
    (provocs||[]).forEach(function(p){ var e = etatProvocation(p, maintenant);
      if (e === "proposee" || e === "encours") raison = "Une provocation est déjà ouverte.";
      else if (!raison && e === "finie" && p.skill === sk && new Date(p.debut) >= debut) raison = "Ce skill a déjà servi cette semaine."; });
    return raison;
  }
  // L'XP gagnée devient des lignes à montant fixe, ajoutées au calcul des bilans (jamais stockées, sans effet sur le boss).
  function bonusProvocations(provocs, activites, maintenant){
    var out = [];
    (provocs||[]).forEach(function(p){ if (etatProvocation(p, maintenant) !== "finie") return;
      var s = scoresProvocation(p, activites).scores;
      JOUEURS.forEach(function(j){ if (s[j] > 0) out.push({joueur:j, skill:p.skill, quantite:0, xpFixe:PROVOC.XP, date:p.fin, etat:"active"}); }); });
    return out;
  }
  function trophees(provocs, activites, joueur, maintenant){
    return (provocs||[]).filter(function(p){ return etatProvocation(p, maintenant) === "finie" && scoresProvocation(p, activites).gagnant === joueur; }).length;
  }

  // ---------- Boss de la semaine (coop) ----------
  // PV = moyenne de vos XP communes sur les 4 semaines précédentes (semaines en pause exclues), sans supplément.
  var BOSS = {SEMAINES:4, PV_DEPART:5000, PV_MIN:3000};
  function cleSemaine(date){ return jourParis(debutSemaine(date)); }
  function semainePrecedente(debut){ return debutSemaine(new Date(+debut - 3*864e5)); }
  function xpSemaine(activites, debut){
    var fin = +debutSemaine(new Date(+debut + 8*864e5)), o = {total:0};
    JOUEURS.forEach(function(j){ o[j] = 0; });
    (activites||[]).forEach(function(a){ var t = +new Date(a.date);
      if (estActive(a) && o[a.joueur] !== undefined && t >= +debut && t < fin){ var x = xpActivite(a); o[a.joueur] += x; o.total += x; } });
    return o;
  }
  function boss(activites, semaines, date){
    var debut = debutSemaine(date), premiere = null, l = [], d = debut;
    (activites||[]).forEach(function(a){ var t = +new Date(a.date); if (estActive(a) && (premiere === null || t < premiere)) premiere = t; });
    var limite = premiere === null ? +debut : +debutSemaine(new Date(premiere));
    for (var i=0; i<26 && l.length < BOSS.SEMAINES; i++){ d = semainePrecedente(d); if (+d < limite) break;
      if (!((semaines||{})[jourParis(d)]||{}).pause) l.push(xpSemaine(activites, d).total); }
    var pv = l.length ? l.reduce(function(a,b){ return a+b; }, 0)/l.length : BOSS.PV_DEPART;
    pv = Math.max(BOSS.PV_MIN, Math.round(pv/100)*100);
    var x = xpSemaine(activites, debut), s = (semaines||{})[jourParis(debut)]||{};
    return {cle:jourParis(debut), debut:debut, numero:Math.round(+debut/6048e5), pv:pv, degats:x, reste:Math.max(0, pv - x.total),
            vaincu: !s.pause && x.total >= pv, pause:!!s.pause, recompense:s.recompense||""};
  }
  function historiqueBoss(activites, semaines, date, n){ // semaines terminées, de la plus récente à la plus ancienne
    var out = [], d = debutSemaine(date), premiere = null;
    (activites||[]).forEach(function(a){ var t = +new Date(a.date); if (estActive(a) && (premiere === null || t < premiere)) premiere = t; });
    if (premiere === null) return out;
    var limite = +debutSemaine(new Date(premiere));
    for (var i=0; i<(n||8); i++){ d = semainePrecedente(d); if (+d < limite) break; out.push(boss(activites, semaines, d)); }
    return out;
  }
  return {SKILLS:SKILLS, JOUEURS:JOUEURS, NIVEAU_MAX:NIVEAU_MAX, PALIER:PALIER, BONUS_LIVRE_PAR_PAGE:BONUS_LIVRE_PAR_PAGE,
    skill:skill, xpPourNiveau:xpPourNiveau, niveau:niveau, progression:progression, xpActivite:xpActivite,
    valider:valider, bilan:bilan, palier:palier, debutSemaine:debutSemaine, jourParis:jourParis,
    DEBLOCAGES:DEBLOCAGES, debloques:debloques, choix:choix, nouveautes:nouveautes,
    CASES:CASES, TYPE_CASE:TYPE_CASE, EQUIPEMENTS:EQUIPEMENTS, objet:objet, objetsDebloques:objetsDebloques, equipement:equipement,
    DUEL:DUEL, DEFIS:DEFIS, defisDe:defisDe, defi:defi, cleRecord:cleRecord, skillsDuel:skillsDuel, tirer:tirer, jokers:jokers,
    difficulteCible:difficulteCible, aPratiqueDepuis:aPratiqueDepuis, estQcm:estQcm, choisirQuestions:choisirQuestions, melanger:melanger,
    cinquante:cinquante, scoreQuiz:scoreQuiz, vainqueur:vainqueur, departage:departage, estimations:estimations,
    recordAvant:recordAvant, scorePhysique:scorePhysique, essais:essais, vetos:vetos, questionValide:questionValide,
    PROVOC:PROVOC, etatProvocation:etatProvocation, scoresProvocation:scoresProvocation, refusProvocation:refusProvocation, bonusProvocations:bonusProvocations,
    trophees:trophees, BOSS:BOSS, cleSemaine:cleSemaine, xpSemaine:xpSemaine, boss:boss, historiqueBoss:historiqueBoss};
})();
if (typeof module !== "undefined") module.exports = REGLES;
