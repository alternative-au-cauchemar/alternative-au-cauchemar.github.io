// Recherche dans les références + chapitre actif dans le sommaire.
// La recherche porte sur l'intitulé, les sources et la phrase du livre (repliée) avec ses voisines.
// Si des mots tapés sont dans la phrase, elle se déplie.
// Les petits mots sont ignorés ; une entrée s'affiche si elle contient la plupart des mots tapés
// (tous jusqu'à deux mots, au moins 60 % au-delà). Les mots en commun sont surlignés.
(function () {
  const q = document.getElementById('q');
  const qp = document.getElementById('qp');   // case Page (absente tant qu'on n'a pas les pages)
  const count = document.getElementById('qcount');
  const none = document.getElementById('noresult');
  const chapters = [...document.querySelectorAll('.chapter')];
  const tocLinks = [...document.querySelectorAll('.toc li a')];
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘ʼ]/g, "'").toLowerCase();
  const STOP = new Set(('le la les l de des du d un une et en a au aux pour par sur dans que qu qui est ou ne pas se sa son ses ' +
    'ce cet cette ces c il elle ils elles on nous vous leur leurs plus moins y the of and in to is').split(' '));
  const tokens = s => norm(s).match(/[a-z0-9]+(?:[.,][0-9]+)?/g) || [];

  const entries = [...document.querySelectorAll('.entry')].map(el => {
    const ctx = el.querySelector('details.where');
    return { el, ctx, html: el.innerHTML, words: new Set(tokens(el.textContent)),
             ctxWords: new Set(tokens((ctx ? ctx.querySelector('.full').textContent : '') + ' ' + (el.dataset.large || ''))) };
  });
  const stem = t => t.length > 4 ? t.replace(/(es|s|x)$/, '') : t;           // pluriels
  const has = (set, t) => { if (set.has(t)) return true; if (t.length < 4) return false;
    const s = stem(t); for (const w of set) if (w.startsWith(s)) return true; return false; };

  function highlight(el, terms) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // mots courts : mot entier ; mots longs : début de mot (racine sans pluriel)
    const re = new RegExp('(^|[^a-z0-9])(' + terms.map(t => t.length < 4 ? esc(t) + '(?![a-z0-9])' : esc(stem(t))).join('|') + ')', 'g');
    nodes.forEach(n => {
      const t = norm(n.nodeValue); if (t.length !== n.nodeValue.length) return;   // sécurité sur les index
      const hits = []; let m; re.lastIndex = 0;
      while ((m = re.exec(t))) { const a = m.index + m[1].length; hits.push([a, a + m[2].length]); }
      if (!hits.length) return;
      const frag = document.createDocumentFragment(); let pos = 0;
      hits.forEach(([a, b]) => { if (a < pos) return; frag.append(n.nodeValue.slice(pos, a));
        const mk = document.createElement('mark'); mk.textContent = n.nodeValue.slice(a, b); frag.append(mk); pos = b; });
      frag.append(n.nodeValue.slice(pos)); n.replaceWith(frag);
    });
  }

  let timer;
  function run() {
    let terms = tokens(q.value).filter(t => !STOP.has(t) && (t.length > 1 || /\d/.test(t)));
    terms = [...new Set(terms)];
    const need = terms.length <= 2 ? terms.length : Math.ceil(terms.length * 0.6);
    const pg = qp ? parseInt(qp.value, 10) : NaN;
    // page d'une entrée : « 34 » ou « 34-35 » ; on garde l'entrée si la page demandée est dans l'intervalle
    const onPage = el => { const m = (el.dataset.page || '').match(/\d+/g); if (!m) return false;
      const a = +m[0], b = +(m[1] || m[0]); return pg >= a && pg <= b; };
    let shown = 0;
    entries.forEach(e => {
      e.el.innerHTML = e.html;
      const ctx = e.el.querySelector('details.where');
      const hit = terms.filter(t => has(e.words, t) || has(e.ctxWords, t));
      const ok = (!terms.length || hit.length >= need) && (isNaN(pg) || onPage(e.el));
      e.el.hidden = !ok;
      if (ctx) ctx.open = !!(ok && terms.length && hit.some(t => has(e.ctxWords, t)));
      if (ok) { shown++; if (terms.length) highlight(e.el, hit); }
    });
    chapters.forEach((c, i) => {
      const any = c.querySelector('.entry:not([hidden])');
      c.hidden = !any;
      tocLinks[i] && tocLinks[i].parentElement.classList.toggle('dim', !any);
    });
    none.hidden = shown > 0;
    count.textContent = (terms.length || !isNaN(pg)) ? `${shown} référence${shown > 1 ? 's' : ''} sur ${entries.length}` : '';
  }
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 150); });
  if (qp) qp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 150); });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(items => {
      items.forEach(it => { if (!it.isIntersecting) return;
        const i = chapters.indexOf(it.target); tocLinks.forEach((a, j) => a.classList.toggle('active', j === i)); });
    }, { rootMargin: '-10% 0px -80% 0px' });
    chapters.forEach(c => io.observe(c));
  }
})();
