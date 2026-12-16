/*!
 * Calcul malin — PERSONNAGES (module autonome, sans dépendance)
 * Même style que Cimo : corps rond, contour violet épais (#5b3fc0), ventre clair, joues roses,
 * yeux en pastille avec reflet, 3 humeurs (n = normal, g = content, b = oups).
 *
 * ─── UTILISATION RAPIDE ───────────────────────────────────────────────────────
 *   // 1) Image fixe (vestiaire, collection, avatar…) → renvoie une chaîne <svg>
 *   el.innerHTML = CMPersos.svg("renard", {skin:"neige", mood:"g", acc:{tete:"couronne:jaune"}});
 *   el.innerHTML = CMPersos.svg("panda", {vue:"tete"});          // cadrage "tête" pour pastilles/avatars
 *
 *   // 2) Personnage vivant (respire, cligne des yeux, s'anime) → renvoie un contrôleur
 *   const p = CMPersos.mount("#slot", "hibou");                   // élément ou sélecteur
 *   p.play("jump"); p.play();                                     // animation précise ou au hasard
 *   p.set({mood:"g"}); p.set({skin:"nuit", acc:{visage:null}});   // changer humeur / skin / équipement
 *   p.talk(true); p.talk(false);                                  // bouche qui parle (cinématique, bulles)
 *   p.destroy();
 *
 *   // 3) Catalogue pour le vestiaire / la collection
 *   CMPersos.persos       → [{id,nom,role,skins:[{id,nom}],accDefaut}]
 *   CMPersos.accessoires  → [{id,nom,slot,couleurs:[…],couleurDef}]
 *   // Vue 3/4 (personnage légèrement tourné et incliné, équipements réorientés) : ajouter  vue:"3q"
 *   CMPersos.svg("renard", {vue:"3q", acc:{tete:"casquette:bleu"}});   CMPersos.mount("#slot","renard",{vue:"3q"});
 *   CMPersos.animations   → ["walk","jump","spin","salto","stars","wave","shake","dance","pop"]
 *   // Orientation : vue:"face" (défaut) | "3q" (3/4 vers la droite) | "3qg" (3/4 vers la gauche, miroir de "3q")
 *   CMPersos.svg("lapin", {vue:"3qg"});   CMPersos.vues → ["face","3q","3qg"]
 *   var c = CMPersos.mount("#slot","cimo");  c.turn();            // tourne (petite animation) : face → 3/4 droite → 3/4 gauche → face…
 *   c.turn("3qg");  c.vue("3q");  c.state.vue;                      // vue précise animée / changée sans animation / vue actuelle
 *   // Pièces mobiles (animées en continu, plus vives pendant walk/jump/dance) : oreilles .cmp-ear, queue .cmp-tail, ailes du dragon .cmp-wg, mains .cmp-hl/.cmp-hr, pieds .cmp-ft
 *
 * Équipement : acc = {tete, visage, cou}. Valeur "id" ou "id:couleur" (ex. "casquette:bleu"), null = rien.
 * Humeurs : "n" | "g" | "b".   Tout est préfixé « cmp- » / « CMPersos » : aucun conflit avec le jeu.
 * Respecte prefers-reduced-motion (aucune animation si l'enfant l'a demandé).
 *
 * ─── v1.1 : cadrage automatique + noms plus précis ───────────────────────────────
 *   CMPersos.svg("lapin", {cadre:"auto"})                        // personnage CENTRÉ dans son cadre, rien de coupé (oreilles de lapin, girafe…)
 *   CMPersos.svg("lion", {vue:"tete", cadre:"auto", acc:{tete:"couronne:jaune"}}) // pastille CARRÉE centrée sur la tête, équipement compris
 *   CMPersos.mount("#slot", "renard", {cadre:"auto", marge:30})  // marge = hauteur réservée au-dessus pour un chapeau (défaut 30)
 *   Les attributs posés sur chaque <svg> s'appellent maintenant data-cmp-perso (id du personnage) et data-cmp-mood (n|g|b).
 *   Le personnage « singe » s'appelle « Singe » (ancien nom : Kong).
 */
(function (root) {
  "use strict";

  /* ───────────────────────── outils ───────────────────────── */
  var S = "#5b3fc0", DK = "#2b1f5c", uidN = 0;
  function rgb(h) { h = h.replace("#", ""); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function shade(h, k) { // k<0 plus foncé, k>0 plus clair
    return "#" + rgb(h).map(function (v) {
      v = Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
      return (v < 16 ? "0" : "") + v.toString(16);
    }).join("");
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function reduced() { return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion:reduce)").matches; }
  var LW = ' stroke-width="5" stroke-linejoin="round"';
  function ell(cx, cy, rx, ry, fill, stroke, extra) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '"' + LW : "") + (extra || "") + "/>";
  }
  function star(cx, cy, r, fill) {
    var p = [], i, a;
    for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var rr = i % 2 ? r * .45 : r; p.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1)); }
    return '<polygon points="' + p.join(" ") + '" fill="' + fill + '"/>';
  }
  /* toutes les queues sont à GAUCHE (le personnage regarde à droite en 3/4) : on retourne le groupe .cmp-tail */
  function leftTail(s, t) { return s.replace(/<g class="cmp-tail"([^>]*)>([\s\S]*?)<\/g>/g, '<g class="cmp-tail"$1><g transform="translate(200 0) scale(-1 1)' + (t ? " " + t : "") + '">$2</g></g>'); }
  /* paire d'oreilles articulées : proche (N) et lointaine (F, retournée), pivot à la base de l'oreille */
  function earPair(ear, ox, oy) {
    var st = ' style="transform-origin:' + ox + 'px ' + oy + 'px"';
    return '<g class="cmp-ear cmp-earN"' + st + '>' + ear + "</g>" + mirror('<g class="cmp-ear cmp-earF"' + st + '>' + ear + "</g>");
  }
  function mirror(inner) { return '<g transform="translate(200 0) scale(-1 1)">' + inner + "</g>"; }

  /* ───────────────────────── couleurs d'équipement [fond, contour, clair] ───────────────────────── */
  var COUL = {
    rose: ["#ff5fae", "#9c1555", "#ffd1e8"], bleu: ["#4f9dff", "#1f4fa8", "#cfe5ff"],
    jaune: ["#ffc83d", "#a8730b", "#fff0b8"], vert: ["#4fd18b", "#1f7a4c", "#d1f7e3"],
    violet: ["#8a5cf0", "#3b1a82", "#e3d6ff"], rouge: ["#ff5d5d", "#a31f2b", "#ffd0d0"],
    orange: ["#ff8a2a", "#9a3f0a", "#ffd2a0"], marron: ["#b07a44", "#6d4524", "#dcb27e"], sable: ["#ecd9a8", "#8a5a3c", "#fff3d0"]
  };

  /* ───────────────────────── équipements ─────────────────────────
     draw(c, P) → c = [fond, contour, clair], P = personnage (positions des yeux). */
  function eyesOf(P) { var e = P.eye || {}; return { x: e.x || [78, 122], y: e.y || 120, r: e.disc || e.r || 9 }; }
  /* rayon des verres : proportionnel à l'œil de chaque personnage (yeux ronds ×1,65 ; grands yeux à disque : disque + 5),
     limité par l'écart entre les yeux. P.glassR = valeur imposée pour un personnage (ex. panda : taches autour des yeux). */
  function lensR(P) {
    var e = eyesOf(P), sep = e.x[1] - e.x[0], base = P.glassR || (P.eye && P.eye.disc ? e.r + 5 : e.r * 1.65);
    return Math.min(base, sep / 2 - 4);
  }
  var ACC = {
    /* —— tête —— */
    bonnet: {
      nom: "Bonnet", slot: "tete", def: "rose", draw: function (c) {
        return '<path d="M40 88C42 28 158 28 160 88Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<rect x="36" y="82" width="128" height="22" rx="11" fill="' + c[2] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<circle cx="100" cy="38" r="13" fill="#fff" stroke="' + c[1] + '"' + LW + '/>';
      }
    },
    bonnet_rayures: {
      nom: "Bonnet rayé", slot: "tete", def: "rouge", draw: function (c, P, g) {
        var id = g + "br", dome = "M40 88C42 28 158 28 160 88Z", s = '<clipPath id="' + id + '"><path d="' + dome + '"/></clipPath><path d="' + dome + '" fill="' + c[0] + '"/><g clip-path="url(#' + id + ')">', x;
        for (x = 32; x < 170; x += 16) s += '<rect x="' + x + '" y="30" width="8" height="64" fill="' + c[2] + '"/>';
        return s + '</g><path d="' + dome + '" fill="none" stroke="' + c[1] + '"' + LW + '/>' +
          '<rect x="36" y="82" width="128" height="22" rx="11" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M56 88V98M72 88V98M88 88V98M104 88V98M120 88V98M136 88V98M148 88V98" stroke="' + c[1] + '" stroke-width="3" stroke-linecap="round" opacity=".35"/>' +
          '<circle cx="100" cy="42" r="13" fill="#fff" stroke="' + c[1] + '"' + LW + '/>';
      }
    },
    bonnet_motif: {
      nom: "Bonnet à motifs", slot: "tete", def: "bleu", draw: function (c, P, g) {
        var id = g + "bm", dome = "M40 88C42 28 158 28 160 88Z", s = '<clipPath id="' + id + '"><path d="' + dome + '"/></clipPath><path d="' + dome + '" fill="' + c[0] + '"/><g clip-path="url(#' + id + ')">', x;
        s += '<rect x="30" y="62" width="140" height="16" fill="' + c[2] + '"/>';
        for (x = 36; x < 170; x += 16) s += '<path d="M' + x + ' 70l6 -6.5l6 6.5l-6 6.5z" fill="' + c[0] + '"/>';
        s += '<path d="M30 62H170M30 78H170" stroke="' + c[1] + '" stroke-width="2.6" opacity=".55"/>';
        s += '<path d="M100 47l3 4.5l5 -.5l-2.5 4.5l2.5 4l-5 -.5l-3 4.5l-3 -4.5l-5 .5l2.5 -4l-2.5 -4.5l5 .5z" fill="' + c[2] + '"/>';
        return s + '</g><path d="' + dome + '" fill="none" stroke="' + c[1] + '"' + LW + '/>' +
          '<rect x="36" y="82" width="128" height="22" rx="11" fill="' + c[2] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M56 88V98M72 88V98M88 88V98M104 88V98M120 88V98M136 88V98M148 88V98" stroke="' + c[1] + '" stroke-width="3" stroke-linecap="round" opacity=".3"/>' +
          '<circle cx="100" cy="42" r="13" fill="#fff" stroke="' + c[1] + '"' + LW + '/>';
      }
    },
    citrouille: {
      nom: "Bonnet citrouille", slot: "tete", def: "orange", draw: function (c) {
        function lobe(cx, rx, ry, f) { return '<ellipse cx="' + cx + '" cy="60" rx="' + rx + '" ry="' + ry + '" fill="' + f + '" stroke="' + c[1] + '"' + LW + '/>'; }
        var d = shade(c[0], -.12);
        return '<g transform="translate(100 100) scale(.74) translate(-100 -94)">' + lobe(68, 27, 34, d) + lobe(132, 27, 34, d) + lobe(85, 24, 36, c[0]) + lobe(115, 24, 36, c[0]) + lobe(100, 21, 37, shade(c[0], .08)) +
          '<path d="M56 50Q50 62 55 74" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M106 24Q124 14 128 28Q116 30 106 30Z" fill="#7ad560" stroke="' + c[1] + '" stroke-width="3.5" stroke-linejoin="round"/>' +
          '<path d="M93 32Q91 16 97 6L109 6Q109 20 107 32Z" fill="#5fbf4a" stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round"/></g>';
      }
    },
    chevalier: {
      nom: "Casque de chevalier", slot: "tete", def: "rouge", draw: function (c) {
        var m = "#cfd8ea", d = "#9fb0cc";
        return '<g transform="translate(0 -9)">' +
          '<path d="M92 54C80 22 116 8 142 24C128 26 124 40 114 54Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round"/><path d="M100 52C96 34 108 24 122 24" fill="none" stroke="' + c[2] + '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M42 100C40 38 160 38 158 100Z" fill="' + m + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M62 78Q70 56 98 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M100 44V92" stroke="' + d + '" stroke-width="4" opacity=".8"/>' +
          '<path d="M36 94Q100 112 164 94L164 108Q100 126 36 108Z" fill="' + d + '" stroke="' + S + '"' + LW + '/>' +
          '<rect x="95" y="108" width="10" height="26" rx="5" fill="' + m + '" stroke="' + S + '" stroke-width="4"/>' +
          '<path d="M38 108H54L57 142Q44 144 38 128Z" fill="' + m + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/><path d="M162 108H146L143 142Q156 144 162 128Z" fill="' + m + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<circle cx="58" cy="102" r="3" fill="#ffd75a"/><circle cx="142" cy="102" r="3" fill="#ffd75a"/><circle cx="100" cy="104" r="3.4" fill="#ffd75a"/></g>';
      }
    },
    ninja: {
      handsAbove: true, nom: "Cagoule de ninja", slot: "tete", def: "rouge", draw: function (c) {
        return '<path fill-rule="evenodd" d="M100 52A68 68 0 1 1 99.9 52ZM100 92A52 33 0 1 0 100.1 92Z" fill="#2a3358" stroke="' + S + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<path d="M50 92Q24 80 4 90Q18 98 10 112Q30 108 48 104Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M42 86Q100 62 158 86L158 102Q100 80 42 102Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<rect x="78" y="76" width="44" height="22" rx="5" fill="#cfd8ea" stroke="#5b6a8a" stroke-width="3.5"/><path d="M92 94L100 80L108 94M92 86H108" fill="none" stroke="#5b6a8a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
      }
    },
    viking: {
      nom: "Casque de viking", slot: "tete", def: "jaune", draw: function (c) {
        return '<g transform="translate(0 -9)">' +
          '<path d="M44 88C28 82 18 62 20 40C34 54 46 62 56 72Z" fill="#fff0c8" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/><path d="M156 88C172 82 182 62 180 40C166 54 154 62 144 72Z" fill="#fff0c8" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<path d="M42 100C40 38 160 38 158 100Z" fill="#b98a5c" stroke="' + S + '"' + LW + '/>' +
          '<path d="M62 78Q70 56 98 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
          '<path d="M36 94Q100 112 164 94L164 108Q100 126 36 108Z" fill="' + c[0] + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M100 98V76" stroke="' + c[0] + '" stroke-width="9" stroke-linecap="round"/>' +
          '<circle cx="62" cy="103" r="3" fill="' + c[2] + '"/><circle cx="138" cy="103" r="3" fill="' + c[2] + '"/><circle cx="100" cy="106" r="3.4" fill="' + c[2] + '"/><circle cx="80" cy="105" r="3" fill="' + c[2] + '"/><circle cx="120" cy="105" r="3" fill="' + c[2] + '"/></g>';
      }
    },
    astronaute: {
      handsAbove: true, nom: "Casque d'astronaute", slot: "tete", def: "bleu", draw: function (c) {
        return '<path d="M100 52V34" stroke="' + S + '" stroke-width="9" stroke-linecap="round"/><path d="M100 52V34" stroke="#f4f6fb" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="30" r="7" fill="' + c[0] + '" stroke="' + S + '" stroke-width="4"/>' +
          '<path fill-rule="evenodd" d="M34 108A66 56 0 1 1 166 108A66 56 0 1 1 34 108ZM50 122A50 36 0 1 1 150 122A50 36 0 1 1 50 122Z" fill="#f4f6fb" stroke="' + S + '"' + LW + '/>' +
          '<ellipse cx="100" cy="122" rx="50" ry="36" fill="#9fd4ff" fill-opacity=".2" stroke="#c3cde3" stroke-width="3"/>' +
          '<path d="M62 106Q68 94 84 90" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>' +
          '<circle cx="36" cy="112" r="8" fill="' + c[0] + '" stroke="' + S + '" stroke-width="4"/><circle cx="164" cy="112" r="8" fill="' + c[0] + '" stroke="' + S + '" stroke-width="4"/>' +
          '<path d="M52 66Q66 54 84 50" fill="none" stroke="#c3cde3" stroke-width="4" stroke-linecap="round"/>';
      }
    },
    pompier: {
      nom: "Casque de pompier", slot: "tete", def: "rouge", draw: function (c) {
        var d = shade(c[0], -.2);
        return '<g transform="translate(0 -15)">' +
          '<path d="M30 100Q100 122 170 100Q172 112 100 128Q28 112 30 100Z" fill="' + d + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M42 103C40 38 160 38 158 103Q100 122 42 103Z" fill="' + c[0] + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M90 44Q100 36 110 44L112 108Q100 112 88 108Z" fill="' + d + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M64 80Q70 58 86 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>' +
          '<path d="M118 66H146V84Q132 96 118 84Z" fill="#ffd75a" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/><path d="M126 74L132 82L138 72" fill="none" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/></g>';
      }
    },
    samourai: {
      nom: "Casque de samouraï", slot: "tete", def: "rouge", draw: function (c) {
        var d = shade(c[0], -.12);
        return '<g transform="translate(0 -9)">' +
          '<path d="M36 100Q22 104 24 138Q42 124 52 108Z" fill="' + d + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/><path d="M164 100Q178 104 176 138Q158 124 148 108Z" fill="' + d + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<path d="M100 56C88 40 70 30 54 34C66 48 84 62 100 70C116 62 134 48 146 34C130 30 112 40 100 56Z" fill="#ffd75a" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<path d="M42 100C40 38 160 38 158 100Z" fill="#2a3358" stroke="' + S + '"' + LW + '/>' +
          '<path d="M62 78Q70 56 98 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M36 94Q100 112 164 94L164 106Q100 124 36 106Z" fill="' + d + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M82 70L100 58L118 70L100 82Z" fill="#ffd75a" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/></g>';
      }
    },
    aviateur: {
      nom: "Casque d'aviateur", slot: "tete", def: "marron", draw: function (c) {
        return '<path d="M38 104C34 36 166 36 162 104L160 134Q150 148 142 134L140 106Q100 114 60 106L58 134Q50 148 40 134Z" fill="' + c[0] + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M62 78Q70 56 98 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/>' +
          '<path d="M40 82Q100 62 160 82" fill="none" stroke="' + c[1] + '" stroke-width="7" stroke-linecap="round"/>' +
          '<g class="cmp-gl"><circle cx="78" cy="72" r="15" fill="#bfe6ff" stroke="' + c[1] + '" stroke-width="6"/></g><g class="cmp-gl"><circle cx="122" cy="72" r="15" fill="#bfe6ff" stroke="' + c[1] + '" stroke-width="6"/></g>' +
          '<g class="cmp-gl"><path d="M70 66Q74 60 80 60" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/></g><g class="cmp-gl"><path d="M114 66Q118 60 124 60" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/></g>';
      }
    },
    scaphandrier: {
      handsAbove: true, nom: "Scaphandre", slot: "tete", def: "orange", draw: function (c, P, g) {
        var id = g + "sc", s = "", i, a, bub = [[76, 150, 4.6, 0], [112, 153, 6, -.9], [94, 156, 3.6, -1.8], [126, 150, 4.2, -2.4], [64, 148, 3.4, -1.3]];
        s += '<path d="M100 54V40" stroke="' + S + '" stroke-width="12" stroke-linecap="round"/><path d="M100 54V40" stroke="#f0c060" stroke-width="6" stroke-linecap="round"/>';
        s += '<path fill-rule="evenodd" d="M34 110A66 58 0 1 1 166 110A66 58 0 1 1 34 110ZM52 120A48 40 0 1 1 148 120A48 40 0 1 1 52 120Z" fill="' + shade(c[0], -.06) + '" stroke="' + S + '"' + LW + '/>';
        s += '<ellipse cx="100" cy="120" rx="48" ry="40" fill="#9fd4ff" fill-opacity=".18"/>';
        s += '<path d="M64 74Q76 62 94 58" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>';
        /* bulles qui montent dans la vitre */
        s += '<clipPath id="' + id + '"><ellipse cx="100" cy="120" rx="44" ry="36"/></clipPath><g clip-path="url(#' + id + ')">';
        bub.forEach(function (b) { s += '<circle class="cmp-bub" style="animation-delay:' + b[3] + 's" cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="#d6f1ff" fill-opacity=".7" stroke="#5db4ec" stroke-width="1.8" opacity=".9"/>'; });
        s += "</g>";
        /* large anneau jaune + écrous */
        s += '<ellipse cx="100" cy="120" rx="48" ry="40" fill="none" stroke="' + S + '" stroke-width="13"/><ellipse cx="100" cy="120" rx="48" ry="40" fill="none" stroke="#f0c060" stroke-width="9"/>';
        s += '<ellipse cx="100" cy="120" rx="52.5" ry="44.5" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35"/>';
        for (i = 0; i < 12; i++) { a = i * Math.PI / 6 + Math.PI / 12; s += '<circle cx="' + (100 + 48 * Math.cos(a)).toFixed(1) + '" cy="' + (120 + 40 * Math.sin(a)).toFixed(1) + '" r="2.7" fill="#b07a1a" stroke="' + S + '" stroke-width="1.3"/><circle cx="' + (100 + 48 * Math.cos(a) - .7).toFixed(1) + '" cy="' + (120 + 40 * Math.sin(a) - .7).toFixed(1) + '" r=".8" fill="#fff0b8"/>'; }
        return s;
      }
    },
    cycliste: {
      nom: "Casque de cycliste", slot: "tete", def: "vert", draw: function (c) {
        return '<g transform="translate(0 -6)">' +
          '<path d="M40 102C38 40 162 40 160 102Q100 114 40 102Z" fill="' + c[0] + '" stroke="' + S + '"' + LW + '/>' +
          '<ellipse cx="72" cy="76" rx="6.5" ry="13" transform="rotate(-28 72 76)" fill="' + c[2] + '"/><ellipse cx="100" cy="66" rx="6.5" ry="13" fill="' + c[2] + '"/><ellipse cx="128" cy="76" rx="6.5" ry="13" transform="rotate(28 128 76)" fill="' + c[2] + '"/>' +
          '<path d="M52 104L50 150M148 104L150 150" stroke="' + S + '" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M46 98Q100 116 154 98L154 108Q100 126 46 108Z" fill="#fff" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/></g>';
      }
    },
    explorateur: {
      nom: "Casque d'explorateur", slot: "tete", def: "sable", draw: function (c) {
        return '<g transform="translate(0 -6)">' +
          '<ellipse cx="100" cy="98" rx="74" ry="16" fill="' + shade(c[0], -.1) + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M44 96C42 34 158 34 156 96Q100 108 44 96Z" fill="' + c[0] + '" stroke="' + S + '"' + LW + '/>' +
          '<path d="M46 88Q100 102 154 88L156 98Q100 110 44 98Z" fill="' + c[1] + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="100" cy="42" r="5" fill="' + shade(c[0], -.1) + '" stroke="' + S + '" stroke-width="3.5"/><path d="M64 74Q70 54 90 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/></g>';
      }
    },
    casquette: {
      nom: "Casquette", slot: "tete", def: "bleu", draw: function (c) {
        return '<path d="M46 92C48 40 152 40 154 92Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M100 44V90" stroke="' + c[1] + '" stroke-width="3" opacity=".35"/>' +
          '<path d="M38 96Q100 80 162 96Q164 112 100 114Q36 112 38 96Z" fill="' + c[2] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<circle cx="100" cy="46" r="5" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3.5"/>';
      }
    },
    couronne: {
      nom: "Couronne", slot: "tete", def: "jaune", draw: function (c) {
        return '<g transform="translate(0 -10)"><path d="M56 92L52 52L78 70L100 42L122 70L148 52L144 92Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<rect x="54" y="84" width="92" height="13" rx="6" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="4.5"/>' +
          '<circle cx="100" cy="64" r="5.5" fill="#ff5fae" stroke="' + c[1] + '" stroke-width="3"/>' +
          '<circle cx="52" cy="50" r="4" fill="#fff" stroke="' + c[1] + '" stroke-width="3"/><circle cx="148" cy="50" r="4" fill="#fff" stroke="' + c[1] + '" stroke-width="3"/>' +
          '<circle cx="100" cy="40" r="4" fill="#fff" stroke="' + c[1] + '" stroke-width="3"/></g>';
      }
    },
    magicien: {
      nom: "Chapeau de magicien", slot: "tete", def: "violet", draw: function (c) {
        return '<g transform="translate(0 -20) translate(100 98) scale(.86) translate(-100 -98)">' +
          /* bord (derrière) */
          '<ellipse cx="100" cy="98" rx="62" ry="12" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          /* cône : sa base arrondie recouvre le bord */
          '<path d="M60 96Q82 88 88 54Q92 22 120 4Q114 40 124 66Q134 86 140 96Q100 112 60 96Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M97 66Q95 52 101 38" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".28"/>' +
          /* ruban doré + nœud, devant */
          '<path d="M63 90Q100 106 137 90L130 76Q100 90 70 76Z" fill="#ffd75a" stroke="' + c[1] + '" stroke-width="4" stroke-linejoin="round"/>' +
          star(104, 50, 9, "#ffe27a") + star(113, 28, 4.5, "#fff") +
          '<g transform="translate(100 91) scale(1.3)">' +
          '<path d="M-2 4L-9 15L-1 13ZM2 4L9 15L1 13Z" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<ellipse cx="-10" cy="0" rx="10" ry="6.5" transform="rotate(-14 -10 0)" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3.5"/>' +
          '<ellipse cx="10" cy="0" rx="10" ry="6.5" transform="rotate(14 10 0)" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3.5"/>' +
          '<circle r="5" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="3.5"/></g></g>';
      }
    },
    toque: {
      nom: "Toque de diplômé", slot: "tete", def: "violet", draw: function (c) {
        return '<g transform="translate(0 -20)"><path d="M62 76V98Q100 114 138 98V76Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M24 66L100 40L176 66L100 92Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<circle cx="100" cy="66" r="5" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="3"/>' +
          '<path d="M100 66L158 70V96" stroke="#ffd75a" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M153 94h10l3 16h-16z" fill="#ffd75a" stroke="' + c[1] + '" stroke-width="3" stroke-linejoin="round"/></g>';
      }
    },
    noeud: {
      nom: "Nœud", slot: "tete", def: "rose", draw: function (c) {
        return '<g transform="translate(136 68) rotate(22)">' +
          '<ellipse cx="-17" cy="0" rx="16" ry="11" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5"/>' +
          '<ellipse cx="17" cy="0" rx="16" ry="11" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5"/>' +
          '<circle r="7.5" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="4.5"/></g>';
      }
    },
    /* —— visage —— */
    lunettes: {
      nom: "Lunettes rondes", slot: "visage", def: "violet", draw: function (c, P, g, q) {
        var e = eyesOf(P), x1 = e.x[0], x2 = e.x[1], r = lensR(P), y = e.y, w = 'stroke="' + c[1] + '" stroke-width="4.5"';
        return '<circle cx="' + x1 + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity=".22" ' + w + "/>" +
          '<circle cx="' + x2 + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity=".22" ' + w + "/>" +
          '<path d="M' + (x1 + r) + " " + (y - 1) + "Q100 " + (y - 6) + " " + (x2 - r) + " " + (y - 1) + '" fill="none" ' + w + ' stroke-linecap="round"/>' +
          (q ? "" : '<path d="M' + (x1 - r) + " " + (y - 3) + "L" + (x1 - r - 9) + " " + (y - 8) + "M" + (x2 + r) + " " + (y - 3) + "L" + (x2 + r + 9) + " " + (y - 8) + '" fill="none" ' + w + ' stroke-linecap="round"/>') +
          '<path d="M' + (x1 - r * .55) + " " + (y - r * .45) + "Q" + (x1 - r * .2) + " " + (y - r * .8) + " " + (x1 + r * .2) + " " + (y - r * .7) + '" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>';
      }
    },
    lunettes_coeur: {
      nom: "Lunettes cœur", slot: "visage", def: "rose", draw: function (c, P, g, q) {
        var e = eyesOf(P), x1 = e.x[0], x2 = e.x[1], r = Math.min(lensR(P) * 1.12, (x2 - x1 - 6) / 2.18), y = e.y, w = 'stroke="' + c[1] + '" stroke-width="4.5"';
        function heart(x) { return "M" + x + " " + (y + r * .95) + "C" + (x - r * 1.45) + " " + (y + r * .1) + " " + (x - r * 1.15) + " " + (y - r) + " " + x + " " + (y - r * .4) + "C" + (x + r * 1.15) + " " + (y - r) + " " + (x + r * 1.45) + " " + (y + r * .1) + " " + x + " " + (y + r * .95) + "Z"; }
        function lens(x) { return '<path d="' + heart(x) + '" fill="' + c[0] + '" fill-opacity=".42" ' + w + ' stroke-linejoin="round"/>' +
          '<path d="M' + (x - r * .78) + " " + (y - r * .35) + "Q" + (x - r * .6) + " " + (y - r * .75) + " " + (x - r * .2) + " " + (y - r * .7) + '" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>'; }
        return lens(x1) + lens(x2) +
          '<path d="M' + (x1 + r * 1.06) + " " + (y - r * .35) + "Q100 " + (y - r * .75) + " " + (x2 - r * 1.06) + " " + (y - r * .35) + '" fill="none" ' + w + ' stroke-linecap="round"/>' +
          (q ? "" : '<path d="M' + (x1 - r * 1.1) + " " + (y - r * .1) + "L" + (x1 - r * 1.1 - 8) + " " + (y - r * .5) + "M" + (x2 + r * 1.1) + " " + (y - r * .1) + "L" + (x2 + r * 1.1 + 8) + " " + (y - r * .5) + '" fill="none" ' + w + ' stroke-linecap="round"/>');
      }
    },
    lunettes_rock: {
      nom: "Lunettes rock", slot: "visage", def: "rouge", draw: function (c, P, g, q) {
        var e = eyesOf(P), x1 = e.x[0], x2 = e.x[1], r = Math.min(lensR(P), ((x2 - x1) / 2 - 3) / 1.06), y = e.y, yt = y - r * .7;
        function lens(x) {
          return '<path d="M' + (x - r * 1.05) + " " + yt + "L" + (x + r * 1.05) + " " + yt + "L" + (x + r * .95) + " " + (y + r * .15) + "Q" + (x + r * .8) + " " + (y + r * .85) + " " + (x + r * .3) + " " + (y + r * .85) + "L" + (x - r * .3) + " " + (y + r * .85) + "Q" + (x - r * .8) + " " + (y + r * .85) + " " + (x - r * .95) + " " + (y + r * .15) + 'Z" fill="' + DK + '" stroke="' + c[0] + '" stroke-width="5" stroke-linejoin="round"/>' +
            '<path d="M' + (x - r * .6) + " " + (y - r * .1) + "L" + (x - r * .15) + " " + (y - r * .5) + '" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>';
        }
        return lens(x1) + lens(x2) +
          '<path d="M' + (x1 - r * 1.1) + " " + (yt - .5) + "L" + (x2 + r * 1.1) + " " + (yt - .5) + '" stroke="' + c[0] + '" stroke-width="6.5" stroke-linecap="round"/>' +
          (q ? "" : '<path d="M' + (x1 - r * 1.1) + " " + (yt - .5) + "L" + (x1 - r * 1.1 - 9) + " " + (yt - 4) + "M" + (x2 + r * 1.1) + " " + (yt - .5) + "L" + (x2 + r * 1.1 + 9) + " " + (yt - 4) + '" stroke="' + c[0] + '" stroke-width="4.5" stroke-linecap="round"/>');
      }
    },
    lunettes_guirlande: {
      nom: "Lunettes guirlande", slot: "visage", def: "vert", draw: function (c, P, g, q) {
        var e = eyesOf(P), x1 = e.x[0], x2 = e.x[1], r = lensR(P), y = e.y, s = "", n = 10, i, k = 0, br = Math.max(2.5, Math.min(3.6, r * .2)),
          cols = [c[0], "#ffd75a", "#4fb4ff", "#ff6fae"], w = 'stroke="' + c[1] + '" stroke-width="3" fill="none" stroke-linecap="round"', halos = "", lamps = "";
        s += "<defs>" + cols.map(function (col, j) { return '<radialGradient id="' + g + "gl" + j + '"><stop offset="0" stop-color="' + col + '" stop-opacity=".95"/><stop offset=".45" stop-color="' + col + '" stop-opacity=".45"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient>'; }).join("") + "</defs>";
        s += '<circle cx="' + x1 + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity=".14" ' + w + "/>" + '<circle cx="' + x2 + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity=".14" ' + w + "/>" +
          '<path d="M' + (x1 + r) + " " + y + "Q100 " + (y - 5) + " " + (x2 - r) + " " + y + '" ' + w + "/>" +
          (q ? "" : '<path d="M' + (x1 - r) + " " + (y - 3) + "L" + (x1 - r - 10) + " " + (y - 9) + "M" + (x2 + r) + " " + (y - 3) + "L" + (x2 + r + 10) + " " + (y - 9) + '" ' + w + "/>");
        function bulb(x, y2) {
          var j = k % 4, d = ((k * 7) % 3) * -.6; k++;
          halos += '<circle class="cmp-halo" style="animation-delay:' + d.toFixed(2) + 's" cx="' + x.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="' + (br * 3.4).toFixed(1) + '" fill="url(#' + g + "gl" + j + ')" opacity=".7"/>';
          lamps += '<g class="cmp-bulb" style="animation-delay:' + d.toFixed(2) + 's"><circle cx="' + x.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="' + br + '" fill="' + cols[j] + '" stroke="' + DK + '" stroke-width="1.3"/><circle cx="' + (x - br * .3).toFixed(1) + '" cy="' + (y2 - br * .3).toFixed(1) + '" r="' + (br * .32).toFixed(1) + '" fill="#fff" opacity=".9"/></g>';
        }
        for (i = 0; i < n; i++) { var a = (i + .5) * 2 * Math.PI / n; bulb(x1 + r * Math.cos(a), y + r * Math.sin(a)); }
        for (i = 0; i < n; i++) { var a2 = (i + .5) * 2 * Math.PI / n + Math.PI / n; bulb(x2 + r * Math.cos(a2), y + r * Math.sin(a2)); }
        bulb(x1 - r - 10, y - 9); bulb(x2 + r + 10, y - 9);
        return s + halos + lamps;
      }
    },
    soleil: {
      nom: "Lunettes de soleil", slot: "visage", def: "rose", draw: function (c, P) {
        var e = eyesOf(P), x1 = e.x[0], x2 = e.x[1], r = lensR(P), y = e.y;
        function lens(x) { return '<rect x="' + (x - r) + '" y="' + (y - r * .75) + '" width="' + (2 * r) + '" height="' + (r * 1.45) + '" rx="' + (r * .55) + '" fill="' + DK + '" stroke="' + c[0] + '" stroke-width="4.5"/>' +
          '<path d="M' + (x - r * .5) + " " + (y - r * .25) + "L" + (x - r * .1) + " " + (y - r * .55) + '" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>'; }
        return lens(x1) + lens(x2) + '<path d="M' + (x1 + r) + " " + (y - 3) + "Q100 " + (y - 9) + " " + (x2 - r) + " " + (y - 3) + '" fill="none" stroke="' + c[0] + '" stroke-width="4.5" stroke-linecap="round"/>';
      }
    },
    /* —— cou —— */
    echarpe: {
      nom: "Écharpe", slot: "cou", def: "rouge", draw: function (c) {
        /* nouée sous le menton (juste sous la bouche) ; le bout qui pend est à gauche, court, entre la main et le pied */
        return '<path d="M60 166L84 172L83 192L59 190Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M60 178L83.5 183M59.5 185L83 189" stroke="' + c[2] + '" stroke-width="3.5" stroke-linecap="round"/>' +
          '<path d="M54 146Q100 170 146 146L152 164Q100 192 48 164Z" fill="' + c[0] + '" stroke="' + c[1] + '"' + LW + '/>' +
          '<path d="M68 158Q100 176 132 158" fill="none" stroke="' + c[2] + '" stroke-width="4" stroke-linecap="round" opacity=".9"/>';
      }
    },
    papillon: {
      nom: "Nœud papillon", slot: "cou", def: "rouge", draw: function (c) {
        return '<path d="M100 168L70 154Q64 168 70 182Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<path d="M100 168L130 154Q136 168 130 182Z" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<circle cx="100" cy="168" r="8" fill="' + c[2] + '" stroke="' + c[1] + '" stroke-width="4.5"/>';
      }
    }
  };

  /* ───────────────────────── personnages ─────────────────────────
     skins : a = clair (haut du dégradé), b = couleur de base, bel = ventre, + détails propres à chaque personnage. */
  var P = {};

  P.cimo = {
    nom: "Cimo", role: "Assistant", acc: { tete: "bonnet:rose" }, skinDef: "classique",
    skins: {
      classique: { nom: "Classique", a: "#fff", b: "#d9d0ff", bel: "#fff", hand: "#fff", foot: "#fff" },
      menthe: { nom: "Menthe", a: "#fff", b: "#c4f2de", bel: "#fff", hand: "#fff", foot: "#fff" },
      ciel: { nom: "Ciel", a: "#fff", b: "#c6e4ff", bel: "#fff", hand: "#fff", foot: "#fff" },
      soleil: { nom: "Soleil", a: "#fff", b: "#ffe8a8", bel: "#fff", hand: "#fff", foot: "#fff" }
    }
  };

  P.hibou = {
    nom: "Hibou", role: "Animal", acc: { visage: "lunettes:violet" }, skinDef: "classique",
    eye: { x: [74, 126], y: 122, disc: 18, pupil: 8 }, noCheeks: true,
    skins: {
      classique: { nom: "Sage", a: "#dcb88e", b: "#a9703f", bel: "#f6e6cc", face: "#f6e6cc", wing: "#8a5a3c", tuft: "#8a5a3c", foot: "#ffb02e" },
      neige: { nom: "Neige", a: "#ffffff", b: "#e3ecf7", bel: "#ffffff", face: "#ffffff", wing: "#cfdcf0", tuft: "#cfdcf0", foot: "#ffb02e" },
      nuit: { nom: "Nuit", a: "#a894ee", b: "#6a4fd0", bel: "#e3d6ff", face: "#d6c8fa", wing: "#4a35a8", tuft: "#4a35a8", foot: "#ffb02e" },
      or: { nom: "Or", shiny: true, a: "#ffe9a0", b: "#e8b032", bel: "#fff5d0", face: "#fff5d0", wing: "#c58a0a", tuft: "#c58a0a", foot: "#ff9a2e" }
    },
    back: function (k) {
      var t = '<path d="M50 84L44 40L82 64Z" fill="' + k.tuft + '" stroke="' + S + '"' + LW + '/>';
      return '<g class="cmp-ear cmp-earN" style="transform-origin:62px 78px">' + t + "</g>" + mirror('<g class="cmp-ear cmp-earF" style="transform-origin:62px 78px">' + t + "</g>");
    },
    face0: function (k) {
      return '<ellipse cx="100" cy="124" rx="48" ry="30" fill="' + k.face + '"/>' +
        '<path d="M80 160q6 7 12 0M92 160q6 7 12 0M104 160q6 7 12 0M86 170q6 7 12 0M98 170q6 7 12 0" fill="none" stroke="' + shade(k.bel, -.28) + '" stroke-width="3.2" stroke-linecap="round"/>';
    },
    face1: function () {
      return '<g class="cmp-beak"><path d="M91 138Q100 133 109 138L100 154Z" fill="#ffb02e" stroke="#a8520b" stroke-width="3.5" stroke-linejoin="round"/></g>';
    },
    mouth: function () { return ""; }
  };

  P.renard = {
    mouthDy: 3,
    nom: "Renard", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Roux", a: "#ffc48f", b: "#ff8a3d", bel: "#fff6ea", inn: "#ffd9c4", foot: "#c2531a", tip: "#fff6ea" },
      neige: { nom: "Neige", a: "#ffffff", b: "#dce8f8", bel: "#ffffff", inn: "#cfe0f5", foot: "#a9bfe0", tip: "#bcd0ee" },
      nuit: { nom: "Nuit", a: "#ab9df2", b: "#6a55c8", bel: "#e6defc", inn: "#cdbff7", foot: "#3b2f8a", tip: "#e6defc" },
      bonbon: { nom: "Bonbon", a: "#ffc9e4", b: "#ff7ab8", bel: "#fff0f7", inn: "#ffe0ef", foot: "#c23a7e", tip: "#fff0f7" }
    },
    back: function (k) {
      var ear = '<path d="M46 90Q36 42 48 26Q74 38 86 70Z" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><path d="M55 76Q50 50 54 40Q68 48 76 66Z" fill="' + k.inn + '"/>';
      var earN = '<g class="cmp-ear cmp-earN" style="transform-origin:66px 84px">' + ear + "</g>", earF = '<g class="cmp-ear cmp-earF" style="transform-origin:66px 84px">' + ear + "</g>";
      return '<g class="cmp-tail"><path d="M148 172Q200 176 194 122Q190 98 172 94Q180 122 170 144Q162 160 146 160Z" fill="' + k.b + '" stroke="' + S + '"' + LW + '/>' +
        '<path d="M194 122Q190 98 172 94Q178 106 179 120Q187 124 194 122Z" fill="' + k.tip + '"/></g>' + earN + mirror(earF);
    },
    face0: function (k) { return '<path d="M44 128Q74 122 100 140Q126 122 156 128Q152 176 100 178Q48 176 44 128Z" fill="' + k.bel + '"/>'; },
    face1: function () { return '<ellipse cx="100" cy="131" rx="7" ry="5" fill="' + DK + '"/>'; }
  };

  P.chat = {
    nom: "Chat", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Gris", a: "#dde3f1", b: "#a6b1cf", bel: "#ffffff", inn: "#ffb3d1" },
      orange: { nom: "Roux", a: "#ffd9a8", b: "#f0a04a", bel: "#fff3df", inn: "#ffc4a8" },
      nuit: { nom: "Nuit", a: "#9d94c6", b: "#5a5090", bel: "#d9d2f2", inn: "#ff9cc4" },
      lait: { nom: "Lait", a: "#fffdf6", b: "#f1e6d3", bel: "#ffffff", inn: "#ffc4d6" }
    },
    back: function (k) {
      var ear = '<path d="M48 88Q40 46 54 36Q78 46 88 70Z" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><path d="M58 76Q54 56 58 48Q70 54 76 68Z" fill="' + k.inn + '"/>';
      return '<g class="cmp-tail"><path d="M150 172Q198 176 192 118" fill="none" stroke="' + S + '" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M150 172Q198 176 192 118" fill="none" stroke="' + k.b + '" stroke-width="8" stroke-linecap="round"/></g>' + earPair(ear, 66, 84);
    },
    face0: function (k) {
      return '<path d="M100 66V82M88 69L90 82M112 69L110 82" fill="none" stroke="' + shade(k.b, -.28) + '" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="100" cy="142" rx="30" ry="20" fill="' + k.bel + '"/>';
    },
    face1: function () {
      return '<path d="M96 129Q100 126 104 129L100 135Z" fill="#ff8fb3" stroke="' + DK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M64 138L40 132M64 144L40 146M136 138L160 132M136 144L160 146" stroke="' + DK + '" stroke-width="3" stroke-linecap="round" opacity=".6"/>';
    }
  };

  P.lapin = {
    nom: "Lapin", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Blanc", a: "#ffffff", b: "#efe6ff", bel: "#ffffff", inn: "#ffb3d1" },
      caramel: { nom: "Caramel", a: "#f6d9b0", b: "#d9a870", bel: "#fff3df", inn: "#ffc4a8" },
      ciel: { nom: "Ciel", a: "#e8f5ff", b: "#a9d2ff", bel: "#ffffff", inn: "#ffb3d1" },
      menthe: { nom: "Menthe", a: "#e6fcf1", b: "#a8efcf", bel: "#ffffff", inn: "#ffb3d1" }
    },
    back: function (k) {
      var ear = '<g transform="rotate(-10 72 60)"><ellipse cx="72" cy="30" rx="16" ry="42" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><ellipse cx="72" cy="34" rx="7.5" ry="30" fill="' + k.inn + '"/></g>';
      return '<g class="cmp-tail"><circle cx="152" cy="170" r="13" fill="#fff" stroke="' + S + '"' + LW + '/></g>' + earPair(ear, 70, 70);
    },
    face0: function (k) { return '<ellipse cx="100" cy="143" rx="28" ry="20" fill="' + k.bel + '"/>'; },
    face2: function (k, m) { return m === "g" ? '<rect x="94.5" y="136" width="11" height="10" rx="3" fill="#fff" stroke="' + DK + '" stroke-width="2.6"/><path d="M100 137V145" stroke="' + DK + '" stroke-width="2" opacity=".55"/>' : ""; },
    face1: function (k, m) {
      return '<ellipse cx="100" cy="130" rx="5.5" ry="4" fill="#ff8fb3"/>' +
        "";
    }
  };

  P.ours = {
    mouthDy: 3,
    nom: "Ourson", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Brun", a: "#dcab7b", b: "#a9703f", bel: "#f3dcc0", muz: "#f3dcc0", inn: "#e8b98f" },
      polaire: { nom: "Polaire", a: "#ffffff", b: "#e3ecf7", bel: "#ffffff", muz: "#f6faff", inn: "#cfdcf0" },
      miel: { nom: "Miel", a: "#ffe9a0", b: "#f2b92b", bel: "#fff3c8", muz: "#fff3c8", inn: "#ffd86a" },
      nuit: { nom: "Nuit", a: "#a894ee", b: "#6a4fd0", bel: "#e3d6ff", muz: "#e3d6ff", inn: "#cdbff7" }
    },
    back: function (k) {
      var ear = '<circle cx="52" cy="74" r="17" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><circle cx="52" cy="74" r="8.5" fill="' + k.inn + '"/>';
      return '<g class="cmp-tail"><circle cx="152" cy="168" r="11" fill="' + k.b + '" stroke="' + S + '"' + LW + '/></g>' + earPair(ear, 60, 84);
    },
    face0: function (k) { return '<ellipse cx="100" cy="141" rx="25" ry="19" fill="' + k.muz + '"/>'; },
    face1: function () { return '<ellipse cx="100" cy="131" rx="8" ry="5.5" fill="' + DK + '"/>'; }
  };

  P.panda = {
    mouthDy: 3,
    nom: "Panda", role: "Animal", acc: {}, skinDef: "classique", eye: { pupilWhite: true }, glassR: 18,
    skins: {
      classique: { nom: "Classique", a: "#ffffff", b: "#ecebf7", bel: "#ffffff", dk: "#2b1f5c" },
      bonbon: { nom: "Bonbon", a: "#ffffff", b: "#fbe9f4", bel: "#ffffff", dk: "#e0307f" },
      ocean: { nom: "Océan", a: "#ffffff", b: "#e8f2ff", bel: "#ffffff", dk: "#3f6fb8" },
      or: { nom: "Or", shiny: true, a: "#fffbe8", b: "#ffe9a6", bel: "#ffffff", dk: "#c58a0a" }
    },
    back: function (k) {
      var ear = '<circle cx="52" cy="74" r="17" fill="' + k.dk + '" stroke="' + S + '"' + LW + '/>';
      return '<g class="cmp-tail"><circle cx="152" cy="168" r="11" fill="#fff" stroke="' + S + '"' + LW + '/></g>' + earPair(ear, 60, 84);
    },
    footFill: function (k) { return k.dk; }, handFill: function (k) { return k.dk; },
    eyeBase: function (k) {
      return '<ellipse cx="78" cy="121" rx="14" ry="17" transform="rotate(24 78 121)" fill="' + k.dk + '"/>' +
        '<ellipse cx="122" cy="121" rx="14" ry="17" transform="rotate(-24 122 121)" fill="' + k.dk + '"/>';
    },
    arcColor: "#fff", browDy: -10,
    face1: function (k) { return '<ellipse cx="100" cy="131" rx="7" ry="5" fill="' + k.dk + '"/>'; }
  };

  P.grenouille = {
    nom: "Grenouille", role: "Animal", acc: {}, skinDef: "classique", eyesOnTop: true, hatBehind: true,
    headAdjLift: { couronne: "translate(0 -22)", toque: "translate(0 -24)", magicien: "translate(0 -30) translate(100 98) scale(.74) translate(-100 -98)", bonnet: "translate(0 -22)", casquette: "translate(0 -22)", bonnet_rayures: "translate(0 -22)", bonnet_motif: "translate(0 -22)", citrouille: "translate(0 -24)", pompier: "translate(0 -34) translate(100 100) scale(.78) translate(-100 -100)", samourai: "translate(0 -42) translate(100 100) scale(.72) translate(-100 -100)", aviateur: "translate(0 -48) translate(100 100) scale(.78) translate(-100 -100)", scaphandrier: "translate(100 104) scale(1.15 1.3) translate(-100 -120)", cycliste: "translate(0 -40) translate(100 100) scale(.8) translate(-100 -100)", explorateur: "translate(0 -38) translate(100 100) scale(.82) translate(-100 -100)", chevalier: "translate(0 -42) translate(100 100) scale(.72) translate(-100 -100)", viking: "translate(0 -42) translate(100 100) scale(.72) translate(-100 -100)", ninja: "translate(0 -44) translate(100 130) scale(.8) translate(-100 -130)", astronaute: "translate(0 -42) translate(100 110) scale(.8) translate(-100 -110)" },
    eye: { x: [72, 128], y: 76, disc: 17, pupil: 8 }, noCheeks: false,
    /* avec un chapeau : yeux un peu plus bas et plus petits (le chapeau se pose au-dessus) */
    eyeEq: { x: [75, 125], y: 100, disc: 15, pupil: 7 },
    face1Eq: function () { return '<circle cx="94" cy="114" r="2.4" fill="' + DK + '"/><circle cx="106" cy="114" r="2.4" fill="' + DK + '"/>'; },
    skins: {
      classique: { nom: "Verte", a: "#cdf7ae", b: "#6fcf5a", bel: "#f3ffd9", foot: "#4faa44" },
      bleu: { nom: "Bleue", a: "#d3ecff", b: "#5fa8f0", bel: "#f0f8ff", foot: "#3f84cf" },
      rose: { nom: "Rose", a: "#ffd6ec", b: "#ff7ab8", bel: "#fff0f7", foot: "#d4559a" },
      dore: { nom: "Dorée", shiny: true, a: "#fff3b0", b: "#f2c230", bel: "#fffbe0", foot: "#d19a12" }
    },
    back: function () { return ""; },
    face0: function (k) { return '<ellipse cx="100" cy="146" rx="36" ry="26" fill="' + k.bel + '"/>'; },
    face1: function () { return '<circle cx="94" cy="104" r="2.4" fill="' + DK + '"/><circle cx="106" cy="104" r="2.4" fill="' + DK + '"/>'; },
    mouthPath: { n: "M60 126Q100 156 140 126", g: "M58 124Q100 178 142 124Z", b: "M70 146Q100 130 130 146" }
  };


  P.singe = {
    tailT: "translate(-6 -16)",
    mouthDy: 5,
    nom: "Singe", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Brun", a: "#b97a47", b: "#8c4a20", bel: "#f2bf8f", hand: "#f2bf8f", foot: "#f2bf8f", ear: "#f0a088", muz: "#f8d3ae" },
      miel: { nom: "Miel", a: "#f0c27a", b: "#d9923a", bel: "#fbe3bd", hand: "#fbe3bd", foot: "#fbe3bd", ear: "#f4b69a", muz: "#fdeed3" },
      nuit: { nom: "Nuit", a: "#7b6bc4", b: "#4f3f99", bel: "#d9ccf7", hand: "#d9ccf7", foot: "#d9ccf7", ear: "#f0a0c0", muz: "#ece4ff" },
      roux: { nom: "Roux", a: "#ff9a5a", b: "#e0642a", bel: "#ffe0bf", hand: "#ffe0bf", foot: "#ffe0bf", ear: "#ffb59a", muz: "#fff0dc" }
    },
    back: function (k) {
      var ear = '<circle cx="42" cy="104" r="17" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><circle cx="42" cy="104" r="9" fill="' + k.ear + '"/>';
      var tuft = '<path d="M80 66Q74 44 88 40Q90 54 96 62Z M96 62Q96 38 108 34Q108 50 112 62Z M112 62Q120 44 134 46Q126 58 122 68Z" fill="' + k.b + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>';
      return '<g class="cmp-tail"><path d="M150 176Q196 184 192 140Q190 116 170 118" fill="none" stroke="' + S + '" stroke-width="17" stroke-linecap="round"/><path d="M150 176Q196 184 192 140Q190 116 170 118" fill="none" stroke="' + k.b + '" stroke-width="8" stroke-linecap="round"/></g>' + tuft + earPair(ear, 52, 108);
    },
    face0: function (k) {
      return '<ellipse cx="100" cy="128" rx="44" ry="32" fill="' + k.bel + '"/><circle cx="78" cy="112" r="24" fill="' + k.bel + '"/><circle cx="122" cy="112" r="24" fill="' + k.bel + '"/><ellipse cx="100" cy="146" rx="24" ry="15" fill="' + k.muz + '"/>';
    },
    face1: function (k, m) {
      return '<ellipse cx="100" cy="134" rx="6" ry="4" fill="#d9786a"/>' + (m !== "n" ? "" : '<path d="M62 100L90 108M138 100L110 108" stroke="' + DK + '" stroke-width="5" stroke-linecap="round"/>');
    }
  };


  P.chien = {
    nom: "Chien", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Caramel", a: "#f6dcae", b: "#e0aa66", bel: "#fff3dc", muz: "#fff3dc", ear: "#a9703f", spot: "#c58a4a", tongue: "#ff7a95" },
      choco: { nom: "Chocolat", a: "#d1a27a", b: "#94603a", bel: "#f3dcc0", muz: "#f3dcc0", ear: "#5e3a1c", spot: "#6e4425", tongue: "#ff7a95" },
      neige: { nom: "Neige", a: "#ffffff", b: "#e7edf8", bel: "#ffffff", muz: "#ffffff", ear: "#9fb0cf", spot: "#b9c7e2", tongue: "#ff7a95" },
      nuit: { nom: "Nuit", a: "#a99cf0", b: "#6a55c8", bel: "#e6defc", muz: "#e6defc", ear: "#3b2f8a", spot: "#4a3aa8", tongue: "#ff7a95" }
    },
    back: function (k) {
      var ear = '<path d="M56 78Q26 76 24 118Q24 146 48 140Q62 118 68 92Z" fill="' + k.ear + '" stroke="' + S + '"' + LW + '/>';
      var tuft = '<path d="M86 66Q80 48 92 44Q94 56 98 64Z M98 64Q100 42 112 40Q112 54 114 64Z" fill="' + k.b + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>';
      return tuft + '<g class="cmp-tail"><path d="M150 172Q184 170 180 138" fill="none" stroke="' + S + '" stroke-width="17" stroke-linecap="round"/>' +
        '<path d="M150 172Q184 170 180 138" fill="none" stroke="' + k.b + '" stroke-width="8" stroke-linecap="round"/></g>' + earPair(ear, 60, 82);
    },
    face0: function (k) {
      return '<circle cx="126" cy="112" r="20" fill="' + k.spot + '" opacity=".9"/>' +
        '<ellipse cx="100" cy="143" rx="30" ry="21" fill="' + k.muz + '"/>';
    },
    face1: function () { return '<ellipse cx="100" cy="132" rx="8.5" ry="6" fill="' + DK + '"/><ellipse cx="97.5" cy="130" rx="2.6" ry="1.6" fill="#fff" opacity=".7"/>'; },
    mouth: function (m) {
      if (m === "g") return '<g class="cmp-mo"><path d="M86 143Q100 168 114 143Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/><path d="M95 150Q100 163 105 150Z" fill="#ff9ab0"/></g>';
      var d = m === "b" ? "M88 152Q100 142 112 152" : "M88 144Q94 152 100 145Q106 152 112 144";
      return '<g class="cmp-mo cmp-mc"><path d="' + d + '" stroke="' + DK + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>' +
        (m === "n" ? '<g class="cmp-mo cmp-mt"><path d="M90 144Q100 162 110 144Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/></g>' : "");
    }
  };

  P.pingouin = {
    tailT: "translate(-8 -10)",
    nom: "Pingouin", role: "Animal", acc: {}, skinDef: "classique", noCheeks: false,
    skins: {
      classique: { nom: "Marine", a: "#7d88d6", b: "#3f4a96", bel: "#ffffff", foot: "#ffa62e", beak: "#ffa62e" },
      glace: { nom: "Glace", a: "#e4f2ff", b: "#9ec3ee", bel: "#ffffff", foot: "#ffb84d", beak: "#ffb84d" },
      bonbon: { nom: "Bonbon", a: "#ffc4e2", b: "#e8629f", bel: "#ffffff", foot: "#ffc83d", beak: "#ffc83d" },
      nuit: { nom: "Nuit", a: "#8a78c8", b: "#3b2f7a", bel: "#efe8ff", foot: "#ff9a2e", beak: "#ff9a2e" }
    },
    back: function (k) { return '<g class="cmp-tail"><path d="M142 176L172 188L146 190Z" fill="' + k.b + '" stroke="' + S + '"' + LW + '/></g>'; },
    face0: function (k) {
      return '<path d="M100 112Q94 92 76 98Q56 108 58 134Q62 154 100 158Q138 154 142 134Q144 108 124 98Q106 92 100 112Z" fill="' + k.bel + '"/>' +
        '<ellipse cx="100" cy="160" rx="38" ry="22" fill="' + k.bel + '"/>';
    },
    face1: function (k, m) {
      var top = '<path d="M89 132Q100 122 111 132Q109 142 100 146Q91 142 89 132Z" fill="' + k.beak + '" stroke="#a8520b" stroke-width="3.5" stroke-linejoin="round"/>';
      var low = m === "g" ? '<path d="M90 151Q100 176 110 151Z" fill="#ff7a5a" stroke="#a8520b" stroke-width="3.5" stroke-linejoin="round"/>' : "";
      return '<g class="cmp-beak">' + low + top + "</g>";
    },
    mouth: function () { return ""; }
  };

  P.tortue = {
    nom: "Tortue", role: "Animal", acc: {}, skinDef: "classique", q3: { zb: -32 }, belly: { cy: 166, rx: 30, ry: 16 },
    skins: {
      classique: { nom: "Verte", a: "#c9f19a", b: "#72c44f", bel: "#ffe9a8", shell: "#b8742f", plate: "#8a4e1a" },
      mer: { nom: "Mer", a: "#c0f3ea", b: "#4fc4b0", bel: "#fff0c0", shell: "#2f8fa0", plate: "#1f5f78" },
      doree: { nom: "Dorée", shiny: true, a: "#fff3b0", b: "#f0c230", bel: "#fff8d8", shell: "#c2761f", plate: "#8a4e10" },
      nuit: { nom: "Nuit", a: "#b8a8f4", b: "#7058d0", bel: "#ebe2ff", shell: "#4a3a9a", plate: "#2f2370" }
    },
    back: function (k) {
      var tail = '<g class="cmp-tail" data-z="b"><path d="M150 166Q182 172 186 156Q168 152 152 154Z" fill="' + k.b + '" stroke="' + S + '"' + LW + '/></g>';
      return tail + '<g data-z="b"><ellipse cx="100" cy="124" rx="78" ry="68" fill="' + k.shell + '" stroke="' + S + '"' + LW + '/>' +
        '<path d="M30 112L44 118M24 138L40 138M170 112L156 118M176 138L160 138M60 66L68 78M140 66L132 78M100 54V64" stroke="' + k.plate + '" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>';
    },
    face0: function (k) {
      var ln = shade(k.bel, -.3);
      return '<ellipse cx="82" cy="78" rx="11" ry="7" fill="' + shade(k.b, -.22) + '" opacity=".5"/><ellipse cx="116" cy="74" rx="9" ry="6" fill="' + shade(k.b, -.22) + '" opacity=".5"/><ellipse cx="100" cy="88" rx="7" ry="4.5" fill="' + shade(k.b, -.22) + '" opacity=".5"/>' +
        '<path d="M74 167H126M100 153V181M84 157L80 177M116 157L120 177" fill="none" stroke="' + ln + '" stroke-width="3.2" stroke-linecap="round"/>';
    },
    face1: function (k) { return '<circle cx="95" cy="131" r="2.2" fill="' + shade(k.b, -.55) + '"/><circle cx="105" cy="131" r="2.2" fill="' + shade(k.b, -.55) + '"/>'; }
  };

  P.elephant = {
    tailT: "translate(-6 -18)",
    nom: "Éléphant", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Gris", a: "#e2e9f6", b: "#adbbd8", bel: "#f3f6fc", inn: "#ffb3d1", tr: "#c2cee6" },
      rose: { nom: "Rose", a: "#ffe0ef", b: "#ff9cc8", bel: "#fff3f9", inn: "#ffd0e6", tr: "#ffb4d6" },
      sable: { nom: "Sable", a: "#f8e8c8", b: "#dcb27a", bel: "#fff6e2", inn: "#f6bfa6", tr: "#e9c696" },
      nuit: { nom: "Nuit", a: "#b0a4f2", b: "#6c56cc", bel: "#e8e0ff", inn: "#d4c8fa", tr: "#8a76dc" }
    },
    back: function (k) {
      var ear = '<circle cx="28" cy="99" r="34" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><circle cx="31" cy="101" r="20" fill="' + k.inn + '"/>';
      var hair = '<path d="M92 66Q87 47 98 41Q101 53 101 66Z M104 66Q106 47 118 44Q114 56 110 68Z" fill="' + k.b + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>';
      return '<g class="cmp-tail"><path d="M150 174Q178 174 178 156" fill="none" stroke="' + S + '" stroke-width="14" stroke-linecap="round"/><path d="M150 174Q178 174 178 156" fill="none" stroke="' + k.b + '" stroke-width="6" stroke-linecap="round"/></g>' + hair + earPair(ear, 52, 100);
    },
    face1: function (k, m) {
      var d = m === "g" ? "M100 134V96Q100 76 86 74Q73 73 73 87" : "M100 124V156Q100 172 83 170";
      var f = m === "g" ? "M93 122H107M93 110H107" : "M93 138H107M93 148H107";
      return '<path d="' + d + '" fill="none" stroke="' + shade(k.tr, -.3) + '" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + k.tr + '" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + f + '" stroke="' + shade(k.tr, -.16) + '" stroke-width="2.6" stroke-linecap="round"/>';
    },
    mouth: function (m) {
      if (m === "g") return '<g class="cmp-mo"><path d="M82 146Q100 174 118 146Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/><path d="M93 156Q100 168 107 156Z" fill="#ff9ab0"/></g>';
      return "";
    }
  };

  P.dragon = {
    tailT: "translate(-6 -18)",
    mouthDy: 3,
    nom: "Dragon", role: "Animal", acc: {}, skinDef: "classique", belly: { cy: 166, rx: 30, ry: 16 },
    skins: {
      classique: { nom: "Rouge", a: "#ffa896", b: "#ee5252", bel: "#ffe6a8", muz: "#ffd0a0", wing: "#b8304a", horn: "#fff0c8" },
      emeraude: { nom: "Émeraude", a: "#b8f2b0", b: "#3fbf6a", bel: "#fff1b8", muz: "#d8f6b8", wing: "#1f8a5a", horn: "#fff6d0" },
      glace: { nom: "Glace", a: "#d8efff", b: "#62b4f0", bel: "#ffffff", muz: "#e4f5ff", wing: "#2f78c8", horn: "#ffffff" },
      nuit: { nom: "Nuit", a: "#b8a8f4", b: "#7058d0", bel: "#ffe9b8", muz: "#e6defc", wing: "#4a35a8", horn: "#ffe27a" }
    },
    back: function (k) {
      var wing = '<path d="M64 96Q40 58 6 46Q14 74 4 100Q20 98 27 113Q25 130 21 143Q41 129 49 135Q60 128 68 116Z" fill="' + k.wing + '" stroke="' + S + '"' + LW + '/>' +
        '<path d="M62 98L8 49M62 101L7 99M63 106L24 140" fill="none" stroke="' + shade(k.wing, -.3) + '" stroke-width="3.2" stroke-linecap="round" opacity=".7"/>';
      var horn = '<path d="M72 72L62 34L90 62Z" fill="' + k.horn + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>';
      var spikes = '<path d="M86 62L94 44L102 60L110 44L116 64Z" fill="' + k.wing + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>';
      return '<g class="cmp-tail"><path d="M150 174Q198 180 194 138" fill="none" stroke="' + S + '" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M150 174Q198 180 194 138" fill="none" stroke="' + k.b + '" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M194 140L180 122L206 122Z" fill="' + k.wing + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/></g>' +
        '<g class="cmp-wg" style="transform-origin:62px 100px">' + wing + "</g>" + mirror('<g class="cmp-wg cmp-wgF" style="transform-origin:62px 100px">' + wing + "</g>") + spikes + horn + mirror(horn);
    },
    face0: function (k) {
      var ln = shade(k.bel, -.3);
      return '<ellipse cx="100" cy="141" rx="26" ry="16" fill="' + k.muz + '"/>' +
        '<path d="M78 165Q100 171 122 165M83 174Q100 179 117 174" fill="none" stroke="' + ln + '" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>';
    },
    face1: function () { return '<circle cx="93" cy="133" r="2.6" fill="' + DK + '"/><circle cx="107" cy="133" r="2.6" fill="' + DK + '"/>'; }
  };


  P.serpent = (function () {
    var hx = 108, hy = 40, rx = 37, ry = 31, bx = 92, by = 156, br = 44, neck = "M106 68C134 84 66 94 90 124", nw = 26;
    function dm(x, y, r, col) { return '<path d="M' + x + " " + (y - r) + "l" + r + " " + r + "-" + r + " " + r + "-" + r + "-" + r + 'z" fill="' + col + '" opacity=".88"/>'; }
    return {
      nom: "Serpent", role: "Animal", acc: {}, skinDef: "classique", noCheeks: true,
      q3: { local: true, zs: [{ e: [hx, hy, rx, ry, 34] }, { e: [bx, by, br, br, br] }, { e: [bx, 176, 64, 22, 22] }] },
      eye: { x: [hx - 18, hx + 18], y: hy - 2, r: 8 },
      vbT: (hx - 56) + " -12 112 108",
      headT: "translate(" + hx + " " + hy + ") scale(" + (rx / 58).toFixed(3) + ") translate(-100 -120)",
      couT: "translate(" + bx + " " + (by - br + 12) + ") scale(.7) translate(-100 -156)",
      skins: {
        classique: { nom: "Vert", a: "#c6f59f", b: "#62c95a", bel: "#fff2b8", spot: "#2f9a45", coil: "#52b84e" },
        jaune: { nom: "Jaune", a: "#fff2a8", b: "#f2c438", bel: "#fff8d8", spot: "#c58a10", coil: "#e4b02a" },
        corail: { nom: "Corail", a: "#ffd0b8", b: "#f2745a", bel: "#fff0d8", spot: "#b83c2c", coil: "#e0624a" },
        nuit: { nom: "Nuit", a: "#b8a8f4", b: "#7058d0", bel: "#ece4ff", spot: "#3b2a98", coil: "#6048bc" }
      },
      rig: function (k, mood, gid) {
        var s = "", tl = "M138 176Q190 182 186 140";
        s += '<g class="cmp-tail" data-z="n"><path d="' + tl + '" fill="none" stroke="' + S + '" stroke-width="19" stroke-linecap="round"/><path d="' + tl + '" fill="none" stroke="' + k.coil + '" stroke-width="10" stroke-linecap="round"/></g>';
        s += '<ellipse cx="' + bx + '" cy="176" rx="64" ry="22" fill="' + k.coil + '" stroke="' + S + '"' + LW + '/>';
        s += dm(40, 178, 6, k.spot) + dm(144, 178, 6, k.spot);
        s += '<path d="' + neck + '" fill="none" stroke="' + S + '" stroke-width="' + (nw + 9) + '" stroke-linecap="round"/><path d="' + neck + '" fill="none" stroke="' + k.b + '" stroke-width="' + nw + '" stroke-linecap="round"/>';
        s += dm(112, 79, 5, k.spot) + dm(99, 91, 5, k.spot) + dm(86, 105, 5, k.spot);
        s += '<circle cx="' + bx + '" cy="' + by + '" r="' + br + '" fill="url(#' + gid + ')" stroke="' + S + '" stroke-width="5"/>';
        s += ell(bx, by + 12, 26, 20, k.bel);
        s += dm(bx - 28, by - 14, 7, k.spot) + dm(bx + 30, by - 8, 6, k.spot) + dm(bx - 4, by - 30, 6, k.spot);
        s += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + gid + ')" stroke="' + S + '" stroke-width="5"/>';
        s += dm(hx, hy - ry + 11, 6, k.spot) + dm(hx - 14, hy - ry + 18, 4, k.spot) + dm(hx + 14, hy - ry + 18, 4, k.spot);
        s += '<circle cx="' + (hx - rx * .7) + '" cy="' + (hy + ry * .32) + '" r="6" fill="#ffb3d1" opacity=".85"/><circle cx="' + (hx + rx * .7) + '" cy="' + (hy + ry * .32) + '" r="6" fill="#ffb3d1" opacity=".85"/>';
        return s;
      },
      face1: function () { var y = hy + ry * .22; return '<circle cx="' + (hx - 5) + '" cy="' + y + '" r="2.1" fill="' + DK + '"/><circle cx="' + (hx + 5) + '" cy="' + y + '" r="2.1" fill="' + DK + '"/>'; },
      mouth: function (m) {
        var y = hy + ry * .5, tg = '<path d="M' + hx + " " + (y + 3) + "V" + (y + 15) + "M" + hx + " " + (y + 15) + "L" + (hx - 6) + " " + (y + 22) + "M" + hx + " " + (y + 15) + "L" + (hx + 6) + " " + (y + 22) + '" fill="none" stroke="#ff4d6a" stroke-width="3.4" stroke-linecap="round"/>';
        if (m === "g") return '<g class="cmp-mo"><path d="M' + (hx - 11) + " " + (y - 2) + "Q" + hx + " " + (y + 18) + " " + (hx + 11) + " " + (y - 2) + 'Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="3.6" stroke-linejoin="round"/></g>';
        var d = m === "b" ? "M" + (hx - 9) + " " + (y + 6) + "Q" + hx + " " + (y - 3) + " " + (hx + 9) + " " + (y + 6) : "M" + (hx - 9) + " " + (y - 1) + "Q" + hx + " " + (y + 8) + " " + (hx + 9) + " " + (y - 1);
        return '<g class="cmp-mo cmp-mc"><path d="' + d + '" stroke="' + DK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/>' + (m === "n" ? tg : "") + "</g>" +
          (m === "n" ? '<g class="cmp-mo cmp-mt"><path d="M' + (hx - 8) + " " + (y - 1) + "Q" + hx + " " + (y + 13) + " " + (hx + 8) + " " + (y - 1) + 'Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="3.6" stroke-linejoin="round"/></g>' : "");
      }
    };
  })();

  P.tigre = {
    tailT: "translate(-6 -18)",
    mouthDy: 4,
    nom: "Tigre", role: "Animal", acc: {}, skinDef: "classique",
    skins: {
      classique: { nom: "Orange", a: "#ffc88a", b: "#f58a2a", bel: "#fff3e0", muz: "#fff3e0", inn: "#ffd9bd", str: "#6a2a10" },
      neige: { nom: "Neige", a: "#ffffff", b: "#e6ecfa", bel: "#ffffff", muz: "#ffffff", inn: "#ffd9e6", str: "#6f86c0" },
      bonbon: { nom: "Bonbon", a: "#ffd0e6", b: "#ff7ab8", bel: "#fff0f7", muz: "#fff0f7", inn: "#ffe0ef", str: "#a01f66" },
      nuit: { nom: "Nuit", a: "#b8a8f4", b: "#7058d0", bel: "#ece4ff", muz: "#ece4ff", inn: "#d8ccfb", str: "#2f2370" }
    },
    back: function (k) {
      var ear = '<circle cx="54" cy="72" r="18" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><circle cx="55" cy="74" r="9" fill="' + k.inn + '"/>';
      var tl = "M150 174Q198 180 192 128";
      return '<g class="cmp-tail"><path d="' + tl + '" fill="none" stroke="' + S + '" stroke-width="18" stroke-linecap="round"/><path d="' + tl + '" fill="none" stroke="' + k.b + '" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="' + tl + '" fill="none" stroke="' + k.str + '" stroke-width="9" stroke-dasharray="4 13" stroke-dashoffset="-6"/></g>' + earPair(ear, 62, 82);
    },
    face0: function (k) {
      var side = '<path d="M44 122L59 125M42 136L58 134M52 150L64 144" stroke="' + k.str + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
      return '<path d="M100 68V86M84 72L89 87M116 72L111 87" stroke="' + k.str + '" stroke-width="5.5" stroke-linecap="round" fill="none"/>' + side + mirror(side) +
        '<ellipse cx="100" cy="143" rx="27" ry="19" fill="' + k.muz + '"/>';
    },
    face1: function () { return '<path d="M92 130Q100 126 108 130L100 138Z" fill="#ff8fb3" stroke="' + DK + '" stroke-width="3" stroke-linejoin="round"/>'; }
  };

  P.lion = {
    tailT: "translate(-6 -18)",
    mouthDy: 4,
    nom: "Lion", role: "Animal", acc: {}, skinDef: "classique", q3: { zb: -34 },
    skins: {
      classique: { nom: "Doré", a: "#ffe6a0", b: "#f4b445", bel: "#fff0cf", muz: "#fff0cf", mane: "#b8621f", inn: "#ffc4a8" },
      blanc: { nom: "Blanc", a: "#fffaf0", b: "#f4e6c8", bel: "#ffffff", muz: "#ffffff", mane: "#d2b98a", inn: "#ffd9c4" },
      bonbon: { nom: "Bonbon", a: "#ffd6ea", b: "#ff9cc8", bel: "#fff2f8", muz: "#fff2f8", mane: "#d94f93", inn: "#ffe0ef" },
      nuit: { nom: "Nuit", a: "#c4b6f8", b: "#8a72e0", bel: "#efe8ff", muz: "#efe8ff", mane: "#4a35a8", inn: "#e0d4ff" }
    },
    back: function (k) {
      var i, a, x, y, o1 = "", o2 = "";
      for (i = 0; i < 11; i++) { a = (150 + i * 25) * Math.PI / 180; x = (100 + 66 * Math.cos(a)).toFixed(1); y = (112 + 64 * Math.sin(a)).toFixed(1);
        o1 += '<circle cx="' + x + '" cy="' + y + '" r="23.5" fill="' + S + '"/>'; o2 += '<circle cx="' + x + '" cy="' + y + '" r="21" fill="' + k.mane + '"/>'; }
      var ear = '<circle cx="56" cy="62" r="15" fill="' + k.b + '" stroke="' + S + '"' + LW + '/><circle cx="56" cy="63" r="7.5" fill="' + k.inn + '"/>';
      var tl = "M150 176Q198 182 192 136";
      return '<g class="cmp-tail"><path d="' + tl + '" fill="none" stroke="' + S + '" stroke-width="17" stroke-linecap="round"/><path d="' + tl + '" fill="none" stroke="' + k.b + '" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="192" cy="134" r="11" fill="' + k.mane + '" stroke="' + S + '"' + LW + '/></g><g data-z="b">' + o1 + o2 + "</g>" + earPair(ear, 62, 70);
    },
    face0: function (k) { return '<ellipse cx="100" cy="143" rx="28" ry="19" fill="' + k.muz + '"/>'; },
    face1: function () { return '<path d="M91 129Q100 124 109 129Q106 138 100 138Q94 138 91 129Z" fill="#a8523c" stroke="' + DK + '" stroke-width="3" stroke-linejoin="round"/>'; }
  };

  P.requin = {
    nom: "Requin", role: "Animal", acc: {}, skinDef: "classique", belly: { cy: 171, rx: 30, ry: 13 },
    eye: { x: [76, 124], y: 112, r: 8 },
    /* yeux plus hauts que chez les autres : les casques à visière/bord se posent 8 plus haut pour ne pas les masquer */
    headAdj: { pompier: "translate(0 -8)", samourai: "translate(0 -8)", aviateur: "translate(0 -8)", cycliste: "translate(0 -8)", chevalier: "translate(0 -8)", viking: "translate(0 -8)", explorateur: "translate(0 -8)" },
    skins: {
      classique: { nom: "Bleu", a: "#b8d4ff", b: "#5f8fe0", bel: "#ffffff", fin: "#3f6fc0" },
      gris: { nom: "Gris", a: "#e4eaf3", b: "#94a4be", bel: "#ffffff", fin: "#6f819f" },
      bonbon: { nom: "Bonbon", a: "#ffd0e6", b: "#f07ab8", bel: "#ffffff", fin: "#c23a7e" },
      nuit: { nom: "Nuit", a: "#b8a8f4", b: "#7058d0", bel: "#ece4ff", fin: "#4a35a8" }
    },
    back: function (k, q) {
      var fin = q ? '<path d="M126 70C122 46 106 26 80 10C88 30 82 50 70 72Z" fill="' + k.fin + '" stroke="' + S + '"' + LW + '/><path d="M112 58C108 44 98 32 88 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>'
        : '<path d="M80 68Q96 36 112 4Q122 42 126 72Z" fill="' + k.fin + '" stroke="' + S + '"' + LW + '/>';
      return '<g class="cmp-tail"><path d="M126 158Q164 152 188 122Q194 150 187 180Q160 174 126 172Z" fill="' + k.fin + '" stroke="' + S + '"' + LW + '/></g>' + fin;
    },
    face0: function (k) {
      var gl = '<path d="M46 118Q52 124 48 132M54 114Q60 122 56 130" fill="none" stroke="' + shade(k.b, -.3) + '" stroke-width="3.6" stroke-linecap="round"/>';
      return gl + mirror(gl);
    },
    face1: function () { return '<circle cx="94" cy="130" r="2.2" fill="' + DK + '" opacity=".7"/><circle cx="106" cy="130" r="2.2" fill="' + DK + '" opacity=".7"/>'; },
    mouth: function (m) {
      var t = function (x0, y0, n, w) { var s = ""; for (var i = 0; i < n; i++) s += '<path d="M' + (x0 + i * w) + " " + y0 + "l" + (w / 2) + " 8 " + (w / 2) + ' -8z" fill="#fff"/>'; return s; };
      if (m === "g") return '<g class="cmp-mo"><path d="M78 138Q100 172 122 138Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/>' + t(82.5, 139, 5, 7) + "</g>";
      var d = m === "b" ? "M84 150Q100 138 116 150" : "M82 140Q100 154 118 140";
      return '<g class="cmp-mo cmp-mc"><path d="' + d + '" stroke="' + DK + '" stroke-width="4" fill="none" stroke-linecap="round"/>' + (m === "n" ? t(88, 147, 4, 6) : "") + "</g>";
    }
  };

  /* girafe : un rond pour la tête, un rond pour le ventre, relié par un long cou — deux designs à comparer */
  function girafe(nom, c) {
    var hx = c.hx, hy = c.hy, rx = c.rx, ry = c.ry, bx = c.bx, by = c.by, br = c.br;
    var S1 = { nom: "Classique", a: "#ffeaa8", b: "#f7c552", bel: "#fff4d4", muz: "#fff0c8", spot: "#c9812e", horn: "#b87a3a" },
      S2 = { nom: "Rose", a: "#ffd9ec", b: "#ff9cc8", bel: "#fff2f8", muz: "#fff0f6", spot: "#e0609a", horn: "#d94f93" },
      S3 = { nom: "Ciel", a: "#d8efff", b: "#7cc0f2", bel: "#f2f9ff", muz: "#eaf6ff", spot: "#3f84cf", horn: "#2f6fb8" },
      S4 = { nom: "Nuit", a: "#c0b2f6", b: "#8a72e0", bel: "#efe8ff", muz: "#e6defc", spot: "#4a35a8", horn: "#3b2a98" };
    return {
      nom: nom, role: "Animal", acc: {}, skinDef: "classique", noCheeks: true,
      q3: { local: true, zs: [{ e: [hx, hy, rx, ry, rx] }, { e: [bx, by, br, br, br] }] },
      eye: { x: [hx - c.ex, hx + c.ex], y: hy - 2, r: 8 },
      vbT: (hx - 72) + " -26 144 140",
      headT: "translate(" + hx + " " + hy + ") scale(" + (rx / 58).toFixed(3) + ") translate(-100 -120)",
      couT: "translate(" + bx + " " + (by - br + 10) + ") scale(.72) translate(-100 -156)",
      skins: { classique: S1, rose: S2, ciel: S3, nuit: S4 },
      rig: function (k, mood, gid, q) {
        var s = "", hand = k.hand || k.b, hy2, sp = function (x, y, rx2, ry2) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx2 + '" ry="' + ry2 + '" fill="' + k.spot + '" opacity=".9"/>'; };
        var tp = "M" + (bx + br - 6) + " " + (by - 6) + "Q" + (bx + br + 30) + " " + (by - 4) + " " + (bx + br + 26) + " " + (by - 34);
        s += '<g class="cmp-tail"><path d="' + tp + '" fill="none" stroke="' + S + '" stroke-width="13" stroke-linecap="round"/><path d="' + tp + '" fill="none" stroke="' + k.b + '" stroke-width="6" stroke-linecap="round"/><ellipse cx="' + (bx + br + 26) + '" cy="' + (by - 38) + '" rx="7" ry="9" fill="' + k.horn + '" stroke="' + S + '" stroke-width="3.5"/></g>';
        /* mains : même logique que les autres personnages (la main lointaine passe derrière le corps en 3/4) */
        var gm = mood === "g", hxl = gm ? bx - br - 8 : bx - br + 2, hxr = gm ? bx + br + 8 : bx + br - 2, hyh = gm ? by - br * .15 : by + br * .38, rl = gm ? -35 : 25, rr = -rl,
          hF = q && /^#[0-9a-f]{6}$/i.test(hand) ? shade(hand, -.12) : hand,
          HL = '<g class="cmp-hl" style="transform-origin:' + hxl + "px " + hyh + 'px">' + ell(hxl, hyh, 13, 10, hand, S, ' transform="rotate(' + rl + " " + hxl + " " + hyh + ')"') + "</g>",
          HR = '<g class="cmp-hr" style="transform-origin:' + hxr + "px " + hyh + 'px">' + ell(hxr, hyh, 13, 10, hF, S, ' transform="rotate(' + rr + " " + hxr + " " + hyh + ')"') + "</g>";
        if (q) s += '<g transform="translate(-14 2)">' + HR + "</g>";
        s += ell(bx - 24, by + br - 4, 17, 9, k.horn, S) + ell(bx + 24, by + br - 4, 17, 9, k.horn, S);
        s += '<path d="' + c.neck + '" fill="none" stroke="' + S + '" stroke-width="' + (c.nw + 9) + '" stroke-linecap="round"/><path d="' + c.neck + '" fill="none" stroke="' + k.b + '" stroke-width="' + c.nw + '" stroke-linecap="round"/>';
        c.nspots.forEach(function (q) { s += sp(q[0], q[1], q[2], q[3]); });
        s += '<circle cx="' + bx + '" cy="' + by + '" r="' + br + '" fill="url(#' + gid + ')" stroke="' + S + '" stroke-width="5"/>';
        s += ell(bx, by + br * .22, br * .56, br * .48, k.bel);
        s += sp(bx - br * .55, by - br * .1, 7, 6) + sp(bx + br * .6, by + br * .05, 6, 5) + sp(bx - br * .35, by - br * .55, 5, 4.5);
        s += HL; if (!q) s += HR;
        /* oreilles + cornes (derrière la tête) */
        var ear = '<ellipse cx="' + (hx - rx + 3) + '" cy="' + (hy - 12) + '" rx="15" ry="8" transform="rotate(-24 ' + (hx - rx + 3) + " " + (hy - 12) + ')" fill="' + k.b + '" stroke="' + S + '"' + LW + '/>';
        var eox = hx - rx + 14, eoy = hy - 10, est = ' style="transform-origin:' + eox + "px " + eoy + 'px"';
        s += '<g class="cmp-ear cmp-earN"' + est + ">" + ear + "</g>" + '<g transform="translate(' + (2 * hx) + ' 0) scale(-1 1)"><g class="cmp-ear cmp-earF"' + est + ">" + ear + "</g></g>";
        [-1, 1].forEach(function (d) {
          var x0 = hx + d * 15, y0 = hy - ry + 6;
          s += '<path d="M' + x0 + " " + y0 + "L" + (x0 + d * 2) + " " + (y0 - 20) + '" stroke="' + S + '" stroke-width="12" stroke-linecap="round"/><path d="M' + x0 + " " + y0 + "L" + (x0 + d * 2) + " " + (y0 - 20) + '" stroke="' + k.b + '" stroke-width="5" stroke-linecap="round"/>' +
            '<circle cx="' + (x0 + d * 2) + '" cy="' + (y0 - 22) + '" r="7" fill="' + k.horn + '" stroke="' + S + '" stroke-width="4"/>';
        });
        s += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + gid + ')" stroke="' + S + '" stroke-width="5"/>';
        s += sp(hx + rx * .5, hy - ry * .55, 5, 4) + sp(hx - rx * .62, hy - ry * .3, 4, 3.5);
        s += '<ellipse cx="' + hx + '" cy="' + (hy + ry * .38) + '" rx="' + (rx * .56) + '" ry="' + (ry * .4) + '" fill="' + k.muz + '"/>';
        s += '<circle cx="' + (hx - rx * .68) + '" cy="' + (hy + ry * .3) + '" r="6.5" fill="#ffb3d1" opacity=".85"/><circle cx="' + (hx + rx * .68) + '" cy="' + (hy + ry * .3) + '" r="6.5" fill="#ffb3d1" opacity=".85"/>';
        return s;
      },
      face1: function () { var y = hy + ry * .27; return '<circle cx="' + (hx - 6) + '" cy="' + y + '" r="2.2" fill="' + DK + '"/><circle cx="' + (hx + 6) + '" cy="' + y + '" r="2.2" fill="' + DK + '"/>'; },
      mouth: function (m) {
        var y = hy + ry * .52;
        if (m === "g") return '<g class="cmp-mo"><path d="M' + (hx - 11) + " " + (y - 2) + "Q" + hx + " " + (y + 18) + " " + (hx + 11) + " " + (y - 2) + 'Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="3.6" stroke-linejoin="round"/></g>';
        var d = m === "b" ? "M" + (hx - 9) + " " + (y + 6) + "Q" + hx + " " + (y - 3) + " " + (hx + 9) + " " + (y + 6) : "M" + (hx - 9) + " " + (y - 1) + "Q" + hx + " " + (y + 8) + " " + (hx + 9) + " " + (y - 1);
        return '<g class="cmp-mo cmp-mc"><path d="' + d + '" stroke="' + DK + '" stroke-width="3.6" fill="none" stroke-linecap="round"/></g>' +
          (m === "n" ? '<g class="cmp-mo cmp-mt"><path d="M' + (hx - 8) + " " + (y - 1) + "Q" + hx + " " + (y + 13) + " " + (hx + 8) + " " + (y - 1) + 'Z" fill="#ff5d7a" stroke="' + DK + '" stroke-width="3.6" stroke-linejoin="round"/></g>' : "");
      }
    };
  }
  /* girafe : cou droit, symétrique, face à face */
  P.girafe = girafe("Girafe", { hx: 100, hy: 40, rx: 44, ry: 37, ex: 19, bx: 100, by: 152, br: 44, nw: 30, neck: "M100 72V122",
    nspots: [[90, 90, 6, 5], [110, 104, 6, 5], [92, 116, 5, 4.5]] });

  /* ───────────────────────── dessin ───────────────────────── */
  var MOUTH = { n: "M90 138Q100 148 110 138", g: "M86 136Q100 164 114 136Z", b: "M90 150Q100 138 110 150" };

  function wrapT(s, t) { return t ? '<g transform="' + t + '">' + s + '</g>' : s; }
  function parseAcc(v, slot) {
    if (!v) return null;
    var p = String(v).split(":"), a = ACC[p[0]];
    if (!a || a.slot !== slot) return null;
    return { id: p[0], a: a, c: COUL[p[1]] || COUL[a.def] };
  }
  function resolveAcc(id, over) {
    var base = P[id].acc || {}, o = {}, r = {};
    ["tete", "visage", "cou"].forEach(function (s) {
      o[s] = (over && s in over) ? over[s] : base[s];
      r[s] = parseAcc(o[s], s);
    });
    return r;
  }

  function eyesSVG(p, k, mood, uid) {
    var e = p.eye || {}, x = e.x || [78, 122], y = e.y || 120, disc = e.disc, r = disc ? e.pupil : (e.r || 9),
      arc = p.arcColor || DK, browDy = p.browDy || 0, s = "";
    if (disc) { s += '<circle class="cmp-disc" cx="' + x[0] + '" cy="' + y + '" r="' + disc + '" fill="#fff" stroke="' + S + '" stroke-width="4.5"/><circle class="cmp-disc" cx="' + x[1] + '" cy="' + y + '" r="' + disc + '" fill="#fff" stroke="' + S + '" stroke-width="4.5"/>'; }
    var blink = ' class="cmp-eyes" style="transform-origin:100px ' + y + 'px;animation-delay:' + (-(uid % 5)) + 's"';
    if (mood === "g") {
      x.forEach(function (cx) { s += '<path d="M' + (cx - 10) + " " + (y + 2) + "Q" + cx + " " + (y - 12) + " " + (cx + 10) + " " + (y + 2) + '" stroke="' + arc + '" stroke-width="5" fill="none" stroke-linecap="round"/>'; });
      return s;
    }
    var rr = mood === "b" ? r + 1 : r, pw = p.eye && p.eye.pupilWhite, g = "";
    x.forEach(function (cx) {
      if (pw) g += '<circle cx="' + cx + '" cy="' + y + '" r="' + (rr - 1) + '" fill="#fff"/><circle cx="' + cx + '" cy="' + y + '" r="' + (rr * .55) + '" fill="' + DK + '"/>';
      else g += '<circle cx="' + cx + '" cy="' + y + '" r="' + rr + '" fill="' + DK + '"/><circle cx="' + (cx + rr / 3) + '" cy="' + (y - rr / 3) + '" r="' + Math.max(2.6, rr / 3) + '" fill="#fff"/>';
    });
    s += "<g" + blink + ">" + g + "</g>";
    if (mood === "b") {
      var by = y - 12 - (disc ? disc - 9 : 0) + browDy, bc = p.arcColor && !disc ? "#fff" : DK;
      if (disc) by = y - disc - 3;
      s += '<path d="M' + (x[0] - 12) + " " + (by + 4) + "L" + (x[0] + 10) + " " + (by - 4) + "M" + (x[1] - 10) + " " + (by - 4) + "L" + (x[1] + 12) + " " + (by + 4) + '" stroke="' + (disc || !p.browDy ? DK : DK) + '" stroke-width="4" stroke-linecap="round" fill="none"/>';
    }
    return s;
  }

  function mouthSVG(p, mood) {
    var r = mouthRaw(p, mood);
    return (p.mouthDy && mood !== "b") ? '<g transform="translate(0 ' + p.mouthDy + ')">' + r + "</g>" : r;
  }
  function mouthRaw(p, mood) {
    if (p.mouth) return p.mouth(mood);
    var d = (p.mouthPath && p.mouthPath[mood]) || MOUTH[mood];
    if (mood === "g") return '<g class="cmp-mo"><path d="' + d + '" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/></g>';
    var s = '<g class="cmp-mo cmp-mc"><path d="' + d + '" stroke="' + DK + '" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
    if (mood === "n") {
      var c = p.mouthPath ? "M64 130Q100 164 136 130Z" : "M91 139Q100 156 109 139Z";
      s += '<g class="cmp-mo cmp-mt"><path d="' + c + '" fill="#ff5d7a" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/></g>';
    }
    return s;
  }

  /* larme qui coule quand le personnage est triste (une par œil, en alternance) */
  function tearSVG(p) {
    var e = eyesOf(p), R = e.r, s = Math.max(4.6, Math.min(7.6, R * .62)), d = Math.max(26, R * 2.6), t = "", y0 = e.y + R * .8;
    var drop = '<path d="M0 ' + (-s) + "C" + (s * .95) + " " + (-s * .1) + " " + (s * .95) + " " + (s * .95) + " 0 " + (s * .95) + "C" + (-s * .95) + " " + (s * .95) + " " + (-s * .95) + " " + (-s * .1) + " 0 " + (-s) + 'Z" fill="#8fd8ff" stroke="#2f86d4" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<ellipse cx="' + (-s * .32).toFixed(1) + '" cy="' + (s * .3).toFixed(1) + '" rx="' + (s * .2).toFixed(1) + '" ry="' + (s * .32).toFixed(1) + '" fill="#fff" opacity=".9"/>';
    e.x.forEach(function (x, i) {
      t += '<g transform="translate(' + x + " " + y0 + ')"><g class="cmp-tear" style="--d:' + d + "px;animation-delay:" + (i * -1.2) + 's">' + drop + "</g></g>";
    });
    return '<g pointer-events="none">' + t + "</g>";
  }
  /* effet « shiny » des skins or : reflet fixe + balayage lumineux + étincelles */
  function sp4(x, y, r, d) {
    return '<path class="cmp-tw" style="animation-delay:' + d + 's" d="M' + x + " " + (y - r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + r) + "Q" + x + " " + y + " " + (x - r) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - r) + 'Z" fill="#fffdf0" stroke="#f0b72a" stroke-width="1.6" stroke-linejoin="round"/>';
  }
  function shineSVG(gid) {
    return '<clipPath id="' + gid + 'c"><circle cx="100" cy="120" r="62"/></clipPath>' +
      '<g clip-path="url(#' + gid + 'c)" pointer-events="none">' +
      '<ellipse cx="74" cy="82" rx="25" ry="11" transform="rotate(-34 74 82)" fill="#fff" opacity=".6"/>' +
      '<circle cx="52" cy="104" r="4.5" fill="#fff" opacity=".6"/>' +
      '<path d="M138 168Q154 154 160 132" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>' +
      '<g transform="rotate(22 100 120)"><rect class="cmp-sw" opacity="0" x="16" y="30" width="22" height="190" fill="#fff"/></g></g>';
  }
  function sparkSVG() { return '<g pointer-events="none">' + sp4(152, 64, 11, 0) + sp4(44, 58, 8, 1.1) + sp4(166, 142, 7, 2.2) + "</g>"; }

  /* ───────────────────────── VUE 3/4 (vue:"3q") ─────────────────────────
     Le dessin complet (personnage + équipements) est déformé comme s'il était posé sur une sphère légèrement
     tournée vers la droite : tout est déformé de la même façon, donc équipements et visage restent alignés.
     Réglages par personnage possibles : P.q3 = {s, R, lean} ; par équipement : P.q3acc[id] = "transform SVG" (appliqué avant déformation). */
  var RELN = 0, Q3 = { s: .4, lean: 0, ox: 100, oy: 186, zs: [{ e: [100, 120, 62, 62, 62] }] }, Q3CACHE = {};
  /* profondeur z d'un point : on prend la plus grande parmi des « volumes » (ellipsoïdes {e:[cx,cy,rx,ry,rz]} ou tubes {t:[[x,y]…],r}).
     Chaque personnage peut décrire ses volumes (P.q3.zs) : corps, tête, cou… */
  function q3z(x, y, zs) {
    var z = 0, i, j, v, q, d, a, b, t, px, py, dx, dy, L2;
    for (i = 0; i < zs.length; i++) {
      v = zs[i];
      if (v.e) {
        a = (x - v.e[0]) / v.e[2]; b = (y - v.e[1]) / v.e[3]; t = 1 - a * a - b * b;
        if (t > 0) { q = v.e[4] * Math.sqrt(t); if (q > z) z = q; }
      } else {
        d = 1e9;
        for (j = 0; j + 1 < v.t.length; j++) {
          dx = v.t[j + 1][0] - v.t[j][0]; dy = v.t[j + 1][1] - v.t[j][1]; L2 = dx * dx + dy * dy;
          t = L2 ? Math.max(0, Math.min(1, ((x - v.t[j][0]) * dx + (y - v.t[j][1]) * dy) / L2)) : 0;
          px = v.t[j][0] + dx * t - x; py = v.t[j][1] + dy * t - y; d = Math.min(d, px * px + py * py);
        }
        t = v.r * v.r - d;
        if (t > 0) { q = Math.sqrt(t); if (q > z) z = q; }
      }
    }
    return z;
  }
  function q3pt(x, y, o, cyl, zfix) {
    var cs = Math.sqrt(1 - o.s * o.s), z, X, a = o.lean * Math.PI / 180, ex, ey, base = 100;
    if (zfix !== undefined && zfix !== null) z = zfix;
    else if (cyl) { var dc = x - 100, zz = cyl * cyl - dc * dc; z = zz > 0 ? Math.sqrt(zz) : 0; }
    else {
      z = q3z(x, y, o.zs);
      if (o.local) { /* personnages à cou : chaque volume (tête, corps) pivote autour de SON centre, le reste ne bouge pas */
        var best = 1.7, i, v, aa, bb, r2; base = null;
        for (i = 0; i < o.zs.length; i++) { v = o.zs[i]; if (!v.e) continue; aa = (x - v.e[0]) / v.e[2]; bb = (y - v.e[1]) / v.e[3]; r2 = aa * aa + bb * bb; if (r2 < best) { best = r2; base = v.e[0]; } }
      }
    }
    X = base === null ? x : base + (x - base) * cs + z * o.s; ex = X - o.ox; ey = y - o.oy;
    return [o.ox + ex * Math.cos(a) - ey * Math.sin(a), o.oy + ex * Math.sin(a) + ey * Math.cos(a)];
  }
  function warp3q(markup, o) {
    var NS = "http://www.w3.org/2000/svg", host = document.createElementNS(NS, "svg");
    host.setAttribute("width", "240"); host.setAttribute("height", "220");
    host.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;overflow:visible";
    host.innerHTML = markup; document.body.appendChild(host);
    function fmt(pts, closed) { return "M" + pts.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L") + (closed ? "Z" : ""); }
    var jobs = [];
    [].slice.call(host.querySelectorAll("path,circle,ellipse,rect,line,polygon,polyline")).forEach(function (el) {
      var m = el.getCTM(), tag = el.tagName, subs = [], i, a, A = function (k) { return parseFloat(el.getAttribute(k)) || 0; },
        wz = el.closest("[data-w]"), cyl = wz && wz.getAttribute("data-w") === "cyl" ? 51 : 0, zf = el.closest('[data-z="b"]') ? (o.zb === undefined ? -30 : o.zb) : null;
      var W = function (x, y) { return q3pt(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, o, cyl, zf); };
      if (el.closest('[data-z="n"]')) { var la0 = o.lean * Math.PI / 180; W = function (x, y) { var X = m.a * x + m.c * y + m.e - o.ox, Y = m.b * x + m.d * y + m.f - o.oy; return [o.ox + X * Math.cos(la0) - Y * Math.sin(la0), o.oy + X * Math.sin(la0) + Y * Math.cos(la0)]; }; }
      if (el.closest(".cmp-eyes,.cmp-disc,.cmp-gl,.cmp-glasses") || el.classList.contains("cmp-disc")) {
        /* yeux : ils gardent leur forme ronde (simple déplacement, très peu d'écrasement) */
        var bb = el.getBBox(), lx = bb.x + bb.width / 2, ly = bb.y + bb.height / 2, gx = m.a * lx + m.c * ly + m.e, gy = m.b * lx + m.d * ly + m.f,
          c0 = q3pt(gx, gy, o, cyl), f = (q3pt(gx + 1, gy, o, cyl)[0] - q3pt(gx - 1, gy, o, cyl)[0]) / 2, la = o.lean * Math.PI / 180;
        f = Math.max(.9, Math.min(1.04, f));
        W = function (x, y) { var X = m.a * x + m.c * y + m.e - gx, Y = m.b * x + m.d * y + m.f - gy; X *= f; return [c0[0] + X * Math.cos(la) - Y * Math.sin(la), c0[1] + X * Math.sin(la) + Y * Math.cos(la)]; };
      }
      if (tag === "circle" || tag === "ellipse") {
        var cx = A("cx"), cy = A("cy"), rx = tag === "circle" ? A("r") : A("rx"), ry = tag === "circle" ? A("r") : A("ry"), pts = [];
        for (i = 0; i < 48; i++) { a = i / 48 * 2 * Math.PI; pts.push(W(cx + rx * Math.cos(a), cy + ry * Math.sin(a))); }
        subs.push([pts, true]);
      } else if (tag === "rect") {
        var x = A("x"), y = A("y"), w = A("width"), h = A("height"), r = Math.min(A("rx") || 0, w / 2, h / 2), q = [];
        var corner = function (ccx, ccy, a0) { for (var k = 0; k <= 6; k++) { var t = a0 + k / 6 * Math.PI / 2; q.push(W(ccx + r * Math.cos(t), ccy + r * Math.sin(t))); } };
        if (r > 0) { corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI); }
        else { q = []; [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(function (c4, k, arr) { var d = arr[(k + 1) % 4]; for (var t = 0; t < 8; t++) q.push(W(c4[0] + (d[0] - c4[0]) * t / 8, c4[1] + (d[1] - c4[1]) * t / 8)); }); }
        subs.push([q, true]);
      } else if (tag === "line") {
        var x1 = A("x1"), y1 = A("y1"), x2 = A("x2"), y2 = A("y2"), pl = [];
        for (i = 0; i <= 12; i++) pl.push(W(x1 + (x2 - x1) * i / 12, y1 + (y2 - y1) * i / 12));
        subs.push([pl, false]);
      } else if (tag === "polygon" || tag === "polyline") {
        var nums = (el.getAttribute("points") || "").trim().split(/[\s,]+/).map(parseFloat), pp = [], dense = [];
        for (i = 0; i + 1 < nums.length; i += 2) pp.push([nums[i], nums[i + 1]]);
        pp.forEach(function (P0, k) { var Q = pp[(k + 1) % pp.length]; if (k === pp.length - 1 && tag === "polyline") { dense.push(W(P0[0], P0[1])); return; } for (var t = 0; t < 8; t++) dense.push(W(P0[0] + (Q[0] - P0[0]) * t / 8, P0[1] + (Q[1] - P0[1]) * t / 8)); });
        subs.push([dense, tag === "polygon"]);
      } else {
        var d = el.getAttribute("d") || "", parts = d.split(/(?=M)/).filter(function (z) { return z.trim(); });
        parts.forEach(function (sd) {
          var tp = document.createElementNS(NS, "path"); tp.setAttribute("d", sd); host.appendChild(tp);
          var len = tp.getTotalLength(), pts = [], k, n = Math.max(10, Math.min(140, Math.ceil(len / 2.2)));
          for (k = 0; k <= n; k++) { var P0 = tp.getPointAtLength(len * k / n); pts.push(W(P0.x, P0.y)); }
          host.removeChild(tp); subs.push([pts, /[zZ]\s*$/.test(sd)]);
        });
      }
      jobs.push([el, subs]);
    });
    /* points d'ancrage des animations (queue, mains…) : on déforme aussi leur transform-origin */
    [].slice.call(host.querySelectorAll("[style*='transform-origin']")).forEach(function (e) {
      var mm = /transform-origin:\s*(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(e.getAttribute("style"));
      if (mm) { var cm = e.getCTM(), pt = cm ? q3pt(cm.a * +mm[1] + cm.c * +mm[2] + cm.e, cm.b * +mm[1] + cm.d * +mm[2] + cm.f, o, 0) : q3pt(+mm[1], +mm[2], o, 0); e.setAttribute("style", e.getAttribute("style").replace(mm[0], "transform-origin:" + pt[0].toFixed(1) + "px " + pt[1].toFixed(1) + "px")); }
    });
    [].slice.call(host.querySelectorAll(".cmp-tail")).forEach(function (e) { var pt = q3pt(50, 168, o, 0); e.setAttribute("style", "transform-origin:" + pt[0].toFixed(1) + "px " + pt[1].toFixed(1) + "px"); });
    [].slice.call(host.querySelectorAll("[transform]")).forEach(function (e) { e.removeAttribute("transform"); });
    [].slice.call(host.querySelectorAll("[data-w]")).forEach(function (e) { e.removeAttribute("data-w"); });
    jobs.forEach(function (j) {
      var el = j[0], dd = "", mk = function (att) {
        var np = document.createElementNS(NS, "path");
        [].slice.call(el.attributes).forEach(function (at) { if (!/^(d|cx|cy|r|rx|ry|x|y|width|height|x1|x2|y1|y2|points|transform)$/.test(at.name)) np.setAttribute(at.name, at.value); });
        np.setAttribute("d", dd); for (var k in att) { if (att[k] === null) np.removeAttribute(k); else np.setAttribute(k, att[k]); }
        return np;
      };
      j[1].forEach(function (sb) { dd += fmt(sb[0], sb[1]); });
      var par = el.parentNode, fill = el.getAttribute("fill") || "", stroked = !!el.getAttribute("stroke"), n0 = (RELN++), K = o.gid + "k" + n0,
        mx = 1e9, my = 1e9, Mx = -1e9, My = -1e9, id = function (s) { return "url(#" + o.gid + s + ")"; };
      j[1].forEach(function (sb) { sb[0].forEach(function (q) { mx = Math.min(mx, q[0]); Mx = Math.max(Mx, q[0]); my = Math.min(my, q[1]); My = Math.max(My, q[1]); }); });
      var bw = Mx - mx, bh = My - my, ins = function (n) { par.insertBefore(n, el); },
        ell2 = function (cx, cy, rx, ry, rot, op) { var e2 = document.createElementNS(NS, "ellipse"); e2.setAttribute("cx", cx.toFixed(1)); e2.setAttribute("cy", cy.toFixed(1)); e2.setAttribute("rx", rx.toFixed(1)); e2.setAttribute("ry", ry.toFixed(1)); e2.setAttribute("transform", "rotate(" + rot + " " + cx.toFixed(1) + " " + cy.toFixed(1) + ")"); e2.setAttribute("fill", "#fff"); e2.setAttribute("opacity", op); e2.setAttribute("pointer-events", "none"); return e2; };
      var isBody = fill.indexOf("url(#" + o.gid + ")") === 0 && stroked,
        isPiece = !isBody && stroked && fill && fill !== "none" && fill.indexOf("url(") !== 0 && !!el.closest(".cmp-hl,.cmp-hr,.cmp-ft,.cmp-ear") && bw < 70;
      if (isBody) {
        /* relief complet : lumière → reflet de l'herbe en bas → liseré de lumière → reflet brillant → contour */
        ins(mk({ stroke: null, "stroke-width": null }));
        ins(mk({ fill: id("r"), stroke: null, "stroke-width": null }));
        ins(mk({ fill: id("b"), stroke: null, "stroke-width": null }));
        if (bw >= 70) {
          var cp = document.createElementNS(NS, "clipPath"); cp.setAttribute("id", K); var cpp = document.createElementNS(NS, "path"); cpp.setAttribute("d", dd); cp.appendChild(cpp); ins(cp);
          ins(mk({ fill: "none", stroke: id("m"), "stroke-width": "13", "stroke-linecap": "round", "clip-path": "url(#" + K + ")", "pointer-events": "none" }));
          var gl = document.createElementNS(NS, "g"); gl.setAttribute("clip-path", "url(#" + K + ")");
          gl.appendChild(ell2(mx + bw * (o.mir ? .69 : .31), my + bh * .24, bw * .15, bw * .072, o.mir ? 38 : -38, ".6")); gl.appendChild(ell2(mx + bw * (o.mir ? .81 : .19), my + bh * .43, bw * .026, bw * .026, 0, ".7")); ins(gl);
        }
        ins(mk({ fill: "none" })); par.removeChild(el);
      } else if (isPiece) {
        ins(mk({ stroke: null, "stroke-width": null }));
        ins(mk({ fill: id("p"), stroke: null, "stroke-width": null }));
        ins(ell2(mx + bw * (o.mir ? .66 : .34), my + bh * .27, bw * .2, bh * .09, o.mir ? 30 : -30, ".38"));
        ins(mk({ fill: "none" })); par.removeChild(el);
      } else par.replaceChild(mk({}), el);
    });
    var out = host.innerHTML; document.body.removeChild(host);
    return out;
  }
  /* casquette dessinée directement en 3/4 (d'après le croquis de l'enseignant) */
  function casq3q(c) {
    var W = ' stroke="' + c[1] + '" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
    return '<g transform="translate(0 6)">' +
      '<path d="M82 97Q124 102 160 96Q126 108 82 105Z" fill="#2b1f5c" opacity=".13"/>' +
      '<path d="M40 102C34 70 54 40 90 37C118 35 142 48 152 66Q108 71 80 95Q62 107 50 109Q41 110 40 102Z" fill="' + c[0] + '"' + W + '/>' +
      '<path d="M112 43C126 50 135 58 140 65L152 66C145 52 130 40 112 36Z" fill="' + c[1] + '" opacity=".16"/>' +
      '<path d="M48 94C45 78 54 62 70 51" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" opacity=".8"/>' +
      '<g fill="none" stroke="' + c[1] + '" stroke-width="2.8" stroke-linecap="round" opacity=".5"><path d="M85 46C76 64 70 82 72 100"/><path d="M89 46C94 58 100 68 106 79"/><path d="M112 46C126 53 135 59 140 65"/></g>' +
      '<ellipse cx="87" cy="38.5" rx="6.5" ry="4.2" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="3.2"/>' +
      '<path d="M80 95Q123 96 156 94C172 93 186 88 190.5 79C190 85 180 93 160 96Q122 99 80 97.5Z" fill="' + c[1] + '" opacity=".75"/>' +
      '<path d="M80 95Q105 72 152 66C166 64 180 65 188 70C194 75 193 82 186 85C176 90 164 93 154 93Q116 95 80 95Z" fill="' + c[0] + '"' + W + '/>' +
      '<path d="M88 93Q112 76 148 70" fill="none" stroke="' + c[2] + '" stroke-width="2.4" opacity=".75"/>' +
      '<path d="M156 73C168 72 180 75 185 80" fill="none" stroke="' + c[1] + '" stroke-width="2.2" opacity=".4"/>' +
      '</g>';
  }

  function svgRaw(id, o) {
    o = o || {};
    var p = P[id] || P.cimo; id = P[id] ? id : "cimo";
    var k = p.skins[o.skin] || p.skins[p.skinDef], mood = ({ n: 1, g: 1, b: 1 })[o.mood] ? o.mood : "n",
      acc = resolveAcc(id, o.acc), uid = ++uidN, gid = "cmpg" + uid, h = "";
    /* personnage équipé d'un chapeau : certains (grenouille) adaptent la position et la taille de leurs yeux */
    var pq = acc.tete && p.eyeEq ? Object.assign({}, p, { eye: p.eyeEq, face1: p.face1Eq || p.face1 }) : p;
    var hand = (p.handFill ? p.handFill(k) : (k.hand || k.b)), foot = (p.footFill ? p.footFill(k) : (k.foot || k.b));
    if (id === "hibou") hand = k.wing;
    var q3 = (o.vue === "3q" || o.vue === "3qg") && typeof document !== "undefined" && !!document.body, mir = q3 && o.vue === "3qg", qo = null, capH = "";
    if (q3) { qo = Object.assign({}, Q3, p.q3 || {}, o.q3 || {}); qo.gid = "cmpgQ"; if (mir) qo.mir = 1; }
    var vb = o.vue === "tete" ? (p.vbT || "14 -8 172 168") : (p.vb || "-20 -10 240 220");
    h += '<svg xmlns="http://www.w3.org/2000/svg" class="cmp-svg" viewBox="' + vb + '"' + (o.vue === "tete" && p.vbT ? ' style="overflow:hidden"' : "") + ' data-cmp-perso="' + id + '" data-cmp-mood="' + mood + '" role="img" aria-label="' + esc(o.titre || p.nom) + '">';
    var GT = mir ? ' gradientTransform="translate(1 0) scale(-1 1)"' : "";
    h += '<defs><radialGradient id="' + gid + '"' + GT + ' cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="' + k.a + '"/><stop offset="1" stop-color="' + k.b + '"/></radialGradient>' +
      (q3 ? '<radialGradient id="' + gid + 'r"' + GT + ' cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".58" stop-color="#2b1f5c" stop-opacity="0"/><stop offset="1" stop-color="#2b1f5c" stop-opacity=".36"/></radialGradient>' +
        '<radialGradient id="' + gid + 'b"' + GT + ' cx=".48" cy="1.08" r=".5"><stop offset="0" stop-color="#b9f0a0" stop-opacity=".42"/><stop offset="1" stop-color="#b9f0a0" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="' + gid + 'm"' + GT + ' x1="0" y1="0" x2=".62" y2=".62"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<radialGradient id="' + gid + 'p"' + GT + ' cx=".32" cy=".25" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1d0a52" stop-opacity=".34"/></radialGradient>' +
        '<radialGradient id="' + gid + 's"><stop offset="0" stop-color="#1d0a52" stop-opacity=".5"/><stop offset=".6" stop-color="#1d0a52" stop-opacity=".22"/><stop offset="1" stop-color="#1d0a52" stop-opacity="0"/></radialGradient>' : "") + '</defs>';
    if (mir) h += '<g transform="translate(200 0) scale(-1 1)">';
    if (o.vue !== "tete") h += q3 ? '<ellipse class="cmp-sh" cx="104" cy="192" rx="64" ry="9" fill="url(#' + gid + 's)"/>' : '<ellipse class="cmp-sh" cx="100" cy="192" rx="52" ry="7" fill="rgba(0,0,0,.25)"/>';
    h += '<g class="cmp-rig">';
    var i0 = h.length;
    if (acc.cou && acc.cou.a.back) h += wrapT(acc.cou.a.back(acc.cou.c), p.couT);
    if (p.back) h += leftTail(p.back(k, q3), p.tailT);
    var hlS = "", hrS = ""; /* déclarés ici : les personnages à cou (rig) n'ont pas de mains génériques */
    if (p.rig) { h += leftTail(p.rig(k, mood, gid, q3), p.tailT); }
    else {
    var handF = q3 && /^#[0-9a-f]{6}$/i.test(hand) ? shade(hand, -.12) : hand; /* main lointaine un peu plus sombre */
    if (!(p.rig || p.noHands)) {
      if (mood === "g") {
        hlS = '<g class="cmp-hl"' + (q3 ? ' style="transform-origin:30px 128px"' : "") + '>' + ell(30, 128, 15, 11, hand, S, ' transform="rotate(-35 30 128)"') + "</g>";
        hrS = '<g class="cmp-hr" style="transform-origin:170px 128px">' + ell(170, 128, 15, 11, handF, S, ' transform="rotate(35 170 128)"') + "</g>";
      } else {
        hlS = '<g class="cmp-hl"' + (q3 ? ' style="transform-origin:40px 146px"' : "") + '>' + ell(40, 146, 15, 11, hand, S, ' transform="rotate(25 40 146)"') + "</g>";
        hrS = '<g class="cmp-hr" style="transform-origin:160px 146px">' + ell(160, 146, 15, 11, handF, S, ' transform="rotate(-25 160 146)"') + "</g>";
      }
    }
    if (!p.noFeet) h += '<g class="cmp-ft" style="transform-origin:72px 180px">' + ell(72, 180, 20, 11, foot, S) + '</g><g class="cmp-ft" style="transform-origin:128px 180px">' + ell(128, 180, 20, 11, foot, S) + "</g>";
    if (q3 && !p.rig) h += '<g transform="translate(-1 3)">' + hrS + "</g>"; /* main lointaine : à moitié cachée derrière le corps */
    h += '<circle cx="100" cy="120" r="62" fill="url(#' + gid + ')" stroke="' + S + '" stroke-width="5"/>';
    var bl = p.belly || { cy: 144, rx: 34, ry: 28 };
    h += ell(100, bl.cy, bl.rx, bl.ry, k.bel);
    if (p.face0) h += p.face0(k);
    if (p.eyeBase) h += p.eyeBase(k);
    if (k.shiny) h += shineSVG(gid);
    }
    // mains (pour « wave » on peut lever la main droite)
    var handsLate = !!(acc.tete && acc.tete.a.handsAbove);
    if (!handsLate) h += q3 ? hlS : hlS + hrS;
    if (acc.cou) h += wrapT(acc.cou.a.draw(acc.cou.c, p), p.couT);
    if (!p.noCheeks) h += '<circle cx="64" cy="136" r="8" fill="#ffb3d1" opacity=".85"/><circle cx="136" cy="136" r="8" fill="#ffb3d1" opacity=".85"/>';
    var eyes = eyesSVG(pq, k, mood, uid);
    function teteS() {
      var t = "";
      if (acc.tete) {
        var adj = p.headAdj && p.headAdj[acc.tete.id], qa = q3 && p.q3acc && p.q3acc[acc.tete.id];
        if (q3 && acc.tete.id === "casquette") {
          capH = wrapT('<g transform="rotate(' + qo.lean + ' ' + qo.ox + ' ' + qo.oy + ')">' + (adj ? '<g transform="' + adj + '">' : "") + (qa ? '<g transform="' + qa + '">' : "") +
            casq3q(acc.tete.c) + (qa ? "</g>" : "") + (adj ? "</g>" : "") + "</g>", p.headT);
          t = "<!--CAP-->";
        } else {
          var hs = acc.tete.a.draw(acc.tete.c, p, gid);
          if (adj) hs = '<g transform="' + adj + '">' + hs + "</g>";
          hs = wrapT(hs, p.headT);
          if (qa) hs = '<g transform="' + qa + '">' + hs + "</g>";
          if (q3 && acc.tete.id === "couronne") hs = '<g data-w="cyl" transform="translate(100 0) scale(1.1 1) translate(-100 0)">' + hs + "</g>";
          t = hs;
        }
      }
      return t;
    }
    if (p.hatBehind) h += teteS(); /* grenouille : le chapeau est derrière les yeux, qui restent visibles */
    if (!p.eyesOnTop) h += eyes;
    if (pq.face1) h += pq.face1(k, mood, q3);
    h += mouthSVG(p, mood);
    if (p.face2) h += p.face2(k, mood, q3);
    if (p.eyesOnTop) h += eyes;
    if (mood === "b") h += tearSVG(pq);
    if (acc.visage) h += '<g class="cmp-glasses">' + acc.visage.a.draw(acc.visage.c, pq, gid, q3) + "</g>";
    if (!p.hatBehind) h += teteS();
    if (handsLate) h += q3 ? hlS : hlS + hrS;
    if (q3) {
      var inner = h.slice(i0).split(gid).join("cmpgQ").replace(/animation-delay:-?\d+s/g, "animation-delay:@@"), key = id + "|" + JSON.stringify(qo) + "|" + inner;
      h = h.slice(0, i0);
      if (!Q3CACHE[key]) Q3CACHE[key] = warp3q(inner, qo);
      h += Q3CACHE[key].split("cmpgQ").join(gid).replace(/@@/g, "-" + (uid % 5) + "s").replace("<!--CAP-->", capH);
    }
    if (k.shiny) h += sparkSVG();
    h += "</g>" + (mir ? "</g>" : "") + "</svg>";
    return h;
  }

  /* ───────────────────────── cadrage automatique (option cadre:"auto") ─────────────────────────
     Mesure le dessin réel (équipement compris) et calcule le cadre pour que le personnage soit CENTRÉ et que rien ne soit coupé.
       vue "face" (défaut) : cadre de même format que d'habitude (240×220), centré sur le personnage ; il reste de la place pour un chapeau
                             (option marge = hauteur réservée au-dessus, 30 par défaut). Le cadre s'agrandit seulement si le personnage est très grand (lapin, girafe).
       vue "tete"          : cadre CARRÉ centré sur la tête et le haut du corps, avec oreilles, ailes, crinière, chapeau… entiers (pastilles, grilles, avatars).
     Sans document (pas de navigateur) ou en vue 3/4, le cadre habituel est conservé. */
  var BBC = {};
  function bboxOf(markup) {
    var NS = "http://www.w3.org/2000/svg", host = document.createElementNS(NS, "svg");
    host.setAttribute("width", "240"); host.setAttribute("height", "220");
    host.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
    host.innerHTML = markup.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    document.body.appendChild(host);
    var rig = host.querySelector(".cmp-rig"), r = null;
    try { var b = rig && rig.getBBox(); if (b && b.width) r = [b.x, b.y, b.width, b.height]; } catch (e) { }
    document.body.removeChild(host);
    return r;
  }
  function cadreOf(id, o) {
    var v = o.vue;
    if (v === "3q" || v === "3qg" || typeof document === "undefined" || !document.body) return null;
    var tete = v === "tete", acc = tete ? o.acc : { tete: null, visage: null, cou: null },
      key = id + "|" + (tete ? JSON.stringify(resolveAcc(id, acc)) : "nu") + "|" + (tete ? "t" : "f"), bb = BBC[key];
    if (!bb) {
      bb = bboxOf(svgRaw(id, { skin: o.skin, mood: "n", acc: acc, vue: tete ? "tete" : undefined }));
      if (!bb) return null;
      BBC[key] = bb;
    }
    var x = bb[0] - 3, y = bb[1] - 3, w = bb[2] + 6, h = bb[3] + 6, cx = x + w / 2; // + épaisseur du trait
    if (tete) {
      var hh = Math.min(y + h, 188, y + 150) - y, S = Math.max(w, hh) + 8; // très grand (girafe, serpent, lapin) : on garde la tête et le haut du corps
      return { vb: [cx - S / 2, y - 4, S, S], hide: true };
    }
    var marge = o.marge === undefined ? 30 : o.marge, top = y - marge, bot = Math.max(y + h, 196),
      H = Math.max(220, bot - top + 8), W = H * 240 / 220;
    return { vb: [cx - W / 2, (top + bot) / 2 - H / 2, W, H] };
  }
  function svg(id, o) {
    o = o || {};
    var s = svgRaw(id, o);
    if (!o.cadre) return s;
    var q = P[id] ? id : "cimo", c = cadreOf(q, o);
    if (!c) return s;
    s = s.replace(/viewBox="[^"]*"/, 'viewBox="' + c.vb.map(function (n) { return +n.toFixed(1); }).join(" ") + '"');
    if (c.hide && s.indexOf('style="overflow:hidden"') < 0) s = s.replace('class="cmp-svg"', 'class="cmp-svg" style="overflow:hidden"');
    return s;
  }

  /* ───────────────────────── animations ───────────────────────── */
  var DUR = { walk: 1800, jump: 1600, spin: 1300, salto: 1200, stars: 1600, wave: 1500, shake: 800, dance: 1800, pop: 700 };
  var ANIMS = Object.keys(DUR);
  var RANDOM = ["jump", "spin", "salto", "stars"];

  var CSS = [
    ".cmp{display:block;position:relative;width:100%;line-height:0}",
    ".cmp svg,.cmp-svg{display:block;width:100%;height:auto;overflow:visible}",
    ".cmp .cmp-rig{transform-origin:100px 192px;animation:cmp-bob 3.2s ease-in-out infinite}",
    ".cmp .cmp-sh{transform-origin:100px 192px;transform-box:view-box}",
    ".cmp .cmp-eyes{animation:cmp-blink 5s infinite}",
    ".cmp .cmp-tail{transform-origin:50px 168px;animation:cmp-tail 2.6s ease-in-out infinite alternate}",
    ".cmp .cmp-mt{opacity:0}",
    ".cmp .cmp-tear{transform-box:fill-box;transform-origin:50% 0;opacity:0;animation:cmp-tear 2.4s ease-in infinite}",
    "@keyframes cmp-tear{0%{opacity:0;transform:translateY(0) scale(.3)}14%{opacity:1;transform:translateY(1px) scale(1)}72%{opacity:1;transform:translateY(calc(var(--d) * .8)) scale(1)}100%{opacity:0;transform:translateY(var(--d)) scale(.9)}}",
    "@media (prefers-reduced-motion:reduce){.cmp .cmp-tear{animation:none;opacity:.9;transform:translateY(4px)}}",
    ".cmp .cmp-bub{transform-box:fill-box;transform-origin:center;opacity:0;animation:cmp-bub 3.2s ease-in infinite}",
    "@keyframes cmp-bub{0%{opacity:0;transform:translateY(0) translateX(0) scale(.5)}12%{opacity:.9}30%{transform:translateY(-12px) translateX(2px) scale(.8)}55%{transform:translateY(-27px) translateX(-2px) scale(1)}85%{opacity:.8}100%{opacity:0;transform:translateY(-46px) translateX(2px) scale(1.15)}}",
    "@media (prefers-reduced-motion:reduce){.cmp .cmp-bub{animation:none;opacity:.8}}",
    ".cmp .cmp-bulb{animation:cmp-bulb 1.8s ease-in-out infinite}",
    ".cmp .cmp-halo{animation:cmp-halo 1.8s ease-in-out infinite}",
    "@keyframes cmp-bulb{0%,100%{opacity:.4}25%,55%{opacity:1}}",
    "@keyframes cmp-halo{0%,100%{opacity:0;transform:scale(.6)}25%,55%{opacity:.95;transform:scale(1.15)}}",
    ".cmp .cmp-halo{transform-box:fill-box;transform-origin:center}",
    "@media (prefers-reduced-motion:reduce){.cmp .cmp-bulb{animation:none;opacity:1}.cmp .cmp-halo{animation:none;opacity:.7}}",
    ".cmp .cmp-sw{opacity:0;animation:cmp-sweep 4s ease-in-out infinite}",
    "@keyframes cmp-sweep{0%,55%{transform:translateX(0);opacity:0}62%{opacity:.7}88%{transform:translateX(150px);opacity:0}100%{transform:translateX(150px);opacity:0}}",
    ".cmp .cmp-tw{transform-box:fill-box;transform-origin:center;opacity:0;animation:cmp-twinkle 3.3s ease-in-out infinite}",
    "@keyframes cmp-twinkle{0%,100%{opacity:0;transform:scale(.2) rotate(0deg)}45%{opacity:1;transform:scale(1) rotate(45deg)}70%{opacity:0;transform:scale(.3) rotate(90deg)}}",
    "@keyframes cmp-bob{0%,100%{transform:none}50%{transform:translateY(-3px) scale(.99,1.018)}}",
    "@keyframes cmp-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}",
    "@keyframes cmp-tail{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}",
    /* sauter */
    ".cmp.a-jump .cmp-rig{animation:cmp-jump 1.6s cubic-bezier(.3,.7,.4,1)}",
    ".cmp.a-jump .cmp-sh{animation:cmp-shj2 1.6s ease-in-out}",
    "@keyframes cmp-jump{0%{transform:translateY(0) scale(1,1)}10%{transform:translateY(5px) scale(1.07,.91)}28%{transform:translateY(-44px) scale(.98,1.05)}46%{transform:translateY(0) scale(1.05,.94)}56%{transform:translateY(4px) scale(1.06,.92)}74%{transform:translateY(-44px) scale(.98,1.05)}92%{transform:translateY(0) scale(1.05,.94)}100%{transform:translateY(0) scale(1,1)}}",
    "@keyframes cmp-shj{0%,100%{transform:none;opacity:1}50%{transform:scale(.7);opacity:.45}}",
    "@keyframes cmp-shj2{0%,46%,56%,100%{transform:none;opacity:1}28%,74%{transform:scale(.7);opacity:.45}}",
    /* tourner */
    ".cmp.a-spin .cmp-rig{animation:cmp-spin 1.3s ease-in-out}",
    "@keyframes cmp-spin{0%{transform:none}12%{transform:translateY(5px) scale(1.04,.95)}30%{transform:translateY(-14px) scale(.03,1.04)}50%{transform:translateY(-16px) scale(-1,1.05)}70%{transform:translateY(-14px) scale(-.03,1.04)}88%{transform:translateY(0) scale(1.02,.97)}100%{transform:none}}",
    /* salto */
    ".cmp.a-salto .cmp-rig{transform-origin:100px 130px;animation:cmp-salto 1.2s ease-in-out}",
    ".cmp.a-salto .cmp-sh{animation:cmp-shj 1.2s ease-in-out}",
    "@keyframes cmp-salto{0%{transform:translateY(0) rotate(0deg) scale(1,1)}14%{transform:translateY(8px) rotate(0deg) scale(1.06,.92)}55%{transform:translateY(-62px) rotate(200deg) scale(1,1)}85%{transform:translateY(0) rotate(360deg) scale(1.04,.95)}100%{transform:translateY(0) rotate(360deg) scale(1,1)}}",
    /* étoiles : petit tressautement */
    ".cmp.a-stars .cmp-rig{animation:cmp-stars 1.6s ease-in-out}",
    "@keyframes cmp-stars{0%,100%{transform:none}15%{transform:translateY(-10px) rotate(-4deg)}30%{transform:translateY(0) rotate(0)}45%{transform:translateY(-10px) rotate(4deg)}60%{transform:translateY(0)}75%{transform:translateY(-6px) rotate(-3deg)}}",
    ".cmp-spk{position:absolute;pointer-events:none;line-height:1;animation:cmp-spk 1.7s ease-out both;font-size:var(--cmp-s,22px)}",
    "@keyframes cmp-spk{0%{opacity:0;transform:translateY(8px) scale(.3)}25%{opacity:1}100%{opacity:0;transform:translateY(-34px) scale(1.2) rotate(40deg)}}",
    /* coucou */
    ".cmp .cmp-ear{animation:cmp-ear 5.5s ease-in-out infinite}",
    ".cmp .cmp-earF{animation-delay:-2.4s}",
    ".cmp .cmp-wg{animation:cmp-wing 3.8s ease-in-out infinite}",
    ".cmp .cmp-wgF{animation-delay:-.15s}",
    "@keyframes cmp-wing{0%,66%,100%{transform:none}76%{transform:rotate(-7deg)}86%{transform:rotate(3deg)}}",
    ".cmp.a-walk .cmp-ear,.cmp.a-dance .cmp-ear{animation:cmp-earflap .3s ease-in-out 6 alternate}",
    ".cmp.a-walk .cmp-wg,.cmp.a-dance .cmp-wg{animation:cmp-flap .3s ease-in-out 6 alternate}",
    ".cmp.a-jump .cmp-ear{animation:cmp-earflap .4s ease-in-out 4 alternate}",
    ".cmp.a-jump .cmp-wg{animation:cmp-flap .4s ease-in-out 4 alternate}",
    "@keyframes cmp-earflap{from{transform:rotate(-9deg)}to{transform:rotate(7deg)}}",
    "@keyframes cmp-flap{from{transform:rotate(-8deg)}to{transform:rotate(6deg)}}",
    "@keyframes cmp-ear{0%,84%,100%{transform:none}89%{transform:rotate(-9deg)}94%{transform:rotate(4deg)}}",
    ".cmp.q3 .cmp-hl,.cmp.q3 .cmp-hr{animation:cmp-sway 3.4s ease-in-out infinite}",
    ".cmp.q3 .cmp-hr{animation-delay:-1.7s}",
    "@keyframes cmp-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}",
    /* marche : le corps rebondit, les pieds avancent à tour de rôle, les bras balancent, la queue remue */
    ".cmp.a-walk .cmp-rig{transform-origin:100px 192px;animation:cmp-walk .6s ease-in-out 3}",
    "@keyframes cmp-walk{0%,50%,100%{transform:translateY(0) rotate(1deg)}25%,75%{transform:translateY(-6px) rotate(-1deg)}}",
    ".cmp.a-walk .cmp-ft{animation:cmp-step .6s linear 3}",
    ".cmp.a-walk .cmp-ft + .cmp-ft{animation-delay:-.3s}",
    "@keyframes cmp-step{0%{transform:translate(-9px,0)}25%{transform:translate(0,-8px)}50%{transform:translate(9px,0)}75%{transform:translate(0,0)}100%{transform:translate(-9px,0)}}",
    ".cmp.q3.a-walk .cmp-hl{animation:cmp-swing .6s ease-in-out 3 alternate}",
    ".cmp.q3.a-walk .cmp-hr{animation:cmp-swing .6s ease-in-out 3 alternate-reverse}",
    "@keyframes cmp-swing{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}",
    ".cmp.a-walk .cmp-tail{animation-duration:.6s}",
    ".cmp{--wy:-46px}",
    ".cmp .cmp-hr{--w0:-65deg}",
    ".cmp .cmp-hl{--w0:65deg}",
    ".cmp svg[data-cmp-mood=g]{--wy:-30px}",
    ".cmp svg[data-cmp-mood=g] .cmp-hr{--w0:55deg}",
    ".cmp svg[data-cmp-mood=g] .cmp-hl{--w0:-55deg}",
    ".cmp.a-wave .cmp-hr{animation:cmp-wave 1.6s ease-in-out}",
    ".cmp.q3.a-wave .cmp-hr{animation:none}",
    ".cmp.q3.a-wave .cmp-hl{animation:cmp-wavel 1.6s ease-in-out}",
    /* la main se dresse vers le haut (rotation = w0) puis balance de gauche à droite (± 20°) autour du poignet */
    "@keyframes cmp-wave{0%,100%{transform:none}14%,88%{transform:translate(8px,var(--wy)) rotate(var(--w0))}28%,56%{transform:translate(15px,var(--wy)) rotate(calc(var(--w0) + 28deg))}42%,70%{transform:translate(1px,var(--wy)) rotate(calc(var(--w0) - 28deg))}}",
    "@keyframes cmp-wavel{0%,100%{transform:none}14%,88%{transform:translate(-8px,var(--wy)) rotate(calc(var(--w0) + 194deg))}28%,56%{transform:translate(-15px,var(--wy)) rotate(calc(var(--w0) + 168deg))}42%,70%{transform:translate(-1px,var(--wy)) rotate(calc(var(--w0) + 220deg))}}",
    /* non / oups */
    ".cmp.a-shake .cmp-rig{animation:cmp-shake .8s ease-in-out}",
    "@keyframes cmp-shake{0%,100%{transform:none}15%{transform:translateX(-9px) rotate(-3deg)}30%{transform:translateX(9px) rotate(3deg)}45%{transform:translateX(-7px) rotate(-2deg)}60%{transform:translateX(7px) rotate(2deg)}80%{transform:translateX(-3px)}}",
    /* danse */
    ".cmp.a-dance .cmp-rig{animation:cmp-dance .6s ease-in-out 3}",
    "@keyframes cmp-dance{0%,100%{transform:rotate(-6deg) translateY(0)}25%{transform:rotate(0) translateY(-14px)}50%{transform:rotate(6deg) translateY(0)}75%{transform:rotate(0) translateY(-14px)}}",
    /* apparition en douceur */
    ".cmp.t-out .cmp-rig{transform-origin:100px 192px;animation:cmp-tout .15s ease-in forwards}",
    ".cmp.t-in .cmp-rig{transform-origin:100px 192px;animation:cmp-tin .26s cubic-bezier(.3,1.4,.5,1)}",
    "@keyframes cmp-tout{to{transform:translateY(-6px) scale(.06,1.04)}}",
    "@keyframes cmp-tin{from{transform:translateY(-6px) scale(.06,1.04)}to{transform:none}}",
    ".cmp.a-pop .cmp-rig{animation:cmp-pop .7s cubic-bezier(.3,1.3,.5,1) both}",
    "@keyframes cmp-pop{0%{opacity:0;transform:translateY(20px) scale(.85)}60%{opacity:1}100%{opacity:1;transform:none}}",
    /* parler */
    ".cmp.talk .cmp-mc{animation:cmp-tkc .46s steps(1) infinite}",
    ".cmp.talk .cmp-mt{animation:cmp-tkt .46s steps(1) infinite}",
    ".cmp.talk .cmp-mo:not(.cmp-mc):not(.cmp-mt){transform-origin:100px 142px;animation:cmp-tkg .46s ease-in-out infinite alternate}",
    ".cmp.talk .cmp-beak{transform-origin:100px 138px;animation:cmp-tkg .36s ease-in-out infinite alternate}",
    "@keyframes cmp-tkc{0%{opacity:1}50%{opacity:0}}",
    "@keyframes cmp-tkt{0%{opacity:0}50%{opacity:1}}",
    "@keyframes cmp-tkg{from{transform:scaleY(.6)}to{transform:scaleY(1.12)}}",
    "@media(prefers-reduced-motion:reduce){.cmp *,.cmp-spk{animation:none!important}.cmp-spk{display:none}}"
  ].join("\n");

  function injectCSS() {
    if (typeof document === "undefined" || document.getElementById("cmp-style")) return;
    var st = document.createElement("style"); st.id = "cmp-style"; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function mount(el, id, o) {
    injectCSS();
    if (typeof el === "string") el = document.querySelector(el);
    if (!el) return null;
    var st = { id: P[id] ? id : "cimo", skin: o && o.skin, mood: (o && o.mood) || "n", acc: (o && o.acc) || {}, vue: o && o.vue, q3: o && o.q3, cadre: o && o.cadre, marge: o && o.marge };
    var wrap = document.createElement("div"), timer = 0, talking = false;
    wrap.className = "cmp" + (st.vue === "3q" || st.vue === "3qg" ? " q3" : ""); el.innerHTML = ""; el.appendChild(wrap);
    function draw() { wrap.classList.toggle("q3", st.vue === "3q" || st.vue === "3qg"); wrap.innerHTML = svg(st.id, st); }
    var turning = 0, VUES = ["face", "3q", "3qg"];
    function cur() { return st.vue === "3q" || st.vue === "3qg" ? st.vue : "face"; }
    function clear() { clearTimeout(timer); ANIMS.forEach(function (a) { wrap.classList.remove("a-" + a); }); }
    function sparkles() {
      var n = 7, w = wrap.clientWidth || 200, i, s;
      wrap.style.setProperty("--cmp-s", Math.max(14, w * .11) + "px");
      for (i = 0; i < n; i++) {
        s = document.createElement("span"); s.className = "cmp-spk";
        s.textContent = ["⭐", "✨", "🌟"][i % 3];
        s.style.left = (8 + Math.random() * 78) + "%"; s.style.top = (4 + Math.random() * 55) + "%"; s.style.animationDelay = (i * .12) + "s";
        wrap.appendChild(s); (function (x) { setTimeout(function () { x.remove(); }, 2300); })(s);
      }
    }
    var ctl = {
      el: wrap,
      get state() { return { id: st.id, skin: st.skin, mood: st.mood, acc: st.acc, vue: cur() }; },
      set: function (n) {
        n = n || {};
        if ("skin" in n) st.skin = n.skin;
        if ("mood" in n) st.mood = n.mood;
        if ("acc" in n) st.acc = Object.assign({}, st.acc, n.acc);
        if ("id" in n && P[n.id]) { st.id = n.id; if (!("acc" in n)) st.acc = {}; }
        if ("vue" in n) st.vue = n.vue === "face" ? undefined : n.vue;
        if ("cadre" in n) st.cadre = n.cadre;
        draw(); return ctl;
      },
      /* vue : "face" | "3q" (3/4 vers la droite) | "3qg" (3/4 vers la gauche, miroir) — change sans animation */
      vue: function (v) { return ctl.set({ vue: v }); },
      /* tourne le personnage avec une petite animation. turn() → vue suivante (face → 3/4 droite → 3/4 gauche → face…) ; turn("3qg") → vue précise */
      turn: function (to) {
        var from = cur();
        if (!to) to = VUES[(VUES.indexOf(from) + 1) % VUES.length];
        if (to === from || VUES.indexOf(to) < 0) return ctl;
        clearTimeout(turning); clear(); wrap.classList.remove("t-in"); wrap.classList.add("t-out");
        turning = setTimeout(function () {
          st.vue = to === "face" ? undefined : to; draw();
          wrap.classList.remove("t-out"); void wrap.offsetWidth; wrap.classList.add("t-in");
          turning = setTimeout(function () { wrap.classList.remove("t-in"); }, 300);
        }, 150);
        return ctl;
      },
      mood: function (m) { return ctl.set({ mood: m }); },
      play: function (k) {
        if (!DUR[k]) k = RANDOM[Math.floor(Math.random() * RANDOM.length)];
        if (reduced()) return ctl;
        clear(); void wrap.offsetWidth; wrap.classList.add("a-" + k);
        if (k === "stars") sparkles();
        timer = setTimeout(function () { wrap.classList.remove("a-" + k); }, DUR[k] + 80);
        return ctl;
      },
      random: function () { return ctl.play(); },
      talk: function (on) { talking = on !== false; wrap.classList.toggle("talk", talking); return ctl; },
      destroy: function () { clear(); if (wrap.parentNode) wrap.remove(); }
    };
    draw(); return ctl;
  }


  /* Dessin des seuls accessoires (pour d'autres rendus : vue 3/4, 2.5D…). acc = {tete:"couronne:jaune", visage:"lunettes", cou:null} */
  function accSVG(id, over) {
    var p = P[id] || P.cimo; id = P[id] ? id : "cimo";
    var acc = resolveAcc(id, over), gid = "cmpa" + (++uidN), r = { back: "", cou: "", visage: "", tete: "" };
    if (acc.cou) { r.cou = wrapT(acc.cou.a.draw(acc.cou.c, p), p.couT); if (acc.cou.a.back) r.back = wrapT(acc.cou.a.back(acc.cou.c), p.couT); }
    if (acc.visage) r.visage = acc.visage.a.draw(acc.visage.c, p, gid);
    if (acc.tete) {
      var hs = acc.tete.a.draw(acc.tete.c, p, gid), adj = p.headAdj && p.headAdj[acc.tete.id];
      if (adj) hs = '<g transform="' + adj + '">' + hs + "</g>";
      r.tete = wrapT(hs, p.headT);
    }
    return r;
  }

  /* ───────────────────────── catalogue public ───────────────────────── */
  var persos = Object.keys(P).map(function (id) {
    var p = P[id];
    return { id: id, nom: p.nom, role: p.role, accDefaut: p.acc || {}, skins: Object.keys(p.skins).map(function (s) { return { id: s, nom: p.skins[s].nom }; }) };
  });
  var accessoires = Object.keys(ACC).map(function (id) {
    return { id: id, nom: ACC[id].nom, slot: ACC[id].slot, couleurs: Object.keys(COUL), couleurDef: ACC[id].def };
  });

  root.CMPersos = {
    version: "1.1", svg: svg, accSVG: accSVG, palette: COUL, mount: mount, persos: persos, accessoires: accessoires,
    couleurs: Object.keys(COUL), animations: ANIMS.slice(), vues: ["face", "3q", "3qg"], injectCSS: injectCSS
  };
  injectCSS();
})(typeof window !== "undefined" ? window : this);
