/* =====================================================================
   NOTÍCIES
   Mostra les notícies de noticies/noticies.js, que es genera a partir
   dels fitxers noticies/AAAAMMDD-titol.json. No cal tocar aquest fitxer per publicar:
   instruccions a noticies/COM-PUBLICAR.md.
   ===================================================================== */
(function () {
  const ARREL = window.ARREL_WEB || new URL('../', document.currentScript.src).href;
  const CARPETA = ARREL + 'noticies/';
  const MESOS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
  const esc = s => (s || '').toString().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Les imatges poden ser un enllaç complet (https://...) o una ruta dins la web (imatges/noticies/foto.jpg)
  const rutaImatge = s => !s ? '' : /^(https?:)?\/\//.test(s) ? s : ARREL + s.replace(/^\.?\//, '');

  // "DD/MM/AA" o "DD/MM/AAAA" -> Date. Si falla, es fa servir la data del nom del fitxer.
  function llegeixData(text, fitxer) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec((text || '').trim());
    if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]);
    const f = /^(\d{4})(\d{2})(\d{2})/.exec(fitxer);
    return f ? new Date(+f[1], f[2] - 1, +f[3]) : null;
  }
  const dataText = d => d ? `${d.getDate()} ${MESOS[d.getMonth()]} ${d.getFullYear()}` : '';

  // Contingut: línia en blanc = paràgraf nou; els enllaços http(s) es tornen clicables
  function contingutHTML(text) {
    return (text || '').trim().split(/\n\s*\n/).map(p =>
      '<p>' + esc(p).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>') + '</p>').join('');
  }
  const resum = (text, n = 150) => { const t = (text || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };

  // Les notícies arriben de noticies/noticies.js (generat per ACTUALITZAR-NOTICIES.bat),
  // que es carrega amb una etiqueta <script>: així funciona també sense servidor.
  async function carregaNoticies() {
    if (!Array.isArray(window.NOTICIES)) throw new Error('No es troba noticies/noticies.js');
    return window.NOTICIES
      .filter(x => x && x.dades && /^\d{8}-.+\.json$/i.test(x.fitxer))
      .map(({ fitxer: f, dades: n }) => ({ id: f.replace(/\.json$/i, ''), fitxer: f, ...n, data: llegeixData(n.fecha || n.data, f) }))
      .sort((a, b) => a.fitxer < b.fitxer ? 1 : -1);
  }

  function targeta(n) {
    const img = rutaImatge(n.imagen_miniatura || n.imagen);
    const media = img
      ? `<img class="targeta-img" src="${esc(img)}" alt="" loading="lazy">`
      : `<div class="sense-img" aria-hidden="true">Notícies del club</div>`;
    return `<a class="targeta" href="${ARREL}noticies.html?n=${encodeURIComponent(n.id)}">
      ${media}
      <div class="targeta-cos">
        <span class="etiqueta">${dataText(n.data)}</span>
        <h3>${esc(n.titulo)}</h3>
        <p>${esc(resum(n.contenido))}</p>
      </div></a>`;
  }

  function article(n) {
    const img = rutaImatge(n.imagen);
    return `<article class="noticia">
      <p class="noticia-data">${dataText(n.data)}</p>
      <h1>${esc(n.titulo)}</h1>
      ${img ? `<img class="noticia-img" src="${esc(img)}" alt="">` : ''}
      <div class="text">${contingutHTML(n.contenido)}</div>
      <p><a class="boto boto-secundari" href="${ARREL}noticies.html">← Totes les notícies</a></p>
    </article>`;
  }

  function error(el, e) {
    el.innerHTML = `<div class="avis-pendent"><div><strong>No s'han pogut carregar les notícies.</strong> Fes doble clic a <code>noticies/ACTUALITZAR-NOTICIES.bat</code> per generar <code>noticies/noticies.js</code>.</div></div>`;
    console.error(e);
  }

  /* Llista de notícies (amb límit opcional, per a la portada) */
  window.mostraNoticies = async function (el, limit) {
    try {
      let llista = await carregaNoticies();
      if (limit) llista = llista.slice(0, limit);
      el.innerHTML = llista.length ? llista.map(targeta).join('') : '<p>Encara no hi ha notícies publicades.</p>';
    } catch (e) { error(el, e); }
  };

  /* Pàgina noticies.html: llista o, amb ?n=AAAAMMDD-titol, la notícia sencera */
  window.paginaNoticies = async function (elLlista, elArticle) {
    const id = new URLSearchParams(location.search).get('n');
    if (!id) return window.mostraNoticies(elLlista);
    elLlista.hidden = true;
    try {
      const n = (await carregaNoticies()).find(x => x.id === id);
      if (!n) { elArticle.innerHTML = `<p>No s'ha trobat aquesta notícia.</p><p><a href="${ARREL}noticies.html">Veure totes les notícies</a></p>`; return; }
      document.title = `${n.titulo} | Club Natació Prat`;
      const h = document.querySelector('.cap-pagina h1');
      if (h) h.textContent = 'Notícia';
      elArticle.innerHTML = article(n);
    } catch (e) { error(elArticle, e); }
  };
})();
