/* =====================================================================
   GALERIA
   Mosaic de fotos i vídeos agrupats per mes, amb filtre per any i per
   tipus i paginació. Les dades són a galeria/galeria.js, que genera
   .github/scripts/galeria.py a partir de imatges/galeria/ (instruccions
   a galeria/COM-PUBLICAR.md). No cal tocar aquest fitxer per afegir fotos.
   L'estat va a l'adreça (?any=2026&tipus=video&p=2): el botó enrere
   funciona i es pot compartir l'enllaç.
   MODE NETEJA (galeria.html?edita): tocar una foto la marca per amagar-la
   (es recorda en aquest navegador, també en canviar de pàgina) i el botó
   "Copia la llista" copia les rutes per enganxar-les a Pages CMS,
   "Galeria: amagar fotos" (galeria/amagades.json).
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
    senseMes: { ca: 'sense data exacta', es: 'sin fecha exacta', en: 'no exact date' },
    llegeix: { ca: 'Llegeix la notícia', es: 'Leer la noticia', en: 'Read the story' },
    historia: { ca: 'Història del club', es: 'Historia del club', en: 'Club history' },
    netejaTitol: { ca: 'Mode neteja', es: 'Modo limpieza', en: 'Clean-up mode' },
    netejaAjuda: { ca: 'Toca les fotos que no vols que surtin a la galeria. Després, copia la llista i enganxa-la a Pages CMS, a «Galeria: amagar fotos».',
      es: 'Toca las fotos que no quieres que salgan en la galería. Después, copia la lista y pégala en Pages CMS, en «Galeria: amagar fotos».',
      en: 'Tap the photos you do not want in the gallery. Then copy the list and paste it into Pages CMS, “Galeria: amagar fotos”.' },
    marcades: { ca: ['foto marcada', 'fotos marcades'], es: ['foto marcada', 'fotos marcadas'], en: ['photo marked', 'photos marked'] },
    copia: { ca: 'Copia la llista', es: 'Copiar la lista', en: 'Copy the list' },
    copiada: { ca: 'Copiada!', es: '¡Copiada!', en: 'Copied!' },
    desmarca: { ca: 'Desmarca-les totes', es: 'Desmarcarlas todas', en: 'Unmark all' },
    surt: { ca: 'Surt del mode neteja', es: 'Salir del modo limpieza', en: 'Leave clean-up mode' },
    marca: { ca: 'Marca per amagar', es: 'Marcar para ocultar', en: 'Mark to hide' },
    clau: { ca: 'Contrasenya', es: 'Contraseña', en: 'Password' },
    clauAjuda: { ca: 'Escriu la contrasenya per marcar les fotos que no han de sortir a la galeria.',
      es: 'Escribe la contraseña para marcar las fotos que no deben salir en la galería.',
      en: 'Enter the password to mark the photos that should not appear in the gallery.' },
    entra: { ca: 'Entra', es: 'Entrar', en: 'Enter' },
    clauMal: { ca: 'Contrasenya incorrecta', es: 'Contraseña incorrecta', en: 'Wrong password' },
  };
  const NETEJA = new URLSearchParams(location.search).has('edita');
  const CLAU_NETEJA = 'galeria-amagar';
  const marcades = new Set(NETEJA ? JSON.parse(localStorage.getItem(CLAU_NETEJA) || '[]') : []);
  const desaMarcades = () => localStorage.setItem(CLAU_NETEJA, JSON.stringify([...marcades]));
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

  function carrega() {
    const G = window.GALERIA;
    if (!G || !Array.isArray(G.elements)) throw new Error('No es troba galeria/galeria.js');
    const titols = G.noticies || {};
    const elements = G.elements.map(e => {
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
        <span class="gal-mes-compta">${resumDe(totalMes)}${e.nomesAny ? ` · ${tr(T.senseMes)}` : ''}${continua ? ` · ${tr(T.continua)}` : ''}</span>
      </header>
      <div class="mosaic">${items.map(e => tessela(e, e._i)).join('')}</div>
    </section>`;
  }

  /* ---------- pàgina ---------- */
  function munta(arrel) {
    const tots = carrega();
    if (!tots.length) { arrel.innerHTML = `<p>${tr(T.cap)}</p>`; return; }
    if (NETEJA) {   // les que ja no surten a la galeria (ja amagades) es treuen de la selecció
      const rutes = new Set(tots.map(e => e.ruta));
      [...marcades].forEach(r => { if (!rutes.has(r)) marcades.delete(r); });
      desaMarcades();
    }
    const anys = [...new Set(tots.map(e => e.data.getFullYear()))].sort((a, b) => b - a);
    const hiHaVideos = tots.some(e => e.video);

    arrel.innerHTML = `
      ${NETEJA ? `<div class="galeria-neteja">
        <p><strong>${tr(T.netejaTitol)}.</strong> ${tr(T.netejaAjuda)}</p>
        <div class="galeria-neteja-accions">
          <span class="galeria-neteja-compta" aria-live="polite"></span>
          <button type="button" class="boto boto-primari" data-accio="copia">${tr(T.copia)}</button>
          <button type="button" class="boto boto-secundari" data-accio="desmarca">${tr(T.desmarca)}</button>
          <a class="galeria-neteja-surt" href="${esc(location.pathname)}">${tr(T.surt)}</a>
        </div>
        <textarea class="galeria-neteja-llista" readonly hidden></textarea>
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
    // Mode neteja: comptador i botons
    const neteja = arrel.querySelector('.galeria-neteja');
    function pintaNeteja() {
      if (!neteja) return;
      neteja.querySelector('.galeria-neteja-compta').textContent = `${marcades.size} ${tr(T.marcades)[marcades.size === 1 ? 0 : 1]}`;
      neteja.querySelectorAll('button').forEach(b => { b.disabled = !marcades.size; });
    }
    if (neteja) {
      pintaNeteja();
      neteja.addEventListener('click', async e => {
        const b = e.target.closest('button[data-accio]');
        if (!b) return;
        if (b.dataset.accio === 'desmarca') {
          marcades.clear(); desaMarcades(); pintaNeteja();
          llista.querySelectorAll('.tessela.marcada').forEach(t => { t.classList.remove('marcada'); t.setAttribute('aria-pressed', 'false'); });
          neteja.querySelector('textarea').hidden = true;
          return;
        }
        const text = [...marcades].sort().join('\n');
        const area = neteja.querySelector('textarea');
        area.value = text;
        try { await navigator.clipboard.writeText(text); b.textContent = tr(T.copiada); setTimeout(() => { b.textContent = tr(T.copia); }, 2000); }
        catch (_) { area.hidden = false; area.select(); }   // sense permís per copiar: es mostra la llista per copiar-la a mà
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
  function inicia() {
    try { munta(arrel); } catch (e) {
      arrel.innerHTML = `<div class="avis-pendent"><div><strong>${tr(T.error)}</strong> <code>galeria/galeria.js</code></div></div>`;
      console.error(e);
    }
  }

  // El mode neteja demana una contrasenya. Només se'n guarda el resum SHA-256 (per canviar-la:
  // printf '%s' 'NovaClau' | sha256sum). No és seguretat de veritat (la web és pública i estàtica):
  // el mode neteja només fa una llista; amagar fotos de debò requereix entrar a Pages CMS.
  const RESUM_CLAU = '4e8e5032bbd4198e700ac9d73f049a295a38d019553457c833f3e0c63d81f081';
  const CLAU_OK = 'galeria-neteja-ok';
  async function resum(text) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function demanaClau() {
    arrel.innerHTML = `<form class="galeria-neteja galeria-clau">
        <p><strong>${tr(T.netejaTitol)}.</strong> ${tr(T.clauAjuda)}</p>
        <div class="galeria-neteja-accions">
          <input type="password" autocomplete="current-password" aria-label="${tr(T.clau)}" placeholder="${tr(T.clau)}" required>
          <button type="submit" class="boto boto-primari">${tr(T.entra)}</button>
          <span class="galeria-neteja-compta" aria-live="polite"></span>
          <a class="galeria-neteja-surt" href="${esc(location.pathname)}">${tr(T.surt)}</a>
        </div>
      </form>`;
    const form = arrel.querySelector('form'), camp = form.querySelector('input');
    camp.focus();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (await resum(camp.value) === RESUM_CLAU) {
        sessionStorage.setItem(CLAU_OK, RESUM_CLAU);
        inicia();
      } else {
        form.querySelector('.galeria-neteja-compta').textContent = tr(T.clauMal);
        camp.select();
      }
    });
  }

  if (NETEJA && sessionStorage.getItem(CLAU_OK) !== RESUM_CLAU) demanaClau(); else inicia();
})();
