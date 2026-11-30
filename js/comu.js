/* =====================================================================
   PARTS COMUNES: capçalera amb menú i peu de pàgina.
   S'insereixen a totes les pàgines; així el menú només s'edita aquí.
   Per afegir una pàgina al menú, afegeix-la a MENU.
   ===================================================================== */
(function () {
  // Arrel de la web, calculada a partir d'on és aquest fitxer (js/comu.js).
  // Funciona tant a la carpeta arrel com a subcarpetes (calendari/).
  const ARREL = new URL('../', document.currentScript.src).href;
  window.ARREL_WEB = ARREL;
  const C = window.CLUB || {};

  const MENU = [
    ['Inici', 'index.html'],
    ['Història', 'historia.html'],
    ['Notícies', 'noticies.html'],
    ['Calendari', 'calendari/index.html'],
    ['Categories', 'categories.html'],
    ['Botiga', 'botiga.html'],
    ['Més', [
      ["Casal d'estiu", 'casal.html'],
      ['Tarifes', 'tarifes.html'],
      ['Documentació', 'documentacio.html'],
      ['Avís legal', 'avis-legal.html'],
    ]],
  ];

  const ICONES = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  };
  window.ICONES_XARXES = ICONES;

  const esc = s => (s || '').toString().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const url = p => ARREL + p;

  // Pàgina actual normalitzada (carpeta/ = carpeta/index.html)
  const actual = location.href.split(/[?#]/)[0].replace(/\/$/, '/index.html');
  const esActual = p => url(p) === actual;

  function xarxes() {
    return ['instagram', 'facebook', 'youtube'].filter(k => C[k]).map(k =>
      `<a class="xarxa" href="${esc(C[k])}" target="_blank" rel="noopener" aria-label="${k[0].toUpperCase() + k.slice(1)} del club">${ICONES[k]}</a>`).join('');
  }
  window.htmlXarxes = xarxes;

  function enllac([text, p]) {
    return `<li><a href="${url(p)}"${esActual(p) ? ' aria-current="page"' : ''}>${esc(text)}</a></li>`;
  }

  const items = MENU.map(item => {
    if (!Array.isArray(item[1])) return enllac(item);
    const actiu = item[1].some(([, p]) => esActual(p));
    return `<li class="mes">
      <button type="button" class="mes-boto" aria-expanded="false" aria-controls="submenu"${actiu ? ' data-actiu' : ''}>${esc(item[0])}
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
      </button>
      <ul class="submenu" id="submenu" hidden>${item[1].map(enllac).join('')}</ul>
    </li>`;
  }).join('');

  const capcalera = `
  <a class="salta" href="#contingut">Salta al contingut</a>
  <header class="cap">
    <div class="contenidor cap-in">
      <a class="cap-logo" href="${url('index.html')}"><img src="${url('imatges/logo/logo-240.png')}" alt="Club Natació Prat, inici" width="240" height="180"></a>
      <button type="button" class="hamburguesa" aria-expanded="false" aria-controls="menu-principal" aria-label="Obre el menú">
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
      <nav class="menu" id="menu-principal" aria-label="Menú principal"><ul>${items}</ul></nav>
      <div class="cap-xarxes">${xarxes()}</div>
    </div>
  </header>`;
  document.body.insertAdjacentHTML('afterbegin', capcalera);

  // Menú mòbil
  const ham = document.querySelector('.hamburguesa');
  const menu = document.getElementById('menu-principal');
  ham.addEventListener('click', () => {
    const obert = ham.getAttribute('aria-expanded') !== 'true';
    ham.setAttribute('aria-expanded', obert);
    ham.setAttribute('aria-label', obert ? 'Tanca el menú' : 'Obre el menú');
    menu.classList.toggle('obert', obert);
    document.body.classList.toggle('menu-obert', obert);
  });

  // Desplegable "Més"
  const mesBoto = document.querySelector('.mes-boto');
  const submenu = document.getElementById('submenu');
  const tancaSub = () => { mesBoto.setAttribute('aria-expanded', 'false'); submenu.hidden = true; };
  mesBoto.addEventListener('click', e => {
    e.stopPropagation();
    const obert = mesBoto.getAttribute('aria-expanded') !== 'true';
    mesBoto.setAttribute('aria-expanded', obert); submenu.hidden = !obert;
  });
  document.addEventListener('click', e => { if (!e.target.closest('.mes')) tancaSub(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { tancaSub(); mesBoto.focus({ preventScroll: true }); } });

  // Peu de pàgina (quan el document ja s'ha carregat)
  function peu() {
    const contacte = [
      C.adreca && `<li>${esc(C.adreca)}</li>`,
      C.email && `<li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>`,
      C.telefon && `<li><a href="tel:${esc(C.telefon.replace(/\s/g, ''))}">${esc(C.telefon)}</a></li>`,
    ].filter(Boolean).join('');
    const totes = MENU.flatMap(i => Array.isArray(i[1]) ? i[1] : [i]);
    const meitat = Math.ceil(totes.length / 2);
    const llista = arr => arr.map(([t, p]) => `<li><a href="${url(p)}">${esc(t)}</a></li>`).join('');
    document.body.insertAdjacentHTML('beforeend', `
    <footer class="peu">
      <div class="contenidor peu-in">
        <div>
          <img class="peu-logo" src="${url('imatges/logo/logo-240.png')}" alt="Club Natació Prat" width="240" height="180" loading="lazy">
          <ul>${contacte}</ul>
          <div class="cap-xarxes">${xarxes()}</div>
        </div>
        <nav aria-label="Seccions"><h2>Seccions</h2><ul>${llista(totes.slice(0, meitat))}</ul></nav>
        <nav aria-label="Més informació"><h2>Més informació</h2><ul>${llista(totes.slice(meitat))}</ul></nav>
      </div>
      <div class="contenidor"><div class="corxera" aria-hidden="true"></div></div>
      <div class="contenidor peu-final">
        <span>© ${new Date().getFullYear()} ${esc(C.nom || 'Club Natació Prat')}</span>
        <a href="${url('avis-legal.html')}">Avís legal i privacitat</a>
      </div>
    </footer>`);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', peu); else peu();
})();
