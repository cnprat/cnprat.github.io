/* =====================================================================
   NOTÍCIES
   Mostra les notícies de noticies/noticies.js, que es genera a partir
   dels fitxers noticies/AAAAMMDD-titol.json (es publiquen des de Pages CMS
   i una GitHub Action regenera noticies.js). No cal tocar aquest fitxer per publicar:
   instruccions a noticies/COM-PUBLICAR.md.
   El camp contenido pot ser HTML (editor de Pages CMS) o text pla.
   Traduccions: camps opcionals titulo_es, contenido_es, titulo_en, contenido_en.
   ===================================================================== */
(function () {
  const ARREL = window.ARREL_WEB || new URL('../', document.currentScript.src).href;
  const L = window.IDIOMA || 'ca';
  const tr = window.tr || (o => typeof o === 'object' ? o.ca : o);
  // L'editor de Pages CMS desa les traduccions buides com "<p></p>": es tracten com a buides
  // perquè surti el català en lloc d'una notícia sense text.
  const buit = v => !(v || '').replace(/<[^>]*>|&nbsp;|\s/g, '');
  const camp = (o, k) => (o && window.IDIOMA && window.IDIOMA !== 'ca' && !buit(o[k + '_' + window.IDIOMA]))
    ? o[k + '_' + window.IDIOMA] : (o && o[k]) || '';
  const MESOS = {
    ca: ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'],
    es: ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  }[L];
  const T = {
    club: { ca: 'Notícies del club', es: 'Noticias del club', en: 'Club news' },
    totes: { ca: '← Totes les notícies', es: '← Todas las noticias', en: '← All news' },
    veure: { ca: 'Veure totes les notícies', es: 'Ver todas las noticias', en: 'See all news' },
    cap: { ca: 'Encara no hi ha notícies publicades.', es: 'Todavía no hay noticias publicadas.', en: 'No news published yet.' },
    noTrobada: { ca: "No s'ha trobat aquesta notícia.", es: 'No se ha encontrado esta noticia.', en: 'This news item could not be found.' },
    noticia: { ca: 'Notícia', es: 'Noticia', en: 'News' },
    error: { ca: "No s'han pogut carregar les notícies.", es: 'No se han podido cargar las noticias.', en: 'News could not be loaded.' },
    anys: { ca: 'Filtra per any', es: 'Filtrar por año', en: 'Filter by year' },
    totesAnys: { ca: 'Totes', es: 'Todas', en: 'All' },
    pagines: { ca: 'Pàgines de notícies', es: 'Páginas de noticias', en: 'News pages' },
    anterior: { ca: 'Anterior', es: 'Anterior', en: 'Previous' },
    seguent: { ca: 'Següent', es: 'Siguiente', en: 'Next' },
    pagina: { ca: 'Pàgina', es: 'Página', en: 'Page' },
    capAny: { ca: "No hi ha notícies d'aquest any.", es: 'No hay noticias de este año.', en: 'No news from this year.' },
  };
  const PER_PAGINA = 9;
  const esc = s => (s || '').toString().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Les imatges poden ser un enllaç complet (https://...) o una ruta dins la web (imatges/noticies/foto.jpg)
  const rutaImatge = s => !s ? '' : /^(https?:)?\/\//.test(s) ? s : ARREL + s.replace(/^\.?\//, '');

  // "DD/MM/AA", "DD/MM/AAAA" o "AAAA-MM-DD" -> Date. Si falla, es fa servir la data del nom del fitxer.
  function llegeixData(text, fitxer) {
    const t = (text || '').trim();
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t);
    if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]);
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
    if (iso) return new Date(+iso[1], iso[2] - 1, +iso[3]);
    const f = /^(\d{4})(\d{2})(\d{2})/.exec(fitxer);
    return f ? new Date(+f[1], f[2] - 1, +f[3]) : null;
  }
  // Notícies antigues sense data exacta (nomes_any: true): només l'any
  const dataNoticia = n => n.nomesAny && n.data ? String(n.data.getFullYear()) : dataText(n.data);
  const dataText = d => !d ? '' : L === 'en'
    ? `${MESOS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
    : `${d.getDate()} ${MESOS[d.getMonth()]} ${d.getFullYear()}`;

  // El contingut pot ser HTML (editor de Pages CMS) o text pla (notícies antigues)
  const esHTML = text => /^\s*<[a-z]/i.test(text || '');

  // HTML de l'editor: es treuen scripts i atributs perillosos; les rutes d'imatge es fan relatives a l'arrel
  function netejaHTML(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, object, embed, form').forEach(e => e.remove());
    doc.body.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => {
      if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) e.removeAttribute(a.name);
    }));
    doc.body.querySelectorAll('img[src]').forEach(i => { i.src = rutaImatge(i.getAttribute('src')); i.loading = 'lazy'; });
    doc.body.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
    return doc.body.innerHTML;
  }

  // Text pla: línia en blanc = paràgraf nou; els enllaços http(s) es tornen clicables
  function contingutHTML(text) {
    if (esHTML(text)) return netejaHTML(text);
    return (text || '').trim().split(/\n\s*\n/).map(p =>
      '<p>' + esc(p).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>') + '</p>').join('');
  }
  const textPla = text => !esHTML(text) ? (text || '')
    : new DOMParser().parseFromString(text.replace(/<br\s*\/?>|<\/(p|li|h\d|div|blockquote)>/gi, ' $&'), 'text/html').body.textContent;
  const resum = (text, n = 150) => { const t = textPla(text).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };

  // Les notícies arriben de noticies/noticies.js (generat per ACTUALITZAR-NOTICIES.bat),
  // que es carrega amb una etiqueta <script>: així funciona també sense servidor.
  async function carregaNoticies() {
    if (!Array.isArray(window.NOTICIES)) throw new Error('No es troba noticies/noticies.js');
    return window.NOTICIES
      .filter(x => x && x.dades && /^\d{8}-.+\.json$/i.test(x.fitxer))
      .map(({ fitxer: f, dades: n }) => ({
        id: f.replace(/\.json$/i, ''), fitxer: f, ...n,
        titol: camp(n, 'titulo'), text: camp(n, 'contenido'),
        data: llegeixData(n.fecha || n.data, f), nomesAny: n.nomes_any === true,
      }))
      // La més nova primer segons la data de la notícia (i, si és la mateixa, pel nom del fitxer)
      .sort((a, b) => ((b.data || 0) - (a.data || 0)) || (a.fitxer < b.fitxer ? 1 : -1));
  }

  function targeta(n) {
    const img = rutaImatge(n.imagen_miniatura || n.imagen);
    const media = img
      // Recuadre 3:4 (1080×1440, format d'Instagram). Si la foto té una proporció prou diferent (quadrada,
      // horitzontal...), es mostra sencera damunt d'un fons difuminat de la mateixa foto.
      ? `<div class="noticia-miniatura" style="--img:url(&quot;${esc(new URL(img, location.href).href)}&quot;)"><img src="${esc(img)}" alt="" loading="lazy"
          onload="this.parentNode.classList.toggle('ajusta',Math.abs(this.naturalWidth/this.naturalHeight-.75)>.1)"></div>`
      : `<div class="sense-img noticia-reserva" aria-hidden="true">${tr(T.club)}</div>`;
    return `<a class="targeta" href="${ARREL}noticies.html?n=${encodeURIComponent(n.id)}">
      ${media}
      <div class="targeta-cos">
        <span class="etiqueta">${dataNoticia(n)}</span>
        <h3>${esc(n.titol)}</h3>
        <p>${esc(resum(n.text))}</p>
      </div></a>`;
  }

  // Galeria: la resta de fotos de la notícia (camp galeria). Les fotos s'obren al visor (js/visor.js)
  // i es passen amb fletxes, començant per la foto principal.
  function galeria(fotos) {
    const llista = (Array.isArray(fotos) ? fotos : []).map(rutaImatge).filter(Boolean);
    return llista.length ? `<div class="noticia-galeria">${llista.map(f =>
      `<a href="${esc(f)}"><img src="${esc(f)}" alt="" loading="lazy"></a>`).join('')}</div>` : '';
  }

  function article(n) {
    const img = rutaImatge(n.imagen);
    return `<article class="noticia" data-visor-grup>
      <p class="noticia-data">${dataNoticia(n)}</p>
      <h1>${esc(n.titol)}</h1>
      ${img ? `<a class="noticia-img-enllac" href="${esc(img)}"><img class="noticia-img" src="${esc(img)}" alt="${esc(n.titol)}"></a>` : ''}
      <div class="text">${contingutHTML(n.text)}</div>
      ${galeria(n.galeria)}
      <p><a class="boto boto-secundari" href="${ARREL}noticies.html">${tr(T.totes)}</a></p>
    </article>`;
  }

  function error(el, e) {
    el.innerHTML = `<div class="avis-pendent"><div><strong>${tr(T.error)}</strong> <code>noticies/ACTUALITZAR-NOTICIES.bat</code> → <code>noticies/noticies.js</code></div></div>`;
    console.error(e);
  }

  /* Llista de notícies (amb límit opcional, per a la portada) */
  window.mostraNoticies = async function (el, limit) {
    try {
      let llista = await carregaNoticies();
      if (limit) llista = llista.slice(0, limit);
      el.innerHTML = llista.length ? llista.map(targeta).join('') : `<p>${tr(T.cap)}</p>`;
    } catch (e) { error(el, e); }
  };

  /* Números del paginador: 1 … 4 5 [6] 7 8 … 33 (null = punts suspensius) */
  function numerosPagina(actual, total) {
    const v = new Set([1, total]);
    const marge = matchMedia('(max-width:600px)').matches ? 1 : 2;   // al mòbil, menys números perquè hi càpiguen
    for (let i = actual - marge; i <= actual + marge; i++) if (i > 1 && i < total) v.add(i);
    const ordenats = [...v].sort((a, b) => a - b), res = [];
    ordenats.forEach((n, i) => {
      if (i && n - ordenats[i - 1] === 2) res.push(n - 1);       // un sol forat: millor el número que "…"
      else if (i && n - ordenats[i - 1] > 2) res.push(null);
      res.push(n);
    });
    return res;
  }

  /* Llista paginada amb filtre per any. L'estat va a l'adreça (?any=2024&p=2):
     el botó enrere del navegador funciona i es pot compartir l'enllaç. */
  function llistaPaginada(elLlista, totes) {
    const anys = [...new Set(totes.filter(n => n.data).map(n => n.data.getFullYear()))].sort((a, b) => b - a);
    const filtre = document.createElement('div');
    filtre.className = 'filtre-anys';
    filtre.setAttribute('role', 'group');
    filtre.setAttribute('aria-label', tr(T.anys));
    const nav = document.createElement('nav');
    nav.className = 'paginador';
    nav.setAttribute('aria-label', tr(T.pagines));
    elLlista.before(filtre);
    elLlista.after(nav);

    const llegeixEstat = () => {
      const P = new URLSearchParams(location.search);
      const any = anys.includes(+P.get('any')) ? +P.get('any') : null;
      return { any, p: Math.max(1, parseInt(P.get('p'), 10) || 1) };
    };
    const url = ({ any, p }) => {
      const P = new URLSearchParams();
      if (any) P.set('any', any);
      if (p > 1) P.set('p', p);
      const lang = new URLSearchParams(location.search).get('lang');
      if (lang) P.set('lang', lang);
      const q = P.toString();
      return location.pathname + (q ? '?' + q : '');
    };

    function pinta({ any, p }) {
      const llista = any ? totes.filter(n => n.data && n.data.getFullYear() === any) : totes;
      const total = Math.max(1, Math.ceil(llista.length / PER_PAGINA));
      p = Math.min(p, total);
      filtre.innerHTML = [null, ...anys].map(a =>
        `<button type="button" class="xip" data-any="${a || ''}" aria-pressed="${a === any}">${a || tr(T.totesAnys)}</button>`).join('');
      const pagina = llista.slice((p - 1) * PER_PAGINA, p * PER_PAGINA);
      elLlista.innerHTML = pagina.length ? pagina.map(targeta).join('') : `<p>${tr(any ? T.capAny : T.cap)}</p>`;
      const enllac = (n, text, cls, etiq) => `<a class="${cls}" href="${esc(url({ any, p: n }))}" data-p="${n}"${etiq ? ` aria-label="${etiq}"` : ''}>${text}</a>`;
      nav.hidden = total < 2;
      nav.innerHTML = total < 2 ? '' : [
        p > 1 ? enllac(p - 1, '‹ ' + tr(T.anterior), 'pag-fletxa') : `<span class="pag-fletxa" aria-disabled="true">‹ ${tr(T.anterior)}</span>`,
        '<span class="pag-numeros">' + numerosPagina(p, total).map(n => n === null ? '<span class="pag-punts" aria-hidden="true">…</span>'
          : n === p ? `<span class="pag-num" aria-current="page">${n}</span>`
          : enllac(n, n, 'pag-num', `${tr(T.pagina)} ${n}`)).join('') + '</span>',
        p < total ? enllac(p + 1, tr(T.seguent) + ' ›', 'pag-fletxa') : `<span class="pag-fletxa" aria-disabled="true">${tr(T.seguent)} ›</span>`,
      ].join('');
      return { any, p };
    }

    let estat = pinta(llegeixEstat());
    const canvia = nou => {
      estat = pinta(nou);
      history.pushState(null, '', url(estat));
      // Torna a dalt de la llista (sota la capçalera fixa)
      const dalt = filtre.getBoundingClientRect().top + scrollY - 100;
      if (scrollY > dalt) scrollTo({ top: dalt, behavior: 'smooth' });
    };
    filtre.addEventListener('click', e => {
      const b = e.target.closest('.xip');
      if (!b) return;
      canvia({ any: +b.dataset.any || null, p: 1 });
      const actiu = filtre.querySelector('[aria-pressed="true"]');
      if (actiu) actiu.focus({ preventScroll: true });
    });
    nav.addEventListener('click', e => {
      const a = e.target.closest('a[data-p]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // obrir en pestanya nova: normal
      e.preventDefault();
      canvia({ any: estat.any, p: +a.dataset.p });
      const primera = elLlista.querySelector('a');
      if (primera) primera.focus({ preventScroll: true });
    });
    addEventListener('popstate', () => { estat = pinta(llegeixEstat()); });
  }

  /* Pàgina noticies.html: llista o, amb ?n=AAAAMMDD-titol, la notícia sencera */
  window.paginaNoticies = async function (elLlista, elArticle) {
    const id = new URLSearchParams(location.search).get('n');
    if (!id) {
      try { llistaPaginada(elLlista, await carregaNoticies()); } catch (e) { error(elLlista, e); }
      return;
    }
    elLlista.hidden = true;
    try {
      const n = (await carregaNoticies()).find(x => x.id === id);
      if (!n) { elArticle.innerHTML = `<p>${tr(T.noTrobada)}</p><p><a href="${ARREL}noticies.html">${tr(T.veure)}</a></p>`; return; }
      document.title = `${n.titol} | Club Natació Prat`;
      const h = document.getElementById('titolPagina');
      if (h) h.textContent = tr(T.noticia);
      elArticle.innerHTML = article(n);
    } catch (e) { error(elArticle, e); }
  };
})();
