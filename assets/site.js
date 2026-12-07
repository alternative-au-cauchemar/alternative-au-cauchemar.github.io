// Recherche dans les références + chapitre actif dans le sommaire.
(function () {
  const q = document.getElementById('q');
  const count = document.getElementById('qcount');
  const none = document.getElementById('noresult');
  const chapters = [...document.querySelectorAll('.chapter')];
  const tocLinks = [...document.querySelectorAll('.toc li a')];
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // texte d'origine de chaque entrée (pour retirer le surlignage)
  const entries = [...document.querySelectorAll('.entry')].map(el => ({ el, html: el.innerHTML, text: norm(el.textContent) }));

  function highlight(el, terms) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const t = norm(n.nodeValue);
      const hits = [];
      terms.forEach(term => { let i = t.indexOf(term); while (i > -1) { hits.push([i, i + term.length]); i = t.indexOf(term, i + term.length); } });
      if (!hits.length) return;
      hits.sort((a, b) => a[0] - b[0]);
      const frag = document.createDocumentFragment(); let pos = 0;
      hits.forEach(([a, b]) => {
        if (a < pos) return;
        frag.append(n.nodeValue.slice(pos, a));
        const m = document.createElement('mark'); m.textContent = n.nodeValue.slice(a, b); frag.append(m); pos = b;
      });
      frag.append(n.nodeValue.slice(pos));
      n.replaceWith(frag);
    });
  }

  let timer;
  function run() {
    const terms = norm(q.value.trim()).split(/\s+/).filter(Boolean);
    let shown = 0;
    entries.forEach(e => {
      e.el.innerHTML = e.html;
      const ok = terms.every(t => e.text.includes(t));
      e.el.hidden = !ok;
      if (ok) { shown++; if (terms.length) highlight(e.el, terms); }
    });
    chapters.forEach((c, i) => {
      const any = c.querySelector('.entry:not([hidden])');
      c.hidden = !any;
      tocLinks[i] && tocLinks[i].parentElement.classList.toggle('dim', !any);
    });
    none.hidden = shown > 0;
    count.textContent = terms.length ? `${shown} entrée${shown > 1 ? 's' : ''} sur ${entries.length}` : '';
  }
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });

  // chapitre visible -> lien actif dans le sommaire
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(items => {
      items.forEach(it => {
        if (!it.isIntersecting) return;
        const i = chapters.indexOf(it.target);
        tocLinks.forEach((a, j) => a.classList.toggle('active', j === i));
      });
    }, { rootMargin: '-10% 0px -80% 0px' });
    chapters.forEach(c => io.observe(c));
  }
})();
