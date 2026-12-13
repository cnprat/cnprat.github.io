/* =====================================================================
   PARTS COMUNES: capçalera amb menú, selector d'idioma i peu de pàgina.
   S'insereixen a totes les pàgines; així el menú només s'edita aquí.
   Per afegir una pàgina al menú, afegeix-la a MENU (amb el text en
   català, castellà i anglès).
   Les pàgines que es poden amagar (Pages CMS → "Pàgines de la web") també
   són en aquesta llista: js/pagines.js n'amaga les que no estan actives.
   Cal carregar abans js/idioma.js, js/pagines.js i js/config.js.
   ===================================================================== */
(function () {
  // Arrel de la web, calculada a partir d'on és aquest fitxer (js/comu.js).
  // Funciona tant a la carpeta arrel com a subcarpetes (calendari/).
  const ARREL = new URL('../', document.currentScript.src).href;
  window.ARREL_WEB = ARREL;
  const C = window.CLUB || {};
  const L = window.IDIOMA || 'ca';
  const tr = window.tr || (o => typeof o === 'object' ? o.ca : o);

  const MENU = [
    [{ ca: 'Inici', es: 'Inicio', en: 'Home' }, 'index.html'],
    [{ ca: 'El club', es: 'El club', en: 'The club' }, [
      [{ ca: 'Història', es: 'Historia', en: 'History' }, 'historia.html'],
      [{ ca: 'La piscina', es: 'La piscina', en: 'Our pool' }, 'piscina.html'],
    ]],
    [{ ca: 'Notícies', es: 'Noticias', en: 'News' }, 'noticies.html'],
    // futur=1: amaga les competicions passades · filtres=0: sense panell de filtres
    [{ ca: 'Calendari', es: 'Calendario', en: 'Calendar' }, 'calendari/index.html?futur=1&filtres=0'],
    // Marques no surt mai al menú: s'hi entra des de la pàgina de Categories (i llavors Categories surt marcat)
    [{ ca: 'Categories', es: 'Categorías', en: 'Age groups' }, 'categories.html', ['marques/web_publicar/index.html']],
    [{ ca: 'Botiga', es: 'Tienda', en: 'Shop' }, 'botiga.html'],
    [{ ca: 'Més', es: 'Más', en: 'More' }, [
      [{ ca: 'Galeria', es: 'Galería', en: 'Gallery' }, 'galeria.html'],
      [{ ca: 'Rècords del club', es: 'Récords del club', en: 'Club records' }, 'records.html'],
      [{ ca: "Casal d'estiu", es: 'Casal de verano', en: 'Summer camp' }, 'casal.html'],
      [{ ca: 'Tarifes', es: 'Tarifas', en: 'Fees' }, 'tarifes.html'],
      [{ ca: 'Documentació', es: 'Documentación', en: 'Documents' }, 'documentacio.html'],
      [{ ca: 'Creador de publicacions', es: 'Creador de publicaciones', en: 'Post creator' }, 'creador.html'],
      [{ ca: 'Avís legal', es: 'Aviso legal', en: 'Legal notice' }, 'avis-legal.html'],
    ]],
  ];

  const T = {
    salta: { ca: 'Salta al contingut', es: 'Saltar al contenido', en: 'Skip to content' },
    inici: { ca: 'Club Natació Prat, inici', es: 'Club Natació Prat, inicio', en: 'Club Natació Prat, home' },
    obre: { ca: 'Obre el menú', es: 'Abrir el menú', en: 'Open menu' },
    tanca: { ca: 'Tanca el menú', es: 'Cerrar el menú', en: 'Close menu' },
    menu: { ca: 'Menú principal', es: 'Menú principal', en: 'Main menu' },
    idioma: { ca: 'Idioma', es: 'Idioma', en: 'Language' },
    delClub: { ca: 'del club', es: 'del club', en: 'of the club' },
    seccions: { ca: 'Seccions', es: 'Secciones', en: 'Sections' },
    mesInfo: { ca: 'Més informació', es: 'Más información', en: 'More information' },
    legal: { ca: 'Avís legal i privacitat', es: 'Aviso legal y privacidad', en: 'Legal notice and privacy' },
    patrocinadors: { ca: 'Patrocinadors', es: 'Patrocinadores', en: 'Sponsors' },
  };
  const NOMS_IDIOMA = { ca: 'Català', es: 'Castellano', en: 'English' };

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
  const esActual = p => url(p).split(/[?#]/)[0] === actual;

  function xarxes() {
    return ['instagram', 'facebook', 'youtube'].filter(k => C[k]).map(k =>
      `<a class="xarxa" href="${esc(C[k])}" target="_blank" rel="noopener" aria-label="${k[0].toUpperCase() + k.slice(1)} ${tr(T.delClub)}">${ICONES[k]}</a>`).join('');
  }
  window.htmlXarxes = xarxes;

  // Selector d'idioma (els enllaços no porten atribut lang perquè no s'amaguin)
  const idiomes = `<div class="idiomes" role="group" aria-label="${tr(T.idioma)}">${(window.IDIOMES || ['ca', 'es', 'en']).map(k =>
    `<a href="${esc(window.urlIdioma ? window.urlIdioma(k) : '?lang=' + k)}" hreflang="${k}" title="${NOMS_IDIOMA[k]}" aria-label="${NOMS_IDIOMA[k]}"${k === L ? ' aria-current="true"' : ''}>${k.toUpperCase()}</a>`).join('')}</div>`;

  // Marca els elements del menú que js/pagines.js pot amagar
  const marca = p => { const k = window.clauPagina && window.clauPagina(p); return k ? ` data-pagina="${k}"` : ''; };

  // [text, pàgina, subpàgines opcionals que també marquen l'enllaç com a actiu]
  function enllac([text, p, sub]) {
    const actual = esActual(p) ? ' aria-current="page"' : (sub || []).some(esActual) ? ' aria-current="true"' : '';
    return `<li${marca(p)}><a href="${url(p)}"${actual}>${esc(tr(text))}</a></li>`;
  }

  // Un element amb una llista en lloc d'una pàgina és un desplegable ("El club", "Més")
  const items = MENU.map((item, i) => {
    if (!Array.isArray(item[1])) return enllac(item);
    const actiu = item[1].some(([, p]) => esActual(p));
    return `<li class="mes">
      <button type="button" class="mes-boto" aria-expanded="false" aria-controls="submenu-${i}"${actiu ? ' data-actiu' : ''}>${esc(tr(item[0]))}
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
      </button>
      <ul class="submenu" id="submenu-${i}" hidden>${item[1].map(enllac).join('')}</ul>
    </li>`;
  }).join('');

  const capcalera = `
  <a class="salta" href="#contingut">${tr(T.salta)}</a>
  <header class="cap">
    <div class="contenidor cap-in">
      <a class="cap-logo" href="${url('index.html')}"><img src="${url('imatges/logo/logo-240.png')}" alt="${tr(T.inici)}" width="240" height="180"></a>
      <nav class="menu" id="menu-principal" aria-label="${tr(T.menu)}"><ul>${items}</ul></nav>
      <div class="cap-xarxes">${xarxes()}</div>
      ${idiomes}
      <button type="button" class="hamburguesa" aria-expanded="false" aria-controls="menu-principal" aria-label="${tr(T.obre)}">
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      </button>
    </div>
  </header>`;
  document.body.insertAdjacentHTML('afterbegin', capcalera);

  // Menú mòbil
  const ham = document.querySelector('.hamburguesa');
  const menu = document.getElementById('menu-principal');
  ham.addEventListener('click', () => {
    const obert = ham.getAttribute('aria-expanded') !== 'true';
    ham.setAttribute('aria-expanded', obert);
    ham.setAttribute('aria-label', tr(obert ? T.tanca : T.obre));
    menu.classList.toggle('obert', obert);
    document.body.classList.toggle('menu-obert', obert);
  });

  // Desplegables ("El club", "Més"): només n'hi pot haver un d'obert
  const botons = [...document.querySelectorAll('.mes-boto')];
  const tanca = (b) => { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; };
  botons.forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const obert = b.getAttribute('aria-expanded') !== 'true';
    botons.filter(x => x !== b).forEach(tanca);
    b.setAttribute('aria-expanded', obert);
    document.getElementById(b.getAttribute('aria-controls')).hidden = !obert;
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.mes')) botons.forEach(tanca); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const obert = botons.find(b => b.getAttribute('aria-expanded') === 'true');
    if (obert) { tanca(obert); obert.focus({ preventScroll: true }); }
  });

  // Peu de pàgina (quan el document ja s'ha carregat)
  function peu() {
    const adreca = tr(C.adreca);
    const contacte = [
      adreca && `<li>${esc(adreca)}</li>`,
      C.email && `<li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li>`,
      C.telefon && `<li><a href="tel:${esc(C.telefon.replace(/\s/g, ''))}">${esc(C.telefon)}</a></li>`,
    ].filter(Boolean).join('');
    const totes = MENU.flatMap(i => Array.isArray(i[1]) ? i[1] : [i]);
    const meitat = Math.ceil(totes.length / 2);
    const llista = arr => arr.map(([t, p]) => `<li${marca(p)}><a href="${url(p)}">${esc(tr(t))}</a></li>`).join('');
    // Patrocinadors (js/config.js): franja de logos a sobre del peu
    const patro = (C.patrocinadors || []).filter(p => p && p.logo).map(p => {
      const img = `<img src="${url(p.logo)}" alt="${esc(p.nom)}" loading="lazy">`;
      return p.web
        ? `<li><a href="${esc(p.web)}" target="_blank" rel="noopener" title="${esc(p.nom)}">${img}</a></li>`
        : `<li><span title="${esc(p.nom)}">${img}</span></li>`;
    }).join('');
    document.body.insertAdjacentHTML('beforeend', `${patro ? `
    <section class="patrocinadors" aria-labelledby="titolPatrocinadors">
      <div class="contenidor">
        <h2 id="titolPatrocinadors">${tr(T.patrocinadors)}</h2>
        <ul>${patro}</ul>
      </div>
    </section>` : ''}
    <footer class="peu">
      <div class="senefa" aria-hidden="true"></div>
      <div class="contenidor peu-in">
        <div>
          <img class="peu-logo" src="${url('imatges/logo/logo-240.png')}" alt="Club Natació Prat" width="240" height="180" loading="lazy">
          <ul>${contacte}</ul>
          <div class="cap-xarxes">${xarxes()}</div>
        </div>
        <nav aria-label="${tr(T.seccions)}"><h2>${tr(T.seccions)}</h2><ul>${llista(totes.slice(0, meitat))}</ul></nav>
        <nav aria-label="${tr(T.mesInfo)}"><h2>${tr(T.mesInfo)}</h2><ul>${llista(totes.slice(meitat))}</ul></nav>
      </div>
      <div class="contenidor"><div class="corxera" aria-hidden="true"></div></div>
      <div class="contenidor peu-final">
        <span>© ${new Date().getFullYear()} ${esc(C.nom || 'Club Natació Prat')}</span>
        <a href="${url('avis-legal.html')}">${tr(T.legal)}</a>
      </div>
    </footer>`);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', peu); else peu();

  // Visor de fotos ampliades (fletxes per passar-les, es tanca clicant): js/visor.js
  const visor = document.createElement('script');
  visor.src = ARREL + 'js/visor.js';
  document.head.appendChild(visor);

  // Tema de Nadal (css/nadal.css + js/nadal.js). S'engega i s'apaga des de Pages CMS
  // ("Tema de Nadal"), que desa dades/nadal.json. Per provar-lo: ?nadal=1 (o ?nadal=0 per amagar-lo).
  const carregaNadal = () => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = ARREL + 'css/nadal.css';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = ARREL + 'js/nadal.js';
    document.head.appendChild(js);
  };
  const provaNadal = new URLSearchParams(location.search).get('nadal');
  if (provaNadal === '1') carregaNadal();
  else if (provaNadal !== '0' && location.protocol !== 'file:') {
    fetch(ARREL + 'dades/nadal.json', { cache: 'no-cache' })   // no-cache: el canvi del panell es veu de seguida
      .then(r => r.ok ? r.json() : null)
      .then(n => {
        if (!n || n.mode === 'desactivat') return;
        if (n.mode === 'activat') return carregaNadal();
        const avui = new Date();
        const md = String(avui.getMonth() + 1).padStart(2, '0') + '-' + String(avui.getDate()).padStart(2, '0');
        const des = n.des || '12-01', fins = n.fins || '01-07';
        // el període pot passar de desembre a gener
        if (des <= fins ? md >= des && md <= fins : md >= des || md <= fins) carregaNadal();
      })
      .catch(() => {});
  }

  // Estadística de visites (GoatCounter, sense galetes ni dades personals).
  // Tauler: https://cnprat.goatcounter.com · No compta les visites en local (file:// o localhost).
  const gc = document.createElement('script');
  gc.async = true;
  gc.dataset.goatcounter = 'https://cnprat.goatcounter.com/count';
  gc.src = ARREL + 'js/goatcounter.js';
  document.head.appendChild(gc);
})();
