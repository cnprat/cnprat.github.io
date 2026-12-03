/* =====================================================================
   GALERIA
   Mosaic de fotos i vídeos agrupats per mes, amb filtre per any i per
   tipus i paginació. Les dades són a galeria/galeria.js, que genera
   .github/scripts/galeria.py a partir de imatges/galeria/ (instruccions
   a galeria/COM-PUBLICAR.md). No cal tocar aquest fitxer per afegir fotos.
   L'estat va a l'adreça (?any=2026&tipus=video&p=2): el botó enrere
   funciona i es pot compartir l'enllaç.
   MODE NETEJA (galeria.html?edita): per amagar fotos de la galeria (o
   tornar-les a mostrar). Cal un token de GitHub d'un compte amb permís
   d'escriptura al repositori (es guarda només en aquest navegador). Tocar
   una foto la marca, i "Amaga-les" desa la llista a galeria/amagades.json
   directament a GitHub; la GitHub Action regenera la galeria.
   ===================================================================== */
(function () {
  const ARREL = window.ARREL_WEB || new URL('../', document.currentScript.src).href;
  const L = window.IDIOMA || 'ca';
  const tr = window.tr || (o => typeof o === 'object' ? o.ca : o);
  const camp = window.camp || ((o, k) => o[k]);
  const esc = s => (s || '').toString().replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PER_PAGINA = 60;

  const MESOS = {
    ca: ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  }[L];
  const T = {
    anys: { ca: 'Filtra per any', es: 'Filtrar por año', en: 'Filter by year' },
    tipus: { ca: 'Filtra per tipus', es: 'Filtrar por tipo', en: 'Filter by type' },
    tot: { ca: 'Tot', es: 'Todo', en: 'All' },
    totsAnys: { ca: 'Tots els anys', es: 'Todos los años', en: 'All years' },
    fotos: { ca: 'Fotos', es: 'Fotos', en: 'Photos' },
    videos: { ca: 'Vídeos', es: 'Vídeos', en: 'Videos' },
    foto: { ca: ['foto', 'fotos'], es: ['foto', 'fotos'], en: ['photo', 'photos'] },
    video: { ca: ['vídeo', 'vídeos'], es: ['vídeo', 'vídeos'], en: ['video', 'videos'] },
    cap: { ca: 'Encara no hi ha fotos a la galeria.', es: 'Todavía no hay fotos en la galería.', en: 'No photos in the gallery yet.' },
    capFiltre: { ca: 'No hi ha res amb aquest filtre.', es: 'No hay nada con este filtro.', en: 'Nothing matches this filter.' },
    error: { ca: "No s'ha pogut carregar la galeria.", es: 'No se ha podido cargar la galería.', en: 'The gallery could not be loaded.' },
    pagines: { ca: 'Pàgines de la galeria', es: 'Páginas de la galería', en: 'Gallery pages' },
    anterior: { ca: 'Anterior', es: 'Anterior', en: 'Previous' },
    seguent: { ca: 'Següent', es: 'Siguiente', en: 'Next' },
    pagina: { ca: 'Pàgina', es: 'Página', en: 'Page' },
    obre: { ca: 'Amplia la foto', es: 'Ampliar la foto', en: 'Enlarge photo' },
    mira: { ca: 'Mira el vídeo', es: 'Ver el vídeo', en: 'Watch the video' },
    continua: { ca: 'continua', es: 'continúa', en: 'continued' },
    llegeix: { ca: 'Llegeix la notícia', es: 'Leer la noticia', en: 'Read the story' },
    historia: { ca: 'Història del club', es: 'Historia del club', en: 'Club history' },
    netejaTitol: { ca: 'Mode neteja', es: 'Modo limpieza', en: 'Clean-up mode' },
    ajudaGaleria: { ca: 'Toca les fotos que no vols que surtin a la galeria i clica «Amaga-les». Continuaran a la seva notícia.',
      es: 'Toca las fotos que no quieres que salgan en la galería y pulsa «Ocultarlas». Seguirán en su noticia.',
      en: 'Tap the photos you do not want in the gallery and click “Hide them”. They stay in their news story.' },
    ajudaAmagades: { ca: 'Aquestes fotos no surten a la galeria. Toca les que vols tornar a mostrar i clica «Torna-les a mostrar».',
      es: 'Estas fotos no salen en la galería. Toca las que quieres volver a mostrar y pulsa «Volver a mostrarlas».',
      en: 'These photos are hidden from the gallery. Tap the ones to show again and click “Show them again”.' },
    vistaGaleria: { ca: 'A la galeria', es: 'En la galería', en: 'In the gallery' },
    vistaAmagades: { ca: 'Amagades', es: 'Ocultas', en: 'Hidden' },
    marcades: { ca: ['foto marcada', 'fotos marcades'], es: ['foto marcada', 'fotos marcadas'], en: ['photo marked', 'photos marked'] },
    amaga: { ca: 'Amaga-les', es: 'Ocultarlas', en: 'Hide them' },
    mostraDeNou: { ca: 'Torna-les a mostrar', es: 'Volver a mostrarlas', en: 'Show them again' },
    desmarca: { ca: 'Desmarca-les', es: 'Desmarcarlas', en: 'Unmark' },
    desant: { ca: 'Desant…', es: 'Guardando…', en: 'Saving…' },
    desat: { ca: 'Desat. La galeria pública s\'actualitzarà en 2-3 minuts.', es: 'Guardado. La galería pública se actualizará en 2-3 minutos.', en: 'Saved. The public gallery will update in 2-3 minutes.' },
    errorDesa: { ca: "No s'ha pogut desar", es: 'No se ha podido guardar', en: 'Could not save' },
    connectat: { ca: 'Connectat com a', es: 'Conectado como', en: 'Signed in as' },
    desconnecta: { ca: 'Desconnecta', es: 'Desconectar', en: 'Sign out' },
    surt: { ca: 'Surt del mode neteja', es: 'Salir del modo limpieza', en: 'Leave clean-up mode' },
    marca: { ca: 'Marca', es: 'Marcar', en: 'Mark' },
    connectant: { ca: 'Connectant amb GitHub…', es: 'Conectando con GitHub…', en: 'Connecting to GitHub…' },
    tokenAjuda: { ca: 'Per amagar fotos de la galeria cal un compte de GitHub amb permís per modificar la web. Enganxa-hi el teu token (només es guarda en aquest navegador).',
      es: 'Para ocultar fotos de la galería hace falta una cuenta de GitHub con permiso para modificar la web. Pega tu token (solo se guarda en este navegador).',
      en: 'Hiding gallery photos needs a GitHub account allowed to edit the website. Paste your token (it is only stored in this browser).' },
    tokenCamp: { ca: 'Token de GitHub', es: 'Token de GitHub', en: 'GitHub token' },
    tokenCrea: { ca: 'Com es crea el token (només el primer cop)', es: 'Cómo se crea el token (solo la primera vez)', en: 'How to create the token (first time only)' },
    tokenPassos: {
      ca: ['Entra a GitHub amb el teu compte i obre <a href="{url}" target="_blank" rel="noopener">aquesta pàgina</a> (Fine-grained token).',
        '<b>Token name</b>: per exemple «Galeria CN Prat». <b>Expiration</b>: el que vulguis (màxim 1 any).',
        '<b>Resource owner</b>: <b>cnprat</b>. <b>Repository access</b>: <i>Only select repositories</i> → <b>cnprat.github.io</b>.',
        '<b>Permissions</b> → <i>Add permissions</i> → <b>Contents</b> → <b>Read and write</b>.',
        '<b>Generate token</b>, copia el codi (comença per <code>github_pat_</code>) i enganxa\'l aquí.'],
      es: ['Entra en GitHub con tu cuenta y abre <a href="{url}" target="_blank" rel="noopener">esta página</a> (Fine-grained token).',
        '<b>Token name</b>: por ejemplo «Galeria CN Prat». <b>Expiration</b>: lo que quieras (máximo 1 año).',
        '<b>Resource owner</b>: <b>cnprat</b>. <b>Repository access</b>: <i>Only select repositories</i> → <b>cnprat.github.io</b>.',
        '<b>Permissions</b> → <i>Add permissions</i> → <b>Contents</b> → <b>Read and write</b>.',
        '<b>Generate token</b>, copia el código (empieza por <code>github_pat_</code>) y pégalo aquí.'],
      en: ['Sign in to GitHub and open <a href="{url}" target="_blank" rel="noopener">this page</a> (Fine-grained token).',
        '<b>Token name</b>: e.g. “CN Prat gallery”. <b>Expiration</b>: as you like (1 year max).',
        '<b>Resource owner</b>: <b>cnprat</b>. <b>Repository access</b>: <i>Only select repositories</i> → <b>cnprat.github.io</b>.',
        '<b>Permissions</b> → <i>Add permissions</i> → <b>Contents</b> → <b>Read and write</b>.',
        '<b>Generate token</b>, copy the code (it starts with <code>github_pat_</code>) and paste it here.'],
    },
    entra: { ca: 'Entra', es: 'Entrar', en: 'Enter' },
    tokenMal: { ca: 'Aquest token no és vàlid o ha caducat.', es: 'Este token no es válido o ha caducado.', en: 'This token is invalid or has expired.' },
    sensePermis: { ca: 'Aquest compte no té permís per modificar la web.', es: 'Esta cuenta no tiene permiso para modificar la web.', en: 'This account is not allowed to edit the website.' },
  };
  const NETEJA = new URLSearchParams(location.search).has('edita');
  const CLAU_NETEJA = 'galeria-amagar';
  const marcades = new Set(NETEJA ? JSON.parse(localStorage.getItem(CLAU_NETEJA) || '[]') : []);
  const desaMarcades = () => localStorage.setItem(CLAU_NETEJA, JSON.stringify([...marcades]));

  /* ---------- GitHub (mode neteja) ---------- */
  const REPO = 'cnprat/cnprat.github.io', BRANCA = 'main', FITXER_AMAGADES = 'galeria/amagades.json';
  const CLAU_TOKEN = 'galeria-token';
  const URL_TOKEN = 'https://github.com/settings/personal-access-tokens/new';
  let token = NETEJA ? localStorage.getItem(CLAU_TOKEN) : null;
  async function gh(cami, opc = {}) {
    const r = await fetch('https://api.github.com/' + cami, { ...opc, cache: 'no-store', headers: {
      Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' } });
    if (!r.ok) {
      const err = new Error((await r.json().catch(() => ({}))).message || 'HTTP ' + r.status);
      err.status = r.status;
      throw err;
    }
    return r.json();
  }
  const deBase64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const aBase64 = t => btoa(Array.from(new TextEncoder().encode(t), b => String.fromCharCode(b)).join(''));
  // Com .github/scripts/galeria.py: una ruta imatges/... per línia (accepta adreces senceres)
  const rutesDe = text => new Set(String(text || '').split('\n').map(l => (l.match(/imatges\/[^\s?#"]+/) || [])[0]).filter(Boolean));

  async function llegeixAmagades() {
    try {
      const d = await gh(`repos/${REPO}/contents/${FITXER_AMAGADES}?ref=${BRANCA}`);
      const fotos = (JSON.parse(deBase64(d.content)) || {}).fotos;
      return { sha: d.sha, rutes: rutesDe(Array.isArray(fotos) ? fotos.join('\n') : fotos) };
    } catch (e) {
      if (e.status === 404) return { sha: null, rutes: new Set() };
      throw e;
    }
  }
  // Llegeix el fitxer actual, hi aplica el canvi i el desa (si algú l'ha canviat alhora, ho torna a provar)
  async function desaAmagades(canvi, missatge) {
    for (let intent = 0; ; intent++) {
      const a = await llegeixAmagades();
      canvi(a.rutes);
      const contingut = JSON.stringify({ fotos: [...a.rutes].sort().join('\n') }, null, 1) + '\n';
      try {
        await gh(`repos/${REPO}/contents/${FITXER_AMAGADES}`, { method: 'PUT', body: JSON.stringify({
          message: missatge, content: aBase64(contingut), branch: BRANCA, ...(a.sha ? { sha: a.sha } : {}) }) });
        return a.rutes;
      } catch (e) {
        if (!(e.status === 409 || e.status === 422) || intent > 1) throw e;
      }
    }
  }
  async function connecta() {
    const usuari = await gh('user');
    const repo = await gh(`repos/${REPO}`);
    if (!repo.permissions || !repo.permissions.push) { const e = new Error(tr(T.sensePermis)); e.sensePermis = true; throw e; }
    return { login: usuari.login, ...(await llegeixAmagades()) };
  }
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';

  const compta = (n, clau) => `${n} ${tr(T[clau])[n === 1 ? 0 : 1]}`;
  const dosDigits = n => String(n).padStart(2, '0');
  const durada = s => `${Math.floor(s / 60)}:${dosDigits(Math.round(s % 60))}`;
  // "novembre de 2026" · "noviembre de 2026" · "November 2026"
  function mesLlarg(d) {
    const m = MESOS[d.getMonth()];
    if (L === 'en') return `${m} ${d.getFullYear()}`;
    return `${m} de ${d.getFullYear()}`;
  }
  // Data d'un element: el mes o, si només se'n sap l'any (notícies antigues, fotos d'Història), l'any
  const dataDe = e => e.nomesAny ? String(e.data.getFullYear()) : mesLlarg(e.data);
  const resumDe = llista => {
    const nf = llista.filter(e => !e.video).length, nv = llista.length - nf;
    return [nf && compta(nf, 'foto'), nv && compta(nv, 'video')].filter(Boolean).join(' · ');
  };

  /* ---------- dades ---------- */
  // Peu del visor: la data i d'on ve la foto (notícia, amb enllaç, o Història)
  function peuDe(e, titols) {
    if (e.seccio === 'noticia' && titols[e.n]) {
      const t = titols[e.n];
      return { text: `${dataDe(e)} · ${(L !== 'ca' && t['t_' + L]) || t.t}`,
        enllac: { href: `${ARREL}noticies.html?n=${encodeURIComponent(e.n)}`, text: tr(T.llegeix) } };
    }
    if (e.seccio === 'historia') {
      return { text: [dataDe(e), camp(e, 'text')].filter(Boolean).join(' · '),
        enllac: { href: `${ARREL}historia.html`, text: tr(T.historia) } };
    }
    return { text: dataDe(e) };
  }

  // Elements de la galeria (al mode neteja, també els amagats)
  function carrega() {
    const G = window.GALERIA;
    if (!G || !Array.isArray(G.elements)) throw new Error('No es troba galeria/galeria.js');
    const titols = G.noticies || {};
    const font = NETEJA ? G.elements.concat(G.amagades || []) : G.elements;
    const elements = font.map(e => {
      const data = new Date(e.data);   // "2026-11-20T18:17:28": hora local
      const nomesAny = e.precisio === 'any';
      return {
        ...e, data, nomesAny, video: e.tipus === 'video',
        // Grup: el mes o, si només se'n sap l'any, l'any (va després dels mesos d'aquell any)
        grup: nomesAny ? String(data.getFullYear()) : `${data.getFullYear()}-${dosDigits(data.getMonth() + 1)}`,
        ordre: nomesAny ? new Date(data.getFullYear(), 0, 1).getTime() - 1 : data.getTime(),
        ruta: e.src || 'imatges/galeria/' + e.fitxer,
        src: ARREL + (e.src || 'imatges/galeria/' + e.fitxer),
        mini: ARREL + 'imatges/galeria-mini/' + e.mini,
        ar: e.w && e.h ? e.w / e.h : 4 / 3,
      };
    }).filter(e => !isNaN(e.data)).sort((a, b) => (b.ordre - a.ordre) || (b.data - a.data));
    elements.forEach(e => { e.peu = peuDe(e, titols); });
    return elements;
  }

  /* ---------- números del paginador (com a Notícies): 1 … 4 5 [6] 7 8 … 33 ---------- */
  function numerosPagina(actual, total) {
    const v = new Set([1, total]);
    const marge = matchMedia('(max-width:600px)').matches ? 1 : 2;
    for (let i = actual - marge; i <= actual + marge; i++) if (i > 1 && i < total) v.add(i);
    const ordenats = [...v].sort((a, b) => a - b), res = [];
    ordenats.forEach((n, i) => {
      if (i && n - ordenats[i - 1] === 2) res.push(n - 1);
      else if (i && n - ordenats[i - 1] > 2) res.push(null);
      res.push(n);
    });
    return res;
  }

  /* ---------- HTML ---------- */
  function tessela(e, i) {
    const marcada = NETEJA && marcades.has(e.ruta);
    return `<a class="tessela${e.video ? ' es-video' : ''}${marcada ? ' marcada' : ''}" href="${esc(e.src)}" data-i="${i}"
        style="--ar:${e.ar.toFixed(3)};flex-grow:${Math.round(e.ar * 100)};--d:${Math.min(i, 14) * 40}ms"
        ${NETEJA ? `role="button" aria-pressed="${marcada}" title="${esc(e.ruta)}"` : ''}
        aria-label="${tr(NETEJA ? T.marca : e.video ? T.mira : T.obre)}: ${esc(e.peu.text)}">
        <img src="${esc(e.mini)}" alt="" loading="lazy" decoding="async" width="${e.w || ''}" height="${e.h || ''}">
        ${e.video ? `<span class="tessela-play">${PLAY}</span><span class="tessela-durada">${durada(e.durada || 0)}</span>` : ''}
      </a>`;
  }

  // Un mes (o un any, per a les fotos sense mes): capçalera gran que queda fixa en baixar, i el mosaic
  function blocMes(items, totalMes, continua) {
    const e = items[0], d = e.data;
    return `<section class="gal-mes" aria-label="${esc(dataDe(e))}">
      <header class="gal-mes-cap">
        <h2>${e.nomesAny ? '' : `<span class="gal-mes-nom">${MESOS[d.getMonth()]}</span> `}<span class="gal-mes-any">${d.getFullYear()}</span></h2>
        <span class="gal-mes-compta">${resumDe(totalMes)}${continua ? ` · ${tr(T.continua)}` : ''}</span>
      </header>
      <div class="mosaic">${items.map(e => tessela(e, e._i)).join('')}</div>
    </section>`;
  }

  /* ---------- pàgina ---------- */
  // sessio (només al mode neteja): { login, rutes: Set de les amagades, sha }
  function munta(arrel, sessio) {
    const totsEls = carrega();
    if (!totsEls.length) { arrel.innerHTML = `<p>${tr(T.cap)}</p>`; return; }
    // Al mode neteja es veu o el que surt a la galeria o el que està amagat (segons amagades.json actual)
    let vista = 'galeria';
    const amagada = e => sessio.rutes.has(e.ruta);
    const visibles = () => NETEJA ? totsEls.filter(e => amagada(e) === (vista === 'amagades')) : totsEls;
    let tots = visibles();
    if (NETEJA) {   // les marcades que ja no hi són (ja amagades) es treuen de la selecció
      const rutes = new Set(tots.map(e => e.ruta));
      [...marcades].forEach(r => { if (!rutes.has(r)) marcades.delete(r); });
      desaMarcades();
    }
    const anys = [...new Set(totsEls.map(e => e.data.getFullYear()))].sort((a, b) => b - a);
    const hiHaVideos = totsEls.some(e => e.video);

    arrel.innerHTML = `
      ${NETEJA ? `<div class="galeria-neteja">
        <div class="galeria-neteja-cap">
          <strong>${tr(T.netejaTitol)}</strong>
          <div class="filtre-vista" role="group"></div>
          <span class="galeria-neteja-usuari">${tr(T.connectat)} <b>@${esc(sessio.login)}</b> ·
            <button type="button" class="enllac-boto" data-accio="desconnecta">${tr(T.desconnecta)}</button> ·
            <a href="${esc(location.pathname)}">${tr(T.surt)}</a></span>
        </div>
        <p class="galeria-neteja-ajuda"></p>
        <div class="galeria-neteja-accions">
          <span class="galeria-neteja-compta"></span>
          <button type="button" class="boto boto-primari" data-accio="desa"></button>
          <button type="button" class="boto boto-secundari" data-accio="desmarca">${tr(T.desmarca)}</button>
          <span class="galeria-neteja-estat" aria-live="polite"></span>
        </div>
      </div>` : ''}
      <div class="galeria-barra">
        <div class="filtre-anys" role="group" aria-label="${tr(T.anys)}"></div>
        ${hiHaVideos ? `<div class="filtre-tipus" role="group" aria-label="${tr(T.tipus)}"></div>` : ''}
      </div>
      <p class="galeria-resum" aria-live="polite"></p>
      <div class="galeria-mesos"></div>
      <nav class="paginador" aria-label="${tr(T.pagines)}"></nav>`;
    const fAnys = arrel.querySelector('.filtre-anys');
    const fTipus = arrel.querySelector('.filtre-tipus');
    const resum = arrel.querySelector('.galeria-resum');
    const llista = arrel.querySelector('.galeria-mesos');
    const nav = arrel.querySelector('.paginador');
    let pagina = [];

    const llegeixEstat = () => {
      const P = new URLSearchParams(location.search);
      return {
        any: anys.includes(+P.get('any')) ? +P.get('any') : null,
        tipus: ['foto', 'video'].includes(P.get('tipus')) ? P.get('tipus') : null,
        p: Math.max(1, parseInt(P.get('p'), 10) || 1),
      };
    };
    const url = ({ any, tipus, p }) => {
      const P = new URLSearchParams();
      if (any) P.set('any', any);
      if (tipus) P.set('tipus', tipus);
      if (p > 1) P.set('p', p);
      const lang = new URLSearchParams(location.search).get('lang');
      if (lang) P.set('lang', lang);
      if (NETEJA) P.set('edita', '');
      const q = P.toString();
      return location.pathname + (q ? '?' + q : '');
    };

    function pinta(estat) {
      let { any, tipus, p } = estat;
      tots = visibles();
      const delAny = any ? tots.filter(e => e.data.getFullYear() === any) : tots;
      const filtrats = tipus ? delAny.filter(e => (tipus === 'video') === e.video) : delAny;
      const total = Math.max(1, Math.ceil(filtrats.length / PER_PAGINA));
      p = Math.min(p, total);

      const xip = (attr, val, text, actiu) =>
        `<button type="button" class="xip" data-${attr}="${val || ''}" aria-pressed="${actiu}">${text}</button>`;
      fAnys.innerHTML = [xip('any', null, tr(T.totsAnys), !any),
        ...anys.map(a => xip('any', a, a, a === any))].join('');
      if (fTipus) fTipus.innerHTML = [xip('tipus', null, tr(T.tot), !tipus),
        xip('tipus', 'foto', tr(T.fotos), tipus === 'foto'), xip('tipus', 'video', tr(T.videos), tipus === 'video')].join('');
      resum.textContent = resumDe(filtrats);

      pagina = filtrats.slice((p - 1) * PER_PAGINA, p * PER_PAGINA);
      pagina.forEach((e, i) => { e._i = i; });
      // Agrupa per mes. Si el primer mes ve de la pàgina anterior, ho indica.
      const mesos = [];
      pagina.forEach(e => {
        const m = mesos[mesos.length - 1];
        if (m && m[0].grup === e.grup) m.push(e); else mesos.push([e]);
      });
      const anterior = (p - 1) * PER_PAGINA - 1;
      llista.innerHTML = pagina.length
        ? mesos.map((m, i) => blocMes(m, filtrats.filter(e => e.grup === m[0].grup),
            i === 0 && anterior >= 0 && filtrats[anterior].grup === m[0].grup)).join('')
        : `<p>${tr(tots.length ? T.capFiltre : T.cap)}</p>`;

      const enllac = (n, text, cls, etiq) => `<a class="${cls}" href="${esc(url({ any, tipus, p: n }))}" data-p="${n}"${etiq ? ` aria-label="${etiq}"` : ''}>${text}</a>`;
      nav.hidden = total < 2;
      nav.innerHTML = total < 2 ? '' : [
        p > 1 ? enllac(p - 1, '‹ ' + tr(T.anterior), 'pag-fletxa') : `<span class="pag-fletxa" aria-disabled="true">‹ ${tr(T.anterior)}</span>`,
        '<span class="pag-numeros">' + numerosPagina(p, total).map(n => n === null ? '<span class="pag-punts" aria-hidden="true">…</span>'
          : n === p ? `<span class="pag-num" aria-current="page">${n}</span>`
          : enllac(n, n, 'pag-num', `${tr(T.pagina)} ${n}`)).join('') + '</span>',
        p < total ? enllac(p + 1, tr(T.seguent) + ' ›', 'pag-fletxa') : `<span class="pag-fletxa" aria-disabled="true">${tr(T.seguent)} ›</span>`,
      ].join('');
      return { any, tipus, p };
    }

    let estat = pinta(llegeixEstat());
    const canvia = (nou, focus) => {
      estat = pinta(nou);
      history.pushState(null, '', url(estat));
      const dalt = arrel.getBoundingClientRect().top + scrollY - 100;
      if (scrollY > dalt) scrollTo({ top: dalt, behavior: 'smooth' });
      if (focus) { const f = arrel.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
    };
    fAnys.addEventListener('click', e => {
      const b = e.target.closest('.xip');
      if (b) canvia({ ...estat, any: +b.dataset.any || null, p: 1 }, '.filtre-anys [aria-pressed="true"]');
    });
    if (fTipus) fTipus.addEventListener('click', e => {
      const b = e.target.closest('.xip');
      if (b) canvia({ ...estat, tipus: b.dataset.tipus || null, p: 1 }, '.filtre-tipus [aria-pressed="true"]');
    });
    nav.addEventListener('click', e => {
      const a = e.target.closest('a[data-p]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      canvia({ ...estat, p: +a.dataset.p }, '.tessela');
    });
    addEventListener('popstate', () => { estat = pinta(llegeixEstat()); });

    // Visor: totes les fotos i vídeos de la pàgina, passant-les amb fletxes
    llista.addEventListener('click', e => {
      const a = e.target.closest('.tessela');
      if (a && NETEJA && !e.button) {
        e.preventDefault();
        const r = pagina[+a.dataset.i].ruta;
        if (marcades.has(r)) marcades.delete(r); else marcades.add(r);
        desaMarcades();
        a.classList.toggle('marcada', marcades.has(r));
        a.setAttribute('aria-pressed', marcades.has(r));
        pintaNeteja();
        return;
      }
      if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !window.obreVisor) return;
      e.preventDefault();
      window.obreVisor(pagina.map(x => ({ src: x.src, video: x.video, portada: x.mini, text: x.peu.text, enllac: x.peu.enllac })),
        +a.dataset.i, { retorn: a });
    });
    // Mode neteja: vista (a la galeria / amagades), comptador i botons
    const neteja = arrel.querySelector('.galeria-neteja');
    let desant = false;
    function pintaNeteja() {
      if (!neteja) return;
      const nAmagades = totsEls.filter(amagada).length;
      neteja.querySelector('.filtre-vista').innerHTML = [['galeria', T.vistaGaleria, totsEls.length - nAmagades], ['amagades', T.vistaAmagades, nAmagades]]
        .map(([v, t, n]) => `<button type="button" class="xip" data-vista="${v}" aria-pressed="${vista === v}">${tr(t)} (${n})</button>`).join('');
      neteja.querySelector('.galeria-neteja-ajuda').textContent = tr(vista === 'amagades' ? T.ajudaAmagades : T.ajudaGaleria);
      neteja.querySelector('.galeria-neteja-compta').textContent = `${marcades.size} ${tr(T.marcades)[marcades.size === 1 ? 0 : 1]}`;
      const desa = neteja.querySelector('[data-accio="desa"]');
      desa.textContent = desant ? tr(T.desant) : tr(vista === 'amagades' ? T.mostraDeNou : T.amaga);
      neteja.querySelectorAll('.galeria-neteja-accions button').forEach(b => { b.disabled = desant || !marcades.size; });
    }
    const estatNeteja = (text, error) => {
      const s = neteja.querySelector('.galeria-neteja-estat');
      s.textContent = text || '';
      s.classList.toggle('error', !!error);
    };
    const buidaMarcades = () => { marcades.clear(); desaMarcades(); };
    if (neteja) {
      pintaNeteja();
      neteja.addEventListener('click', async e => {
        const v = e.target.closest('[data-vista]');
        if (v && v.dataset.vista !== vista && !desant) {
          vista = v.dataset.vista; buidaMarcades(); estatNeteja('');
          canvia({ ...estat, p: 1 });
          pintaNeteja();
          return;
        }
        const b = e.target.closest('button[data-accio]');
        if (!b) return;
        if (b.dataset.accio === 'desconnecta') {
          localStorage.removeItem(CLAU_TOKEN); token = null; buidaMarcades();
          demanaToken();
          return;
        }
        if (b.dataset.accio === 'desmarca') {
          buidaMarcades(); pintaNeteja();
          llista.querySelectorAll('.tessela.marcada').forEach(t => { t.classList.remove('marcada'); t.setAttribute('aria-pressed', 'false'); });
          return;
        }
        // Desa a GitHub: afegeix (amagar) o treu (tornar a mostrar) les marcades de galeria/amagades.json
        const amagar = vista === 'galeria', llistaMarcades = [...marcades], n = llistaMarcades.length;
        desant = true; estatNeteja(''); pintaNeteja();
        try {
          sessio.rutes = await desaAmagades(rutes => llistaMarcades.forEach(r => amagar ? rutes.add(r) : rutes.delete(r)),
            `Galeria: ${amagar ? 'amaga' : 'torna a mostrar'} ${n} foto${n === 1 ? '' : 's'} (des del mode neteja, @${sessio.login})`);
          buidaMarcades();
          desant = false;
          estat = pinta(estat);
          estatNeteja(tr(T.desat));
        } catch (err) {
          desant = false;
          estatNeteja(`${tr(T.errorDesa)}: ${err.message}`, true);
        }
        pintaNeteja();
      });
    }

    // Les miniatures apareixen suaument quan acaben de carregar (o si fallen, perquè no quedi un forat invisible)
    const mostra = e => { if (e.target.tagName === 'IMG') e.target.closest('.tessela').classList.add('llesta'); };
    llista.addEventListener('load', mostra, true);
    llista.addEventListener('error', mostra, true);
    const marcaCarregades = () => llista.querySelectorAll('.tessela img').forEach(i => { if (i.complete) i.closest('.tessela').classList.add('llesta'); });
    new MutationObserver(marcaCarregades).observe(llista, { childList: true });
    marcaCarregades();
  }

  const arrel = document.getElementById('galeria');
  function inicia(sessio) {
    try { munta(arrel, sessio); } catch (e) {
      arrel.innerHTML = `<div class="avis-pendent"><div><strong>${tr(T.error)}</strong> <code>galeria/galeria.js</code></div></div>`;
      console.error(e);
    }
  }

  // Mode neteja: cal un token de GitHub d'un compte amb permís d'escriptura al repositori.
  // Qui pot amagar fotos es decideix a GitHub (Settings → Collaborators), no aquí.
  function demanaToken(missatge) {
    const passos = tr(T.tokenPassos).map(p => `<li>${p.replace('{url}', URL_TOKEN)}</li>`).join('');
    arrel.innerHTML = `<form class="galeria-neteja galeria-clau">
        <p><strong>${tr(T.netejaTitol)}.</strong> ${tr(T.tokenAjuda)}</p>
        <div class="galeria-neteja-accions">
          <input type="password" autocomplete="off" spellcheck="false" aria-label="${tr(T.tokenCamp)}" placeholder="${tr(T.tokenCamp)}" required>
          <button type="submit" class="boto boto-primari">${tr(T.entra)}</button>
          <span class="galeria-neteja-estat error" aria-live="polite">${esc(missatge)}</span>
        </div>
        <details class="galeria-token-passos"><summary>${tr(T.tokenCrea)}</summary><ol>${passos}</ol></details>
        <p><a href="${esc(location.pathname)}">${tr(T.surt)}</a></p>
      </form>`;
    const form = arrel.querySelector('form'), camp = form.querySelector('input');
    camp.focus();
    form.addEventListener('submit', e => {
      e.preventDefault();
      token = camp.value.trim();
      entraNeteja();
    });
  }
  async function entraNeteja() {
    if (!token) { demanaToken(); return; }
    arrel.innerHTML = `<p class="galeria-neteja">${tr(T.connectant)}</p>`;
    try {
      const sessio = await connecta();
      localStorage.setItem(CLAU_TOKEN, token);
      inicia(sessio);
    } catch (e) {
      localStorage.removeItem(CLAU_TOKEN);
      token = null;
      demanaToken(e.sensePermis ? tr(T.sensePermis) : e.status === 401 ? tr(T.tokenMal) : e.message);
    }
  }

  if (NETEJA) entraNeteja(); else inicia();
})();
