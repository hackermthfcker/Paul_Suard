// THÈME : noms, couleurs, textes, dessins. Changer d'univers ne touche que ce fichier.
var THEME = (function(){
  var O = "#2a2438", OR = "#f2c14e", CUIR = "#7a4a2f";
  var T_INK = "#0f1117", T_OR = "#d4a94c";
  function T_O(w){ return ' stroke="'+T_INK+'" stroke-width="'+(w||2.4)+'" stroke-linejoin="round" stroke-linecap="round"'; }
  function T_SH(d){ return '<path d="'+d+'" fill="#000" opacity=".26"/>'; }
  // Trait cartoon commun
  function st(w){ return ' stroke="'+O+'" stroke-width="'+(w||3)+'" stroke-linejoin="round" stroke-linecap="round"'; }
  function etoile(x, y, r, fill){
    var p = []; for (var i=0;i<10;i++){ var a = Math.PI/5*i - Math.PI/2, rr = i%2 ? r*0.45 : r; p.push((x+rr*Math.cos(a)).toFixed(1)+","+(y+rr*Math.sin(a)).toFixed(1)); }
    return '<polygon points="'+p.join(" ")+'" fill="'+fill+'"'+st(2)+'/>';
  }
  var coiffures = {
    courte: function(h){ return '<path d="M48 86 Q44 34 100 30 Q156 34 152 86 Q146 62 128 58 Q132 72 120 76 Q114 54 92 58 Q96 72 82 76 Q78 58 62 66 Q54 72 48 86Z" fill="'+h+'"'+st()+'/>'; },
    chignon: function(h){ return '<circle cx="100" cy="26" r="17" fill="'+h+'"'+st()+'/>'
      + '<path d="M46 104 Q40 38 100 34 Q160 38 154 104 Q152 72 136 62 Q118 76 100 64 Q82 76 64 62 Q48 72 46 104Z" fill="'+h+'"'+st()+'/>'; }
  };
  return {
    titre: "SkilLife",
    // ---------- Duel éclair : textes ----------
    duel: {
      enjeux: ["Qui fait la vaisselle ?", "Qui cuisine ce soir ?", "Qui choisit le plat ?", "Qui choisit le film ?", "Qui sort les poubelles ?"],
      defis: {
        pompes:    {nom:"Pompes", texte:"Un maximum de pompes en 1 minute, à ton rythme et sans forcer.", unite:"pompes", variante:"Pompes contre un mur"},
        squats:    {nom:"Squats", texte:"Un maximum de squats en 1 minute, cuisses parallèles au sol.", unite:"squats", variante:"Assis-debout sur une chaise"},
        gainage:   {nom:"Gainage", texte:"Planche sur les avant-bras, le plus longtemps possible (2 minutes au plus). Stop dès que tu poses les genoux.", unite:"secondes", variante:"Gainage sur les genoux"},
        genoux:    {nom:"Montées de genoux", texte:"Montées de genoux sur place pendant 30 secondes. Compte chaque fois que le genou droit monte.", unite:"montées", variante:"Marche sur place (genou droit)"},
        pointes:   {nom:"Pointes de pieds", texte:"Monte sur la pointe des pieds et redescends, un maximum de fois en 1 minute.", unite:"montées", variante:"Pointes en se tenant au mur"},
        equilibre: {nom:"Équilibre", texte:"Tiens sur une jambe, l'autre pied décollé, le plus longtemps possible (2 minutes au plus).", unite:"secondes", variante:"Équilibre en se tenant d'un doigt au mur"},
        dessin:    {nom:"Dessin deviné", texte:"90 secondes : dessine le mot affiché, l'autre devine. Touche « Deviné » ou « Passer ». Ni lettres ni chiffres.", unite:"mots devinés", variante:"Mime au lieu du dessin"}
      },
      mots: ["chat","maison","vélo","soleil","poisson","parapluie","guitare","avion","arbre","lunettes","fusée","château","escargot","pizza","bateau",
        "montagne","téléphone","clé","cloche","couronne","ballon","fleur","éléphant","horloge","chaussure","nuage","étoile","lune","gâteau","chien",
        "voiture","train","pomme","banane","serpent","araignée","papillon","tortue","girafe","lapin","cheval","oiseau","œil","main","cœur",
        "livre","crayon","ciseaux","lampe","bougie","chapeau","échelle","pont","phare","volcan","igloo","robot","fantôme","sirène","pirate",
        "dragon","épée","bouteille","tasse","fourchette","citron","carotte","champignon","arc-en-ciel","éclair","neige","plage","tente","valise","cadeau"],
      // Sujet envoyé au générateur de questions pour les questions générales de chaque skill de savoir.
      sujets: {
        lecteur: "la littérature : livres connus, auteurs, personnages, prix littéraires",
        cuisinier: "la cuisine : plats, techniques, ingrédients, spécialités régionales",
        curieux: "la culture générale : sciences, histoire, géographie, nature",
        cinephile: "le cinéma : films connus, réalisateurs, acteurs, récompenses",
        polyglotte: "les langues étrangères : mots courants, expressions, alphabets, pays où elles sont parlées"
      },
      // Décrit une activité notée pour le générateur (sans le nom du joueur).
      objet: {
        lecteur: function(n){ return "le livre « "+n+" ». Questions sur l'auteur, le contexte, l'univers et le début de l'histoire, sans dévoiler la suite ni la fin"; },
        cuisinier: function(n){ return "le plat « "+n+" » : origine, ingrédients, technique, variantes"; },
        curieux: function(n){ return "le sujet « "+n+" »"; },
        cinephile: function(n){ return "le film « "+n+" » : réalisation, acteurs, tournage, récompenses, sans dévoiler la fin"; },
        polyglotte: function(n){ return "l'activité de langue « "+n+" » : vocabulaire et culture de cette langue"; }
      }
    },
    // ---------- Boss de la semaine : un par semaine, à tour de rôle ----------
    boss: (function(){
      var K = "#0f1117", s = function(w){ return ' stroke="'+K+'" stroke-width="'+(w||4)+'" stroke-linejoin="round" stroke-linecap="round"'; };
      var oeil = function(x,y,r,c){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+(r*.8)+'" fill="'+(c||"#ffd45e")+'"'+s(2.5)+'/><ellipse cx="'+x+'" cy="'+y+'" rx="'+(r*.22)+'" ry="'+(r*.7)+'" fill="'+K+'"/>'; };
      var dents = function(x,y,n,w,h){ var o=''; for (var i=0;i<n;i++) o += '<path d="M'+(x+i*w)+' '+y+' l'+(w/2)+' '+h+' l'+(w/2)+' '+(-h)+'z" fill="#f1ead9"'+s(1.8)+'/>'; return o; };
      return [
        {nom:"Le Golem de vaisselle", histoire:"Une pile oubliée trois soirs de suite a fini par se lever.", svg:
          '<path d="M50 160 L42 92 Q60 70 100 70 Q140 70 158 92 L150 160Z" fill="#7f8ba3"'+s()+'/><ellipse cx="100" cy="58" rx="52" ry="13" fill="#dfe6ee"'+s()+'/><ellipse cx="96" cy="46" rx="44" ry="11" fill="#b8c4d6"'+s()+'/><ellipse cx="103" cy="35" rx="36" ry="9" fill="#dfe6ee"'+s()+'/><path d="M84 28 h34 l-4 -20 h-26z" fill="#4f8df5"'+s()+'/><circle cx="28" cy="118" r="19" fill="#b8c4d6"'+s()+'/><circle cx="172" cy="118" r="19" fill="#b8c4d6"'+s()+'/><circle cx="28" cy="118" r="9" fill="none"'+s(2)+'/><circle cx="172" cy="118" r="9" fill="none"'+s(2)+'/>'+oeil(80,100,11)+oeil(120,100,11)+'<path d="M72 128 h56 v14 h-56z" fill="'+K+'"/>'+dents(72,128,5,11,9)},
        {nom:"L’Hydre des lessives", histoire:"On plie un drap, deux autres apparaissent.", svg:
          '<path d="M34 164 Q40 118 100 118 Q160 118 166 164Z" fill="#2f7d6b"'+s()+'/><path d="M66 128 Q34 104 42 62" fill="none" stroke="'+K+'" stroke-width="30" stroke-linecap="round"/><path d="M134 128 Q166 104 158 62" fill="none" stroke="'+K+'" stroke-width="30" stroke-linecap="round"/><path d="M100 128 V46" stroke="'+K+'" stroke-width="32" stroke-linecap="round"/><path d="M66 128 Q34 104 42 62" fill="none" stroke="#3a9a84" stroke-width="22" stroke-linecap="round"/><path d="M134 128 Q166 104 158 62" fill="none" stroke="#3a9a84" stroke-width="22" stroke-linecap="round"/><path d="M100 128 V46" stroke="#46b39a" stroke-width="24" stroke-linecap="round"/><path d="M18 62 Q22 38 46 42 Q66 46 62 66 Q40 78 18 62Z" fill="#3a9a84"'+s()+'/><path d="M182 62 Q178 38 154 42 Q134 46 138 66 Q160 78 182 62Z" fill="#3a9a84"'+s()+'/><path d="M72 42 Q74 12 100 12 Q126 12 128 42 Q114 60 100 60 Q86 60 72 42Z" fill="#46b39a"'+s()+'/>'+oeil(88,32,8)+oeil(112,32,8)+oeil(40,54,7)+oeil(160,54,7)+dents(87,48,4,7,8)+'<path d="M56 146 q12 10 24 0 q12 -10 24 0 q12 10 24 0 q10 -8 18 -2" fill="none" stroke="#e9f7f2" stroke-width="7" stroke-linecap="round"/>'},
        {nom:"Le Spectre du canapé", histoire:"Il murmure : encore un épisode.", svg:
          '<path d="M44 160 V84 Q44 22 100 22 Q156 22 156 84 V160 L138 144 L120 162 L100 144 L80 162 L62 144Z" fill="#8a7ad1"'+s()+'/><path d="M44 100 Q20 96 14 74 M156 100 Q180 96 186 74" fill="none" stroke="'+K+'" stroke-width="18" stroke-linecap="round"/><path d="M44 100 Q20 96 14 74 M156 100 Q180 96 186 74" fill="none" stroke="#8a7ad1" stroke-width="10" stroke-linecap="round"/><path d="M66 76 q14 -16 28 2 q-14 12 -28 -2z M134 76 q-14 -16 -28 2 q14 12 28 -2z" fill="'+K+'"/><circle cx="82" cy="77" r="4" fill="#ffd45e"/><circle cx="118" cy="77" r="4" fill="#ffd45e"/><ellipse cx="100" cy="112" rx="13" ry="18" fill="'+K+'"/>'},
        {nom:"La Vouivre du réveil", histoire:"Elle sonne avant l’aube et ne connaît pas le dimanche.", svg:
          '<path d="M70 84 Q30 20 8 34 Q18 52 12 72 Q30 74 34 94 Q52 90 70 108Z" fill="#a23a4d"'+s()+'/><path d="M130 84 Q170 20 192 34 Q182 52 188 72 Q170 74 166 94 Q148 90 130 108Z" fill="#a23a4d"'+s()+'/><path d="M64 26 L82 48 M136 26 L118 48" stroke="#d4a94c" stroke-width="9" stroke-linecap="round"/><path d="M120 142 Q160 170 182 140" fill="none" stroke="'+K+'" stroke-width="16" stroke-linecap="round"/><path d="M120 142 Q160 170 182 140" fill="none" stroke="#c9485f" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="98" r="54" fill="#c9485f"'+s()+'/><circle cx="100" cy="112" r="30" fill="#f1ead9"'+s(3)+'/><path d="M100 112 V94 M100 112 L113 119" stroke="'+K+'" stroke-width="4" stroke-linecap="round"/>'+oeil(80,68,10)+oeil(120,68,10)},
        {nom:"Le Roi Poussière", histoire:"Son royaume commence sous le lit.", svg:
          '<path d="M30 150 Q8 130 26 112 Q14 88 40 80 Q46 54 74 60 Q92 40 114 56 Q144 46 154 76 Q184 84 174 110 Q192 132 168 150 Q146 168 122 156 Q100 170 78 156 Q52 168 30 150Z" fill="#8d8577"'+s()+'/><path d="M66 54 L58 14 L82 32 L100 6 L118 32 L142 14 L134 54Z" fill="#d4a94c"'+s()+'/><circle cx="100" cy="36" r="6" fill="#e0577f"'+s(2)+'/>'+oeil(76,96,13)+oeil(124,96,13)+'<path d="M74 128 Q100 144 126 128" fill="none"'+s(5)+'/><path d="M38 118 q8 -8 14 0 M150 118 q8 -8 14 0" fill="none"'+s(3)+'/>'},
        {nom:"L’Ogre du frigo vide", histoire:"Il a mangé les restes, et il a encore faim.", svg:
          '<path d="M42 34 Q28 10 14 20 Q18 42 44 54 M158 34 Q172 10 186 20 Q182 42 156 54" fill="#f1ead9"'+s()+'/><path d="M36 162 V60 Q36 24 100 24 Q164 24 164 60 V162Z" fill="#6f9a45"'+s()+'/><path d="M52 58 L90 68 M148 58 L110 68" stroke="'+K+'" stroke-width="7" stroke-linecap="round"/>'+oeil(74,78,10)+oeil(126,78,10)+'<path d="M52 104 H148 Q148 148 100 148 Q52 148 52 104Z" fill="#3a1520"'+s()+'/><path d="M80 140 Q100 122 120 140 Q100 152 80 140Z" fill="#e0577f"/>'+dents(56,105,8,11,12)},
        {nom:"La Banshee des notifications", histoire:"Un cri toutes les trois minutes, jamais rien d’urgent.", svg:
          '<path d="M100 14 Q46 14 40 76 Q36 124 14 158 Q44 154 54 138 Q56 160 100 160 Q144 160 146 138 Q156 154 186 158 Q164 124 160 76 Q154 14 100 14Z" fill="#dfe6ee"'+s()+'/><path d="M64 70 Q66 38 100 38 Q134 38 136 70 Q136 128 100 134 Q64 128 64 70Z" fill="#7fa9c9"'+s()+'/>'+oeil(84,74,9,"#ff6b6b")+oeil(116,74,9,"#ff6b6b")+'<ellipse cx="100" cy="106" rx="12" ry="18" fill="'+K+'"/><g fill="#e0453c"'+s(2.5)+'><circle cx="28" cy="52" r="11"/><circle cx="172" cy="44" r="13"/><circle cx="178" cy="98" r="9"/></g>'},
        {nom:"Le Kraken du placard", histoire:"N’ouvre pas la porte : tout va tomber.", svg:
          '<g fill="none" stroke="'+K+'" stroke-width="20" stroke-linecap="round"><path d="M66 112 Q20 116 20 158"/><path d="M82 120 Q56 140 60 160"/><path d="M118 120 Q144 140 140 160"/><path d="M134 112 Q180 116 180 158"/></g><g fill="none" stroke="#d9703c" stroke-width="12" stroke-linecap="round"><path d="M66 112 Q20 116 20 158"/><path d="M82 120 Q56 140 60 160"/><path d="M118 120 Q144 140 140 160"/><path d="M134 112 Q180 116 180 158"/></g><path d="M54 104 Q42 10 100 10 Q158 10 146 104 Q124 132 100 128 Q76 132 54 104Z" fill="#e8853f"'+s()+'/>'+oeil(80,78,13)+oeil(120,78,13)+'<path d="M86 108 Q100 98 114 108" fill="none"'+s(5)+'/><circle cx="84" cy="34" r="6" fill="#d9703c"/><circle cx="112" cy="28" r="8" fill="#d9703c"/>'}
      ];
    })(),
    joueurs: {
      Pell:  {couleur:"#4f8df5", couleur2:"#d4a94c", tissu:"#2f5d8a", peau:"#d9a77f", cheveux:"#2a1d16", coiffure:"courte"},
      Sayce: {couleur:"#e0577f", couleur2:"#d4a94c", tissu:"#7a2a45", peau:"#e0b08a", cheveux:"#5a2a1c", coiffure:"queue"}
    },
    skills: {
      lecteur:    {nom:"Lecteur",    verbe:"Pages lues",          note:"Titre du livre et auteur",          chips:[10,20,30,50]},
      cuisinier:  {nom:"Cuisinier",  verbe:"Minutes en cuisine",  note:"Nom du plat",             chips:[15,30,45,60]},
      curieux:    {nom:"Curieux",    verbe:"Minutes à apprendre", note:"Sujet (podcast, docu…)",  chips:[15,30,45,60]},
      cinephile:  {nom:"Cinéphile",  verbe:"Films vus",           note:"Titre du film et année",           chips:[1,2]},
      polyglotte: {nom:"Polyglotte", verbe:"Minutes de langue",   note:"Langue et activité",      chips:[10,15,30,45]},
      sportif:    {nom:"Sportif",    verbe:"Minutes de sport",    note:"Sport pratiqué",          chips:[20,30,45,60]},
      marcheur:   {nom:"Marcheur",   verbe:"Pas",                 note:"Balade, trajet…",         chips:[3000,5000,8000,10000]},
      artiste:    {nom:"Artiste",    verbe:"Minutes de création", note:"Dessin, peinture, coloriage…", chips:[15,30,45,60]}
    },
    onglets: {
      noter:'<path d="M12 5v14M5 12h14"/>',
      fiches:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-7 8-7s8 2 8 7"/>',
      duel:'<path d="M4 4l12 12M20 4L8 16M14 18l4-4M6 14l4 4M17 17l3 3M7 17l-3 3"/>',
      defis:'<path d="M5 4l3 4h8l3-4v9a7 7 0 0 1-14 0zM9 12h.01M15 12h.01M9 16h6"/>',
      histo:'<path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h3"/>'
    },
    icones: {
      lecteur:'<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
      cuisinier:'<path d="M5 11h14v2a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6zM12 5v3M8 6v2M16 6v2"/>',
      curieux:'<circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/>',
      cinephile:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l3-4h3l-3 4M10 4h3l-3 4M15 4h3l-3 4"/>',
      polyglotte:'<path d="M4 5h11v8H9l-4 3v-3H4zM15 9h5v8h-1v3l-4-3h-4v-2"/>',
      sportif:'<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>',
      marcheur:'<path d="M8 4c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM16 10c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5z"/>',
      artiste:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-2 3-4c0-4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>'
    },

    // ---------- Personnage de trois quarts, style « Acier de nuit » (viewBox 0 0 220 380) ----------
    // Calques dessinés dans cet ordre ; chaque pièce d'équipement remplit un ou plusieurs calques.
    calques: ["dos","jambeLoin","piedLoin","jambePres","piedPres","brasLoin","mainLoin","armeD","torse","brasPres","mainPres","armeG","tete","cheveux","oreille","coiffe"],
    nu: {
      jambeLoin: function(j){ return '<path d="M112 188 L138 184 L134 330 L118 330Z" fill="#3a3f4f"'+T_O()+'/>'; },
      jambePres: function(j){ return '<path d="M80 184 L114 190 L106 338 L86 338Z" fill="#454b5d"'+T_O()+'/>'; },
      piedLoin:  function(j){ return '<path d="M117 324 h18 v10 l12 4 q3 5 -2 6 h-28z" fill="'+j.peau+'"'+T_O()+'/>'; },
      piedPres:  function(j){ return '<path d="M86 334 h20 v10 l16 6 q4 6 -2 8 h-34z" fill="'+j.peau+'"'+T_O()+'/>'; },
      brasLoin:  function(j){ return '<path d="M130 102 Q146 108 148 136 L150 184 L139 186 L135 138Z" fill="'+j.peau+'"'+T_O()+'/>' + T_SH('M140 110 Q146 120 148 136 L150 184 L144 185Z'); },
      mainLoin:  function(j){ return '<circle cx="145" cy="192" r="7.5" fill="'+j.peau+'"'+T_O()+'/>'; },
      torse:     function(j){ return '<path d="M84 98 Q110 90 136 100 L140 190 Q112 198 80 190Z" fill="#5b6275"'+T_O()+'/>' + T_SH('M118 94 Q128 96 136 100 L140 190 Q128 194 118 195Z'); },
      brasPres:  function(j){ return '<path d="M90 102 Q70 104 66 132 L62 190 L78 192 L82 136Z" fill="'+j.peau+'"'+T_O()+'/>'; },
      mainPres:  function(j){ return '<circle cx="70" cy="198" r="9" fill="'+j.peau+'"'+T_O()+'/>'; },
      tete: function(j){
        return '<rect x="104" y="82" width="15" height="18" fill="'+j.peau+'"'+T_O()+'/>'
          + '<path d="M112 34 Q134 36 133 60 Q133 68 137 73 L131 77 Q131 90 116 93 Q97 92 92 72 Q88 36 112 34Z" fill="'+j.peau+'"'+T_O()+'/>'
          + T_SH('M92 72 Q97 92 116 93 Q104 86 100 70Z')
          + '<path d="M106 56 l9 -2 M123 55 l7 1" stroke="'+T_INK+'" stroke-width="2.2" stroke-linecap="round"/>'
          + '<path d="M106 62 q5 -3 9 0" fill="none" stroke="'+T_INK+'" stroke-width="2.6" stroke-linecap="round"/><path d="M124 61 q3 -2 6 0" fill="none" stroke="'+T_INK+'" stroke-width="2.2" stroke-linecap="round"/>'
          + '<circle cx="111" cy="62.5" r="1.6" fill="'+T_INK+'"/><circle cx="127" cy="61.5" r="1.3" fill="'+T_INK+'"/>'
          + '<path d="M121 80 q5 1 8 -1" fill="none" stroke="'+T_INK+'" stroke-width="2" stroke-linecap="round"/>';
      },
      oreille: function(j){ return '<path d="M97 58 q-10 2 -8 12 q2 8 9 6z" fill="'+j.peau+'"'+T_O()+'/>'; }
    },
    coiffures: {
      courte: {
        dos: function(j){ return ''; },
        avant: function(j){ return '<path d="M90 66 Q84 30 114 29 Q138 30 135 54 Q126 42 110 45 Q100 50 99 66 Q95 60 90 66Z" fill="'+j.cheveux+'"'+T_O()+'/>'
          + '<path d="M100 72 Q104 92 117 94 Q131 91 131 78 Q124 86 114 85 Q104 83 100 72Z" fill="'+j.cheveux+'"'+T_O(1.6)+'/>'; }
      },
      queue: {
        dos: function(j){ return '<path d="M96 42 Q66 52 62 96 Q60 124 74 138 Q72 110 84 86 Q92 66 104 52Z" fill="'+j.cheveux+'"'+T_O()+'/>'; },
        avant: function(j){ return '<path d="M90 70 Q84 30 114 28 Q138 30 135 56 Q128 44 116 44 Q118 52 112 58 Q108 46 100 50 Q98 60 98 70 Q94 64 90 70Z" fill="'+j.cheveux+'"'+T_O()+'/>'
          + '<rect x="90" y="38" width="12" height="8" rx="3" transform="rotate(-30 96 42)" fill="'+T_OR+'"'+T_O(1.6)+'/>'; }
      }
    },
    // Pièces : chaque fonction de calque reçoit j (joueur). Les tissus prennent la couleur du joueur.
    objets: {
      tunique: {nom:"Tunique de toile",
        torse: function(j){ return '<path d="M84 98 Q110 90 136 100 L141 196 Q112 204 79 196Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M118 94 Q128 96 136 100 L141 196 Q128 200 118 201Z') + '<path d="M100 96 L110 112 L120 96" fill="none" stroke="'+T_INK+'" stroke-width="2"/><path d="M80 176 Q110 184 140 176" stroke="#8a6a44" stroke-width="4" fill="none"/>'; },
        brasPres: function(j){ return '<path d="M90 102 Q70 104 66 132 L64 150 L82 152 L82 136Z" fill="'+j.tissu+'"'+T_O()+'/>'; },
        brasLoin: function(j){ return '<path d="M130 102 Q146 108 148 136 L148 150 L136 150 L135 138Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M140 110 Q146 120 148 136 L148 150 L142 150Z'); }},
      pourpoint: {nom:"Pourpoint matelassé",
        torse: function(j){ return '<path d="M83 96 Q110 88 137 98 L142 196 Q112 205 78 196Z" fill="'+j.tissu+'"'+T_O()+'/>' + '<path d="M90 120 L134 118 M88 142 L138 140 M86 164 L140 162 M110 96 L110 198" stroke="'+T_INK+'" stroke-width="1.2" opacity=".5"/>' + T_SH('M118 92 Q130 94 137 98 L142 196 Q128 202 118 202Z') + '<path d="M96 92 Q110 100 124 94 L122 102 Q110 108 98 100Z" fill="#2a2f3d"'+T_O(1.6)+'/>' + [112,130,148,166].map(function(y){ return '<circle cx="111" cy="'+y+'" r="2.4" fill="'+T_OR+'"/>'; }).join("") + '<path d="M79 176 Q110 186 141 176 L142 186 Q110 196 78 186Z" fill="#5a3a26"'+T_O(1.6)+'/><rect x="104" y="177" width="12" height="12" rx="2" fill="'+T_OR+'"'+T_O(1.4)+'/>'; },
        brasPres: function(j){ return '<path d="M90 101 Q68 103 65 132 L62 186 L79 188 L82 136Z" fill="'+j.tissu+'"'+T_O()+'/><path d="M63 170 L80 172" stroke="'+T_INK+'" stroke-width="1.2" opacity=".5"/>'; },
        brasLoin: function(j){ return '<path d="M130 101 Q147 107 149 136 L151 184 L139 186 L135 138Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M141 110 Q147 120 149 136 L151 184 L145 185Z'); }},
      cotte: {nom:"Cotte d'écailles",
        torse: function(j){ var sc = ''; for (var y=104;y<190;y+=9) for (var x=84+((y/9)%2)*5;x<140;x+=10) sc += '<path d="M'+x+' '+y+' q5 7 10 0" fill="none" stroke="#2a2f3d" stroke-width="1.3"/>';
          return '<path d="M83 96 Q110 88 137 98 L142 198 Q112 207 78 198Z" fill="#8c95a6"'+T_O()+'/>' + sc + T_SH('M118 92 Q130 94 137 98 L142 198 Q128 204 118 204Z') + '<path d="M79 178 Q110 188 141 178 L142 188 Q110 198 78 188Z" fill="#5a3a26"'+T_O(1.6)+'/><rect x="104" y="179" width="12" height="12" rx="2" fill="'+T_OR+'"'+T_O(1.4)+'/><path d="M82 98 Q70 92 64 108 Q72 120 88 116Z" fill="#a9b2c2"'+T_O()+'/>'; },
        brasPres: function(j){ return '<path d="M90 101 Q68 103 65 132 L62 186 L79 188 L82 136Z" fill="'+j.tissu+'"'+T_O()+'/>'; },
        brasLoin: function(j){ return '<path d="M130 101 Q147 107 149 136 L151 184 L139 186 L135 138Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M141 110 Q147 120 149 136 L151 184 L145 185Z'); }},
      manteau_heros: {nom:"Manteau du héros",
        dos: function(j){ return '<path d="M84 96 Q50 220 58 352 Q110 366 164 350 Q168 220 136 98Z" fill="#6e1426"'+T_O()+'/><path d="M58 352 Q110 366 164 350" fill="none" stroke="'+T_OR+'" stroke-width="4"/>'; },
        torse: function(j){ return '<path d="M83 96 Q110 88 137 98 L146 236 Q112 246 74 236Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M118 92 Q130 94 137 98 L146 236 Q130 242 118 243Z') + '<path d="M110 96 L110 240" stroke="'+T_OR+'" stroke-width="3"/><path d="M74 236 Q112 246 146 236" fill="none" stroke="'+T_OR+'" stroke-width="3"/><path d="M79 176 Q110 186 141 176 L142 186 Q110 196 78 186Z" fill="#3a2418"'+T_O(1.6)+'/><circle cx="110" cy="182" r="7" fill="'+T_OR+'"'+T_O(1.6)+'/><path d="M80 96 Q64 86 58 106 Q66 122 90 116Z" fill="'+T_OR+'"'+T_O()+'/><path d="M64 104 q8 6 20 4" stroke="'+T_INK+'" stroke-width="1.4" fill="none"/>'; },
        brasPres: function(j){ return '<path d="M90 101 Q68 103 65 132 L62 186 L79 188 L82 136Z" fill="'+j.tissu+'"'+T_O()+'/><path d="M62 180 L80 182" stroke="'+T_OR+'" stroke-width="3"/>'; },
        brasLoin: function(j){ return '<path d="M130 101 Q147 107 149 136 L151 184 L139 186 L135 138Z" fill="'+j.tissu+'"'+T_O()+'/>' + T_SH('M141 110 Q147 120 149 136 L151 184 L145 185Z'); }},
      braies: {nom:"Braies de toile",
        jambeLoin: function(j){ return '<path d="M112 186 L139 182 L135 326 L117 326Z" fill="#7d6a52"'+T_O()+'/>' + T_SH('M126 184 L139 182 L135 326 L127 326Z'); },
        jambePres: function(j){ return '<path d="M79 182 L115 188 L107 336 L85 336Z" fill="#8f7a5e"'+T_O()+'/><path d="M98 200 L96 330" stroke="'+T_INK+'" stroke-width="1.2" opacity=".4"/>'; }},
      chausses: {nom:"Chausses renforcées",
        jambeLoin: function(j){ return '<path d="M112 186 L139 182 L135 326 L117 326Z" fill="#2c3140"'+T_O()+'/>' + T_SH('M126 184 L139 182 L135 326 L127 326Z'); },
        jambePres: function(j){ return '<path d="M79 182 L115 188 L107 336 L85 336Z" fill="#363c4e"'+T_O()+'/><path d="M86 252 Q98 242 110 252 L108 272 Q97 280 87 272Z" fill="#8c95a6"'+T_O()+'/><circle cx="98" cy="262" r="2.5" fill="'+T_OR+'"/>'; }},
      souliers: {nom:"Souliers de cuir",
        piedLoin: function(j){ return '<path d="M116 320 h20 v14 l12 4 q3 6 -2 7 h-30z" fill="#5a3a26"'+T_O()+'/>'; },
        piedPres: function(j){ return '<path d="M85 330 h22 v14 l16 6 q4 7 -2 9 h-36z" fill="#6b4630"'+T_O()+'/>'; }},
      bottes_marche: {nom:"Bottes de marche",
        piedLoin: function(j){ return '<path d="M116 290 h21 v44 l12 4 q3 6 -2 7 h-31z" fill="#5a3a26"'+T_O()+'/>' + T_SH('M128 290 h9 v44 l-9 0Z'); },
        piedPres: function(j){ return '<path d="M84 296 h24 v48 l16 6 q4 7 -2 9 h-38z" fill="#6b4630"'+T_O()+'/><path d="M82 298 h28 v8 h-28z" fill="#3a2418"'+T_O(1.6)+'/>'; }},
      bottes_acier: {nom:"Bottes d'acier",
        piedLoin: function(j){ return '<path d="M115 284 h23 v50 l12 4 q3 6 -2 7 h-33z" fill="#7d8697"'+T_O()+'/>' + T_SH('M128 284 h10 v50 l-10 0Z'); },
        piedPres: function(j){ return '<path d="M83 290 h26 v54 l16 6 q4 7 -2 9 h-40z" fill="#a3acbc"'+T_O()+'/><path d="M83 290 h26 l2 10 h-30z" fill="'+T_OR+'"'+T_O(1.6)+'/><path d="M90 316 L104 312" stroke="'+T_INK+'" stroke-width="1.4"/>'; }},
      capuche: {nom:"Capuche de voyageur",
        dos: function(j){ return '<path d="M84 50 Q70 90 78 108 L140 104 Q146 80 134 48Z" fill="#2a3346"'+T_O()+'/>'; },
        coiffe: function(j){ return '<path d="M88 72 Q80 24 114 22 Q144 24 138 60 L136 70 Q130 42 112 42 Q96 44 94 72Z" fill="#33405a"'+T_O()+'/>' + T_SH('M124 24 Q144 30 138 60 L136 70 Q132 46 124 42Z'); }},
      casque: {nom:"Casque à nasal",
        coiffe: function(j){ return '<path d="M88 60 Q86 24 113 22 Q140 24 137 58 Q114 52 88 60Z" fill="#9aa3b3"'+T_O()+'/><path d="M88 60 Q114 52 137 58 L137 64 Q114 58 88 66Z" fill="'+T_OR+'"'+T_O(1.6)+'/><path d="M128 60 l3 22 l-5 0 l-2 -22z" fill="#9aa3b3"'+T_O(1.6)+'/>' + T_SH('M118 23 Q140 26 137 58 L124 56Z'); }},
      couronne_or: {nom:"Couronne de feuilles d'or",
        coiffe: function(j){ var f = ''; for (var i=0;i<7;i++){ var x = 94 + i*6.5, y = 44 - Math.sin(i/6*Math.PI)*8; f += '<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="5" ry="2.6" transform="rotate('+(-40+i*12)+' '+x.toFixed(1)+' '+y.toFixed(1)+')" fill="'+T_OR+'"'+T_O(1.2)+'/>'; } return '<path d="M90 52 Q112 40 136 50" fill="none" stroke="#b8862f" stroke-width="3"/>' + f; }},
      gants_cuir: {nom:"Gants de cuir",
        mainLoin: function(j){ return '<path d="M137 182 h16 l-1 14 q-7 8 -14 0z" fill="#6b4630"'+T_O()+'/>'; },
        mainPres: function(j){ return '<path d="M60 186 h20 l-1 16 q-9 9 -18 0z" fill="#7a5236"'+T_O()+'/>'; }},
      gantelets: {nom:"Gantelets",
        mainLoin: function(j){ return '<path d="M136 176 h18 l-1 20 q-8 8 -16 0z" fill="#7d8697"'+T_O()+'/>'; },
        mainPres: function(j){ return '<path d="M59 178 h22 l-1 24 q-10 9 -20 0z" fill="#a3acbc"'+T_O()+'/><path d="M58 178 h24 v6 h-24z" fill="'+T_OR+'"'+T_O(1.4)+'/>'; }},
      epee_courte: {nom:"Épée courte",
        armeD: function(j){ return '<path d="M142 196 L176 92 L182 94 L150 198Z" fill="#cfd8e3"'+T_O(1.8)+'/><path d="M136 190 L160 200" stroke="#5a3a26" stroke-width="6" stroke-linecap="round"/><path d="M144 200 L140 218" stroke="#3a2418" stroke-width="5" stroke-linecap="round"/>'; }},
      lame_runique: {nom:"Lame runique",
        armeD: function(j){ return '<defs><linearGradient id="lr" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#9ee7ff"/><stop offset="1" stop-color="#e8fbff"/></linearGradient></defs><path d="M142 196 L184 40 L192 44 L151 199Z" fill="url(#lr)"'+T_O(1.8)+'/><path d="M156 160 l4 -6 M162 136 l4 -6 M168 112 l4 -6 M174 88 l4 -6" stroke="#2fb8e0" stroke-width="2.4" stroke-linecap="round"/><path d="M132 188 L164 202" stroke="'+T_OR+'" stroke-width="7" stroke-linecap="round"/><path d="M144 200 L140 220" stroke="#3a2418" stroke-width="5" stroke-linecap="round"/><circle cx="139" cy="224" r="4" fill="'+T_OR+'"'+T_O(1.4)+'/>'; }},
      rondache: {nom:"Rondache en bois",
        armeG: function(j){ return '<circle cx="58" cy="196" r="30" fill="#7a5232"'+T_O()+'/><path d="M34 182 Q58 176 82 182 M30 198 Q58 192 86 198 M34 214 Q58 208 82 214" stroke="#3a2418" stroke-width="1.4" fill="none"/><circle cx="58" cy="196" r="30" fill="none" stroke="#8c95a6" stroke-width="4"/><circle cx="58" cy="196" r="7" fill="#a3acbc"'+T_O(1.6)+'/>'; }},
      grimoire: {nom:"Grimoire",
        armeG: function(j){ return '<path d="M44 182 L76 176 L80 218 L48 224Z" fill="#5c1a2b"'+T_O()+'/><path d="M48 224 L80 218 L82 222 L50 228Z" fill="#e9dfc8"'+T_O(1.4)+'/><path d="M56 192 L70 189 L72 205 L58 208Z" fill="none" stroke="'+T_OR+'" stroke-width="2"/><circle cx="64" cy="198" r="3" fill="'+T_OR+'"/>'; }},
      pavois: {nom:"Pavois du gardien",
        armeG: function(j){ return '<path d="M30 146 L84 138 L88 222 Q80 262 56 274 Q30 258 26 220Z" fill="'+j.tissu+'"'+T_O()+'/><path d="M30 146 L84 138 L88 222 Q80 262 56 274 Q30 258 26 220Z" fill="none" stroke="'+T_OR+'" stroke-width="4"/><path d="M57 160 L57 258 M30 196 L86 190" stroke="'+T_OR+'" stroke-width="5"/><circle cx="57" cy="194" r="9" fill="'+T_OR+'"'+T_O(1.6)+'/>' + T_SH('M57 142 L84 138 L88 222 Q80 262 57 272Z'); }},
      anneau_cuivre: {nom:"Anneau de cuivre", bague: '#c98a4b'},
      chevaliere: {nom:"Chevalière", bague: T_OR},
      clou_argent: {nom:"Clou d'argent", boucle: '#dfe6ee'},
      pendant_rubis: {nom:"Pendant de rubis", boucle: '#d62846'}
    },
    // Emblème du skill favori (rappel discret à côté du perso)
    cases: {chapeau:"Chapeau", boucle1:"Boucle d'oreille", boucle2:"Boucle d'oreille", haut:"Haut", gants:"Gants", bague1:"Bague", bague2:"Bague", pantalon:"Pantalon", chaussures:"Chaussures", mainG:"Main gauche", mainD:"Main droite"},
    icoCases: {
      chapeau:'<path d="M3 17h18M6 17c0-6 2-10 6-10s6 4 6 10"/>',
      boucle:'<circle cx="12" cy="5" r="2"/><path d="M12 7v3M9 13l3-3 3 3-3 6z"/>',
      haut:'<path d="M8 4l-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3c-1 2-2 3-4 3s-3-1-4-3z"/>',
      gants:'<path d="M7 21v-9l-2-3 1-2 3 3V4h2v6V3h2v7V4h2v7l2-3 1 1-2 6v6z"/>',
      bague:'<circle cx="12" cy="15" r="5"/><path d="M10 8l2-4 2 4z"/>',
      pantalon:'<path d="M6 3h12l1 18h-5l-2-11-2 11H5z"/>',
      chaussures:'<path d="M7 3h5v11l7 3v4H5v-4l2-1z"/>',
      mainD:'<path d="M18 3l3 0 0 3-11 11-3-3zM5 15l4 4M4 20l3-3"/>',
      mainG:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'
    },
    rarete: function(niveau){ return niveau >= 180 ? {nom:"légendaire", c:"#e8b44a"} : niveau >= 120 ? {nom:"épique", c:"#b07ae8"} : niveau >= 60 ? {nom:"rare", c:"#4fa3f0"} : niveau >= 10 ? {nom:"peu commun", c:"#5fc48a"} : {nom:"commun", c:"#8a91a3"}; },
    // ---------- Plaque du nom (viewBox 0 0 340 124) ----------
    ornements: [
      {nom:"Simple",    parts:[]},
      {nom:"Clous",     parts:["clous"]},
      {nom:"Ruban",     parts:["clous","ruban"]},
      {nom:"Lauriers",  parts:["lauriers","ruban"]},
      {nom:"Soleil",    parts:["soleil","clous"]},
      {nom:"Étendards", parts:["etendards","ruban","clous"]},
      {nom:"Couronne",  parts:["lauriers","cadre","couronne"]},
      {nom:"Comète",    parts:["soleil","cadre","ruban","etoiles"]},
      {nom:"Légende",   parts:["soleil","lauriers","cadre","gemmes","ruban","couronne"]},
      {nom:"Mythe",     parts:["halo","soleil","lauriers","etendards","cadre","gemmes","ruban","couronne","etoiles"]}
    ],
    polices: [
      {nom:"Gravée",      css:"'Cinzel', serif", poids:700},
      {nom:"Élancée",     css:"'Marcellus SC', serif", poids:400},
      {nom:"Manuscrite",  css:"'IM Fell English SC', serif", poids:400},
      {nom:"Onciale",     css:"'Uncial Antiqua', serif", poids:400},
      {nom:"Chevalier",   css:"'MedievalSharp', serif", poids:400},
      {nom:"Gothique",    css:"'Pirata One', serif", poids:400},
      {nom:"Runique",     css:"'Almendra SC', serif", poids:400},
      {nom:"Royale",      css:"'Cinzel Decorative', serif", poids:700}
    ],
    plaques: [
      {nom:"Nuit",     fond:"#231f33"},
      {nom:"Ardoise",  fond:"#2f3e46"},
      {nom:"Bordeaux", fond:"#5c1a2b"},
      {nom:"Forêt",    fond:"#1f4d3a"},
      {nom:"Royal",    fond:"#1d2f6f"},
      {nom:"Or",       fond:"#7a5a12"}
    ],
    plaque: function(j, orn, pl, id){
      var C = j.couleur, C2 = j.couleur2, has = {}; (orn.parts||[]).forEach(function(k){ has[k] = 1; });
      var s = '', i, a;
      if (has.halo) s += '<defs><radialGradient id="ph'+id+'"><stop offset=".4" stop-color="'+C2+'" stop-opacity=".6"/><stop offset="1" stop-color="'+C2+'" stop-opacity="0"/></radialGradient></defs><ellipse cx="170" cy="62" rx="170" ry="62" fill="url(#ph'+id+')"/>';
      if (has.soleil){ for (i=0;i<11;i++){ a = Math.PI*(1.08 + 0.84*i/10); s += '<path d="M170 34 L'+(170+70*Math.cos(a-0.06)).toFixed(1)+' '+(34+48*Math.sin(a-0.06)).toFixed(1)+' L'+(170+70*Math.cos(a+0.06)).toFixed(1)+' '+(34+48*Math.sin(a+0.06)).toFixed(1)+'Z" fill="'+OR+'"'+st(2)+'/>'; } }
      if (has.lauriers){ [1,-1].forEach(function(m){ for (i=0;i<6;i++){ var t = i/5, x = 170 + m*(132 + 20*Math.sin(t*Math.PI*0.9)), y = 100 - t*76, r = (m>0 ? -1 : 1)*(30 + 40*t);
        s += '<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="12" ry="6" transform="rotate('+(m*(-60+70*t)).toFixed(0)+' '+x.toFixed(1)+' '+y.toFixed(1)+')" fill="#6ab04c"'+st(2)+'/>'; } }); }
      if (has.etendards){ s += '<path d="M24 16 v100" stroke="'+O+'" stroke-width="5"/><path d="M26 20 h26 l-8 14 8 14 h-26z" fill="'+C+'"'+st(2.5)+'/><path d="M316 16 v100" stroke="'+O+'" stroke-width="5"/><path d="M314 20 h-26 l8 14 -8 14 h26z" fill="'+C+'"'+st(2.5)+'/><circle cx="24" cy="14" r="4" fill="'+OR+'"'+st(2)+'/><circle cx="316" cy="14" r="4" fill="'+OR+'"'+st(2)+'/>'; }
      s += '<rect x="40" y="30" width="260" height="64" rx="14" fill="'+pl.fond+'" stroke="'+(has.cadre ? OR : has.clous ? C : '#8a8fa3')+'" stroke-width="'+(has.cadre ? 6 : 4)+'"/>';
      if (has.cadre) s += '<rect x="47" y="37" width="246" height="50" rx="9" fill="none" stroke="'+OR+'" stroke-width="1.5" opacity=".7"/>';
      if (has.clous) [[50,40],[290,40],[50,84],[290,84]].forEach(function(p){ s += '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4.5" fill="'+OR+'"'+st(1.5)+'/>'; });
      if (has.gemmes) [[40,62],[300,62]].forEach(function(p){ s += '<path d="M'+p[0]+' '+(p[1]-11)+' l9 11 -9 11 -9 -11z" fill="#e63946"'+st(2)+'/>'; });
      if (has.ruban) s += '<path d="M84 90 h172 l14 18 -22 -3 -4 13 -76 -8 -76 8 -4 -13 -22 3z" fill="'+C+'"'+st(2.5)+'/>';
      if (has.couronne) s += '<path d="M146 32 L150 10 L160 22 L170 4 L180 22 L190 10 L194 32Z" fill="'+OR+'"'+st(2.5)+'/><circle cx="170" cy="24" r="3.5" fill="#e63946"/>';
      if (has.etoiles) s += etoile(16,40,8,OR) + etoile(326,82,8,OR) + etoile(30,104,5,"#fff") + etoile(312,22,5,"#fff");
      return s;
    }
  };
})();
