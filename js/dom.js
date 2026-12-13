// Petits outils pour fabriquer l'interface.

/** Crée un élément : h('button', { class: 'btn', onclick: f }, 'Texte') */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val == null || val === false) continue;
      if (key === 'class') el.className = val;
      else if (key === 'html') el.innerHTML = val;
      else if (key.startsWith('on') && typeof val === 'function') el.addEventListener(key.slice(2), val);
      else if (key === 'value' || key === 'disabled' || key === 'readOnly' || key === 'hidden') el[key] = val;
      else el.setAttribute(key, val === true ? '' : String(val));
    }
  }
  addKids(el, children);
  return el;
}

function addKids(el, kids) {
  for (const kid of kids) {
    if (kid == null || kid === false || kid === true) continue;
    if (Array.isArray(kid)) addKids(el, kid);
    else el.append(kid instanceof Node ? kid : String(kid));
  }
}

/**
 * Texte enrichi pour les leçons :
 *  **gras**, [V:mot] souligné rouge, [S:mot] bleu, [C:mot] jaune, \n retour à la ligne.
 */
export function rich(text) {
  const lignes = String(text).split('\n');
  if (lignes.length > 1) return lignes.flatMap((l, i) => (i ? [h('br'), ...rich(l)] : rich(l)));
  const out = [];
  const re = /\*\*(.+?)\*\*|\[([VSC]):([^\]]+)\]/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] ? h('strong', null, m[1]) : h('span', { class: `hl m-${m[2]}` }, m[3]));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Relance une animation CSS sur un élément. */
export function replay(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
