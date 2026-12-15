/* =====================================================================
   CREADOR DE PUBLICACIONS D'INSTAGRAM (creador.html)

   Fa imatges de 1080x1440 amb tres capes (de baix a dalt):
     1. la foto que puja l'usuari (es pot moure, fer zoom, girar i ajustar);
     2. la plantilla del club (PNG amb la part de la foto transparent);
     3. els textos, en les zones que defineix cada plantilla (també es poden moure,
        canviar de mida i girar, com els adhesius).
   Tot passa al navegador: la foto no s'envia enlloc.

   Es fa en cinc passos, d'un en un. A cada pas només es pot tocar el que toca (plantilla,
   foto, textos o adhesius): la resta es veu, però queda bloquejada.

   Dades:
     dades/plantilles-ig.json  Llista de plantilles i zones de text de cada una.
                               Pages CMS → "Plantilles d'Instagram"; les noves s'hi
                               afegeixen soles (.github/workflows/plantilles-ig.yml).
     dades/creador-clau.json   Contrasenya d'entrada (PBKDF2). No és seguretat de
                               veritat (la web és estàtica): només evita curiosos.

   MODE DISSENY (creador.html?disseny): per moure i ajustar les zones de text de
   cada plantilla i canviar la contrasenya. Desa a GitHub amb un token d'un compte
   amb permís d'escriptura al repositori (el mateix que el mode neteja de la galeria).

   Els emojis es dibuixen amb Twemoji (CC-BY 4.0) perquè surtin iguals a tots els
   dispositius; si no es poden carregar, es fan servir els del sistema.
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- Configuració ---------- */
  const W = 1080, H = 1440;
  const FONS = '#00245C';
  const BLAU = '#003179', TARONJA = '#E85406';
  const COLORS_CLUB = ['#003179', '#E85406', '#FFFFFF', '#00245C', '#FD6F02', '#01AFFC', '#000000'];
  const DISSENY = new URLSearchParams(location.search).has('disseny');
  const FITXER_PLANTILLES = 'dades/plantilles-ig.json';
  const FITXER_CLAU = 'dades/creador-clau.json';
  const CARPETA_MINIS = 'imatges/plantilles-ig-mini/';
  const CLAU_ACCES = 'creador-acces';
  const TWEMOJI = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@16.0.1/assets/svg/';
  const FOTO_MAX = 2200;   // px del costat llarg de la foto amb què es treballa

  const REPO = 'cnprat/cnprat.github.io', BRANCA = 'main';
  const CLAU_TOKEN = 'galeria-token';   // compartit amb el mode neteja de la galeria
  const URL_TOKEN = 'https://github.com/settings/personal-access-tokens/new';

  const TIPOGRAFIES = {
    Anton: { pes: 400, interlinia: 1.12 },
    Fredoka: { pes: 600, interlinia: 1.12 },
    Nunito: { pes: 700, interlinia: 1.18 },
  };
  const tipografia = nom => TIPOGRAFIES[nom] ? nom : 'Anton';
  const font = (nom, mida) => `${TIPOGRAFIES[tipografia(nom)].pes} ${mida}px "${tipografia(nom)}", sans-serif`;
  const interlinia = nom => TIPOGRAFIES[tipografia(nom)].interlinia;

  const EMOJIS = ['🏊', '🏊‍♀️', '🏊‍♂️', '🌊', '💦', '🥇', '🥈', '🥉', '🏆', '🏅', '🎉', '👏', '💪', '🔥',
    '⭐', '⏱️', '📅', '📍', '📣', '⚠️', '✅', '👉', '🧡', '💙'];
  const PASSOS = ['Plantilla', 'Foto', 'Textos', 'Adhesius', 'Descarrega'];
  const PAS = { plantilla: 1, foto: 2, textos: 3, adhesius: 4, descarrega: 5 };
  const FITXER_ADHESIUS = 'dades/adhesius.json';
  const CARPETA_MINIS_ADHESIUS = 'imatges/adhesius-mini/';
  // Categories de plantilles, en l'ordre en què surten al pas 1 (les que no hi són van al final)
  const CATEGORIES_PLANTILLES = { convocatoria: 'Convocatòries', competicio: 'Competicions', novetats: 'Novetats', noticia: 'Notícies', records: 'Rècords', general: 'Generals' };
  const NOMS_CATEGORIES = { gall: 'Gall del club', efectes: 'Efectes', emotes: 'Emotes', altres: 'Altres' };   // la resta: el nom de la carpeta amb majúscula

  /* ---------- Utilitats ---------- */
  const $ = (s, a = document) => a.querySelector(s);
  function h(etiqueta, props = {}, ...fills) {
    const e = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value' || (k in e && typeof v !== 'string')) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of fills.flat(Infinity)) if (f != null && f !== false) e.append(f instanceof Node ? f : String(f));
    return e;
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rad = g => g * Math.PI / 180;
  const ruta = r => String(r || '').replace(/^\/+/, '');
  const nomFitxer = r => ruta(r).split('/').pop();
  const deB64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
  const aB64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
  const textDeB64 = s => new TextDecoder().decode(deB64(s));
  const textAB64 = t => aB64(new TextEncoder().encode(t));
  function carregaImatge(src) {
    return new Promise((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error("No s'ha pogut carregar la imatge"));
      i.src = src;
    });
  }

  /* ---------- Estat ---------- */
  const app = $('#app');
  const estat = {
    plantilles: [],
    p: null,               // plantilla triada
    img: null,             // la seva imatge
    zonaFoto: { x: 0, y: 0, w: W, h: H },   // rectangle de la part transparent
    foto: null,            // { original, filtrada, x, y, escala, angle, mirall, ajustos, tocada }
    categoria: null,       // categoria de plantilles que es veu al pas 1
    textos: {},            // per etiqueta de zona: { text, tipografia, colors, posició… }
    cataleg: [],           // adhesius disponibles (dades/adhesius.json)
    adhesius: [],          // adhesius posats: { src, img, x, y, escala, base, angle, mirall }
    adhesiuSel: null,      // el seleccionat
    textSel: null,         // etiqueta del text seleccionat (pas 3)
    pas: 1,
    brut: false,           // hi ha feina sense descarregar
    // mode disseny
    seleccio: 0,
    modificades: new Set(),
  };
  let canvas, ctx, pista, panell;

  /* ---------- Dades ---------- */
  function normalitzaZona(z = {}) {
    const n = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? Math.round(+v) : d);
    return {
      etiqueta: String(z.etiqueta || 'Text'),
      exemple: String(z.exemple || ''),
      x: n(z.x, 540), y: n(z.y, 1200), amplada: Math.max(20, n(z.amplada, 800)), alcada: Math.max(10, n(z.alcada, 100)),
      angle: n(z.angle, 0), mida: Math.max(8, n(z.mida, 80)),
      tipografia: tipografia(z.tipografia),
      color: colorValid(z.color) || BLAU,
      color2: colorValid(z.color2) || TARONJA,                  // color de les paraules *destacades*
      contorn: z.contorn === '' || z.contorn === false ? '' : colorValid(z.contorn) || '#FFFFFF',   // '' = sense contorn
      gruix: clamp(n(z.gruix, 12), 0, 40),                       // gruix del contorn, en % de la mida de la lletra
      interlinia: clamp(n(z.interlinia, 100), 50, 200),          // % de l'interlineat normal de la lletra
      alineacio: ['left', 'center', 'right'].includes(z.alineacio) ? z.alineacio : 'center',
      majuscules: !!z.majuscules,
      ombra: !!z.ombra,
    };
  }
  const colorValid = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c.toUpperCase() : null);

  // Ajustos que fa l'usuari a cada camp (null = el de la plantilla)
  const dadaBuida = () => ({ text: '', tipografia: null, color: null, color2: null, contorn: null, gruix: null, interlinia: null, escala: 1, gir: 0, dx: 0, dy: 0 });
  const dadaDe = z => estat.textos[z.etiqueta] || (estat.textos[z.etiqueta] = dadaBuida());
  // Zona amb els ajustos de l'usuari aplicats (posició, mida, colors, lletra…)
  function efectiva(z) {
    if (DISSENY) return { ...z, text: '' };
    const d = estat.textos[z.etiqueta] || dadaBuida();
    const tria = k => (d[k] != null ? d[k] : z[k]);
    return {
      ...z, text: d.text,
      tipografia: tria('tipografia'), color: tria('color'), color2: tria('color2'), contorn: tria('contorn'),
      gruix: tria('gruix'), interlinia: tria('interlinia'),
      x: z.x + d.dx, y: z.y + d.dy, angle: z.angle + d.gir,
      amplada: z.amplada * d.escala, alcada: z.alcada * d.escala, mida: Math.max(8, Math.round(z.mida * d.escala)),
    };
  }
  const normalitzaPlantilla = p => ({
    imatge: String(p.imatge || ''), nom: String(p.nom || nomFitxer(p.imatge)), categoria: String(p.categoria || 'general').trim().toLowerCase(), descripcio: String(p.descripcio || ''),
    activa: p.activa !== false, textos: (Array.isArray(p.textos) ? p.textos : []).map(normalitzaZona),
  });

  const nomCategoriaPlantilla = c => CATEGORIES_PLANTILLES[c] || nomCategoria(c);
  // Agrupa per categoria (dins de cada una es manté l'ordre del fitxer)
  function ordenaPlantilles(llista) {
    const ordre = Object.keys(CATEGORIES_PLANTILLES);
    const altres = [...new Set(llista.map(p => p.categoria))].filter(c => !ordre.includes(c));
    const pos = p => [...ordre, ...altres].indexOf(p.categoria);
    return llista.map((p, i) => ({ p, i })).sort((a, b) => pos(a.p) - pos(b.p) || a.i - b.i).map(q => q.p);
  }

  // Imatge i zona transparent de cada plantilla (es calcula una sola vegada)
  const cachePlantilles = new Map();
  function preparaPlantilla(p) {
    if (!cachePlantilles.has(p.imatge)) {
      const promesa = carregaImatge(ruta(p.imatge)).then(img => ({ img, zona: zonaTransparent(img) }));
      promesa.catch(() => cachePlantilles.delete(p.imatge));
      cachePlantilles.set(p.imatge, promesa);
    }
    return cachePlantilles.get(p.imatge);
  }
  function zonaTransparent(img) {
    const k = 4, w = W / k, hh = H / k;
    const c = h('canvas', { width: w, height: hh });
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, hh);
    const d = cx.getImageData(0, 0, w, hh).data;
    let x0 = w, y0 = hh, x1 = -1, y1 = -1;
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return { x: 0, y: 0, w: W, h: H };
    return { x: x0 * k, y: y0 * k, w: (x1 - x0 + 1) * k, h: (y1 - y0 + 1) * k };
  }

  function treuPlantilla() {
    estat.p = null;
    estat.img = null;
    estat.zonaFoto = { x: 0, y: 0, w: W, h: H };
  }
  async function triaPlantilla(p) {
    if (!p) return;
    // En una plantilla nova, els textos tornen al seu lloc (es mantenen el text, la lletra i els colors)
    if (estat.p && estat.p !== p) for (const d of Object.values(estat.textos)) { d.dx = 0; d.dy = 0; d.escala = 1; d.gir = 0; }
    estat.p = p;
    try {
      const { img, zona } = await preparaPlantilla(p);
      if (estat.p !== p) return;   // n'han triat una altra mentrestant
      estat.img = img;
      estat.zonaFoto = zona;
    } catch {
      if (estat.p !== p) return;
      treuPlantilla();
      if (DISSENY) estat.p = p; else vesA(PAS.plantilla);   // sense plantilla no es pot continuar
      avisa(`No s'ha pogut carregar la plantilla «${p.nom}».`);
    }
    if (estat.foto && !estat.foto.tocada) ajustaFoto();
    pinta();
  }

  /* ---------- Dibuix ---------- */
  let pendent = false;
  function pinta() {
    programaRegistre();   // tot el que canvia la imatge passa per aquí
    if (pendent || !ctx) return;
    pendent = true;
    requestAnimationFrame(() => { pendent = false; dibuixa(ctx, false); });
  }

  function dibuixa(c, exporta) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = FONS;
    c.fillRect(0, 0, W, H);
    const f = estat.foto;
    if (f) {
      c.save();
      c.translate(f.x, f.y);
      c.rotate(rad(f.angle));
      c.scale(f.escala * (f.mirall ? -1 : 1), f.escala);
      c.imageSmoothingQuality = 'high';
      c.drawImage(f.filtrada, -f.filtrada.width / 2, -f.filtrada.height / 2);
      c.restore();
    }
    if (estat.img) {
      // Mentre es mou la foto, la plantilla es fa transparent per veure la foto sencera
      c.globalAlpha = !exporta && f && gest.transparent ? 0.4 : 1;
      c.drawImage(estat.img, 0, 0, W, H);
      c.globalAlpha = 1;
    }
    // Adhesius: per sobre de la plantilla i per sota dels textos
    for (const a of estat.adhesius) {
      c.save();
      c.translate(a.x, a.y);
      c.rotate(rad(a.angle));
      c.scale(a.escala * (a.mirall ? -1 : 1), a.escala);
      c.imageSmoothingQuality = 'high';
      c.drawImage(a.img, -a.w / 2, -a.h / 2, a.w, a.h);
      c.restore();
    }
    if (estat.p) {
      for (const z of estat.p.textos) {
        const e = efectiva(z);
        if (e.text.trim()) dibuixaText(c, e, e.text, 1);
        else if (!exporta && z.exemple && (DISSENY || estat.pas < PAS.descarrega)) dibuixaText(c, e, z.exemple, DISSENY ? 1 : 0.35);
      }
      if (!exporta && DISSENY) dibuixaGuies(c);
      else if (!exporta && estat.pas === PAS.textos) dibuixaGuiaText(c);
    }
    const sel = !exporta && !DISSENY && objecteSel();
    if (sel) dibuixaMarc(c, sel);
    c.restore();
  }

  // Pas 3: requadre del text que té el ratolí a sobre (el seleccionat porta el marc amb tiradors)
  let textActiu = null;
  function dibuixaGuiaText(c) {
    const z = estat.p.textos.find(q => q.etiqueta === textActiu);
    if (!z || z.etiqueta === estat.textSel) return;
    const e = efectiva(z), esc = escalaVista();
    c.save();
    c.translate(e.x, e.y);
    c.rotate(rad(e.angle));
    c.lineWidth = 4 * esc;
    c.strokeStyle = 'rgba(0,0,0,.45)';
    c.strokeRect(-e.amplada / 2, -e.alcada / 2, e.amplada, e.alcada);
    c.lineWidth = 2 * esc;
    c.setLineDash([8 * esc, 6 * esc]);
    c.strokeStyle = '#FFFFFF';
    c.strokeRect(-e.amplada / 2, -e.alcada / 2, e.amplada, e.alcada);
    c.restore();
  }

  /* ---------- Text: emojis, colors, salts de línia i mida automàtica ---------- */
  const RE_EMOJI = /\p{Regional_Indicator}{2}|[#*0-9]️?⃣|\p{Extended_Pictographic}[️\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]*(?:‍\p{Extended_Pictographic}[️\u{1F3FB}-\u{1F3FF}]*)*/gu;

  // Nom del fitxer de Twemoji: codis en hexadecimal; sense FE0F si no és una seqüència amb ZWJ
  function codiTwemoji(s) {
    const codis = [...s].map(ch => ch.codePointAt(0));
    return (s.includes('‍') ? codis : codis.filter(c => c !== 0xFE0F)).map(c => c.toString(16)).join('-');
  }
  function pecesDe(tros, destacat) {
    const peces = [];
    let ultim = 0;
    for (const m of tros.matchAll(RE_EMOJI)) {
      if (m.index > ultim) peces.push({ s: tros.slice(ultim, m.index), destacat });
      peces.push({ s: m[0], emoji: codiTwemoji(m[0]), destacat });
      ultim = m.index + m[0].length;
    }
    if (ultim < tros.length) peces.push({ s: tros.slice(ultim), destacat });
    return peces;
  }
  // Text → paràgrafs → paraules → peces. El que va entre *asteriscs* surt amb el color destacat
  // (pot ser un tros de paraula, diverses paraules o diverses línies).
  function analitza(text) {
    let destacat = false;
    return text.split('\n').map(linia => {
      const paraules = [];
      let paraula = [], tros = '';
      const tanca = () => { if (tros) { paraula.push(...pecesDe(tros, destacat)); tros = ''; } };
      for (const ch of linia) {
        if (ch === '*') { tanca(); destacat = !destacat; }
        else if (ch === ' ') { tanca(); if (paraula.length) { paraules.push(paraula); paraula = []; } }
        else tros += ch;
      }
      tanca();
      if (paraula.length) paraules.push(paraula);
      return paraules;
    });
  }
  const altLinia = (e, mida) => mida * interlinia(e.tipografia) * e.interlinia / 100;

  // Reparteix el text en línies i busca la mida més gran que hi cap (fins a la mida màxima de la zona)
  const cacheMaquetes = new Map();
  function maqueta(c, text, e) {
    const contorn = e.contorn ? e.gruix / 100 : 0;
    const clau = [text, e.amplada, e.alcada, e.mida, e.tipografia, e.interlinia, contorn].join('\u0001');
    if (cacheMaquetes.has(clau)) return cacheMaquetes.get(clau);
    const paragrafs = analitza(text);
    const minim = Math.max(8, Math.round(e.mida * 0.2));
    let mida = e.mida, res;
    for (;;) {
      res = provaMida(c, paragrafs, e, mida, contorn);
      if (res.cap || mida <= minim) break;
      mida = Math.max(minim, Math.floor(mida * 0.95));
    }
    if (cacheMaquetes.size > 300) cacheMaquetes.clear();
    cacheMaquetes.set(clau, res);
    return res;
  }
  function provaMida(c, paragrafs, e, mida, contorn) {
    c.font = font(e.tipografia, mida);
    const marge = 2 * contorn * mida;   // el contorn sobresurt per tots dos costats
    const amplada = Math.max(10, e.amplada - marge);
    const emoji = Math.round(mida * 0.85), espai = c.measureText(' ').width;
    let cap = true;
    const linies = [];
    for (const par of paragrafs) {
      let linia = { peces: [], amplada: 0 };
      for (const paraula of par) {
        const peces = paraula.map(p => ({ ...p, amplada: p.emoji ? emoji * 1.1 : c.measureText(p.s).width }));
        const w = peces.reduce((t, p) => t + p.amplada, 0);
        if (w > amplada) cap = false;
        if (linia.peces.length && linia.amplada + espai + w > amplada) {
          linies.push(linia);
          linia = { peces: [], amplada: 0 };
        }
        if (linia.peces.length) { linia.peces.push({ s: ' ', amplada: espai }); linia.amplada += espai; }
        linia.peces.push(...peces);
        linia.amplada += w;
      }
      linies.push(linia);
    }
    if (linies.length * altLinia(e, mida) + marge > e.alcada) cap = false;
    return { mida, emoji, linies, cap };
  }

  const fontsDemanades = new Set();
  function dibuixaText(c, e, text, alfa) {
    if (e.majuscules) text = text.toLocaleUpperCase('ca');
    // Si la lletra (o el subconjunt amb accents) encara no s'ha carregat, es demana i es torna a pintar
    if (document.fonts) {
      const f = font(e.tipografia, 40), clau = f + text;
      if (!fontsDemanades.has(clau) && !document.fonts.check(f, text)) {
        fontsDemanades.add(clau);
        document.fonts.load(f, text).then(() => { cacheMaquetes.clear(); pinta(); }, () => {});
      }
    }
    const m = maqueta(c, text, e);
    const gruix = e.contorn ? e.gruix / 100 * m.mida : 0;
    c.save();
    c.globalAlpha = alfa;
    c.translate(e.x, e.y);
    c.rotate(rad(e.angle));
    c.font = font(e.tipografia, m.mida);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.miterLimit = 2;
    const alt = altLinia(e, m.mida);
    const capH = c.measureText('H').actualBoundingBoxAscent || m.mida * 0.7;
    const posicions = [];
    let y = -(m.linies.length * alt) / 2 + alt / 2;   // centre de cada línia
    for (const l of m.linies) {
      let x = e.alineacio === 'left' ? -e.amplada / 2 + gruix : e.alineacio === 'right' ? e.amplada / 2 - gruix - l.amplada : -l.amplada / 2;
      for (const p of l.peces) { posicions.push({ p, x, y }); x += p.amplada; }
      y += alt;
    }
    const ombra = () => {
      c.shadowColor = 'rgba(0,0,0,.5)';
      c.shadowBlur = m.mida * 0.12;
      c.shadowOffsetY = m.mida * 0.05;
    };
    // 1. Contorn (porta l'ombra, perquè no surti dues vegades)
    if (gruix > 0) {
      if (e.ombra) ombra();
      c.strokeStyle = e.contorn;
      c.lineWidth = gruix * 2;
      for (const { p, x, y: yl } of posicions) if (!p.emoji && p.s.trim()) c.strokeText(p.s, x, yl + capH / 2);
      c.shadowColor = 'transparent';
    } else if (e.ombra) ombra();
    // 2. Lletres i emojis
    for (const { p, x, y: yl } of posicions) {
      if (p.emoji) dibuixaEmoji(c, p, x + (p.amplada - m.emoji) / 2, yl, m.emoji);
      else {
        c.fillStyle = p.destacat ? e.color2 : e.color;
        c.fillText(p.s, x, yl + capH / 2);
      }
    }
    c.restore();
  }

  const emojis = new Map();
  function emoji(codi) {
    if (!emojis.has(codi)) {
      const e = { estat: 'carregant' };
      e.promesa = fetch(TWEMOJI + codi + '.svg')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(svg => {
          // Sense mida pròpia, alguns navegadors no saben dibuixar l'SVG al canvas
          if (!/<svg[^>]*\swidth=/.test(svg)) svg = svg.replace('<svg', '<svg width="256" height="256"');
          return carregaImatge(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })));
        })
        .then(img => { e.img = img; e.estat = 'ok'; }, () => { e.estat = 'error'; })
        .then(pinta);
      emojis.set(codi, e);
    }
    return emojis.get(codi);
  }
  function dibuixaEmoji(c, p, x, yCentre, mida) {
    const e = emoji(p.emoji);
    if (e.estat === 'ok') c.drawImage(e.img, x, yCentre - mida / 2, mida, mida);
    else if (e.estat === 'error') {
      c.save();
      c.font = `${mida * 0.92}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      c.textBaseline = 'middle';
      c.fillText(p.s, x, yCentre);
      c.restore();
    }
  }

  /* ---------- Foto ---------- */
  const ajustosZero = () => ({ brillantor: 0, contrast: 0, saturacio: 0, calidesa: 0 });
  const cobertura = f => Math.max(estat.zonaFoto.w / f.original.width, estat.zonaFoto.h / f.original.height);

  async function carregaFoto(fitxer) {
    if (!fitxer) return;
    const heic = /hei[cf]/i.test(fitxer.type + ' ' + fitxer.name);
    if (!/^image\//.test(fitxer.type) && !heic) { avisa('Aquest fitxer no és una imatge.'); return; }
    const url = URL.createObjectURL(fitxer);
    let img;
    try { img = await carregaImatge(url); }
    catch {
      avisa(heic ? "Aquest navegador no pot obrir fotos HEIC de l'iPhone. Obre-la i desa-la com a JPG, o fes servir el mòbil."
        : "No s'ha pogut obrir la foto.");
      return;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const k = Math.min(1, FOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const original = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    const oc = original.getContext('2d');
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(img, 0, 0, original.width, original.height);
    estat.foto = { original, filtrada: original, x: 0, y: 0, escala: 1, angle: 0, mirall: false, ajustos: ajustosZero(), tocada: false };
    ajustaFoto();
    estat.brut = !DISSENY;
    canvas.classList.remove('sense-foto');
    repintaPanell();
    pinta();
  }

  // Omple la part transparent de la plantilla, centrada
  function ajustaFoto() {
    const f = estat.foto, z = estat.zonaFoto;
    f.escala = cobertura(f);
    f.angle = 0;
    f.x = z.x + z.w / 2;
    f.y = z.y + z.h / 2;
    f.tocada = false;
  }

  let filtresPendents = false;
  function programaFiltres() {
    if (filtresPendents) return;
    filtresPendents = true;
    requestAnimationFrame(() => { filtresPendents = false; aplicaFiltres(); pinta(); });
  }
  // Brillantor, contrast, saturació i calidesa (calculats a mà: funciona igual a tots els navegadors)
  function aplicaFiltres() {
    const f = estat.foto;
    if (!f) return;   // l'han desfet mentrestant
    const a = f.ajustos;
    if (!a.brillantor && !a.contrast && !a.saturacio && !a.calidesa) { f.filtrada = f.original; return; }
    const c = f.filtrada !== f.original ? f.filtrada : h('canvas', { width: f.original.width, height: f.original.height });
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(f.original, 0, 0);
    const dades = cx.getImageData(0, 0, c.width, c.height), d = dades.data;
    const k = a.contrast >= 0 ? 1 + a.contrast / 100 * 1.5 : 1 + a.contrast / 100 * 0.8;
    const lut = new Float32Array(256);
    for (let i = 0; i < 256; i++) lut[i] = (i - 128) * k + 128 + a.brillantor;
    const s = 1 + a.saturacio / 100, t = a.calidesa * 0.35;
    for (let i = 0; i < d.length; i += 4) {
      let r = lut[d[i]], g = lut[d[i + 1]], b = lut[d[i + 2]];
      if (s !== 1) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s;
      }
      d[i] = r + t; d[i + 1] = g + t * 0.15; d[i + 2] = b - t;   // Uint8ClampedArray: arrodoneix i limita sol
    }
    cx.putImageData(dades, 0, 0);
    f.filtrada = c;
  }

  /* ---------- Adhesius (dibuixos PNG per sobre de la plantilla) ---------- */
  const nomCategoria = c => NOMS_CATEGORIES[c] || (c ? c[0].toUpperCase() + c.slice(1).replace(/[-_]/g, ' ') : 'Altres');
  const normalitzaAngle = a => Math.round(((a % 360) + 540) % 360 - 180);
  const cacheAdhesius = new Map();
  function imatgeAdhesiu(src) {
    if (!cacheAdhesius.has(src)) {
      const promesa = carregaImatge(src);
      promesa.catch(() => cacheAdhesius.delete(src));
      cacheAdhesius.set(src, promesa);
    }
    return cacheAdhesius.get(src);
  }
  // lloc: punt de la imatge on s'ha deixat anar (sense lloc, al mig)
  function posaAdhesiu(src, img, w, h, mida, lloc) {
    const n = estat.adhesius.length, base = mida / Math.max(w, h);
    const { x, y } = lloc || { x: 540 + (n % 5) * 36, y: 760 + (n % 5) * 36 };
    const a = { src, img, w, h, x, y, escala: base, base, angle: 0, mirall: false };
    estat.adhesius.push(a);
    estat.adhesiuSel = a;
    estat.brut = true;
    panellPassos();
    pinta();
  }
  async function afegeixAdhesiu(src, mida, lloc) {
    try {
      const img = await imatgeAdhesiu(src);
      posaAdhesiu(src, img, img.naturalWidth, img.naturalHeight, mida, lloc);
    } catch { avisa("No s'ha pogut carregar l'adhesiu."); }
  }
  async function afegeixEmojiAdhesiu(ch, lloc) {
    const e = emoji(codiTwemoji(ch));
    await e.promesa;
    if (e.estat !== 'ok') { avisa("No s'ha pogut carregar l'emoji."); return; }
    posaAdhesiu('emoji:' + ch, e.img, 256, 256, 300, lloc);
  }
  // Botó d'adhesiu: un clic el posa al mig; amb el ratolí també es pot arrossegar fins a la imatge.
  // Amb el dit només es toca (arrossegar mou la pàgina). afegeix(lloc) el posa.
  function botoAdhesiu(props, afegeix, contingut) {
    const b = h('button', { type: 'button', ...props }, contingut);
    let inici = null, fantasma = null, arrossegat = false;
    const acaba = () => {
      if (fantasma) fantasma.remove();
      inici = fantasma = null;
    };
    b.addEventListener('pointerdown', e => {
      arrossegat = false;
      if (e.pointerType === 'touch' || e.button > 0) return;
      inici = { x: e.clientX, y: e.clientY };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', e => {
      if (!inici) return;
      if (!fantasma) {
        if (Math.hypot(e.clientX - inici.x, e.clientY - inici.y) < 6) return;
        arrossegat = true;
        fantasma = h('div', { class: 'cr-fantasma' }, [...b.childNodes].map(n => n.cloneNode(true)));
        document.body.append(fantasma);
      }
      fantasma.style.left = e.clientX + 'px';
      fantasma.style.top = e.clientY + 'px';
    });
    b.addEventListener('pointerup', e => {
      const r = canvas.getBoundingClientRect();
      const dins = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (fantasma && dins) afegeix(puntDe(e));
      acaba();
    });
    b.addEventListener('pointercancel', acaba);
    b.addEventListener('click', e => {
      if (arrossegat && e.detail) { arrossegat = false; return; }   // el clic que fa el navegador en deixar-lo anar
      afegeix();
    });
    return b;
  }
  // Hi ha dibuix (no transparent) en el punt l de l'adhesiu? Es mira en una còpia petita de la imatge
  const cacheAlfa = new Map();
  function hiHaDibuix(a, l) {
    const n = 64;
    if (!cacheAlfa.has(a.img)) {
      let d = null;
      try {
        const cx = h('canvas', { width: n, height: n }).getContext('2d', { willReadFrequently: true });
        cx.drawImage(a.img, 0, 0, n, n);
        d = cx.getImageData(0, 0, n, n).data;
      } catch { /* sense accés als píxels: compta tot el requadre */ }
      cacheAlfa.set(a.img, d);
    }
    const d = cacheAlfa.get(a.img);
    if (!d) return true;
    const x = Math.floor(((a.mirall ? -l.x : l.x) / (a.w * a.escala) + 0.5) * n), y = Math.floor((l.y / (a.h * a.escala) + 0.5) * n);
    return d[(clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)) * 4 + 3] > 40;
  }
  // Adhesiu sota el punt p: el de més amunt que hi tingui dibuix (així el confeti no tapa el gall de sota);
  // si no n'hi ha cap, el seleccionat o el de més amunt que hi tingui el requadre
  function adhesiuSota(p) {
    const sota = [...estat.adhesius].reverse().map(a => ({ a, l: local(a, p) }))
      .filter(({ a, l }) => Math.abs(l.x) <= a.w * a.escala / 2 && Math.abs(l.y) <= a.h * a.escala / 2);
    const tria = sota.find(({ a, l }) => hiHaDibuix(a, l)) || sota.find(({ a }) => a === estat.adhesiuSel) || sota[0];
    return tria ? tria.a : null;
  }
  /* ---------- Objecte seleccionat: un adhesiu (pas 4) o un text (pas 3) ---------- */
  // Un text vist com un adhesiu (x, y, escala, angle), perquè tots dos facin servir els mateixos gestos.
  // Només guarda la diferència respecte a la plantilla, a estat.textos.
  const ESCALA_TEXT = { min: 0.2, max: 3 };
  const objectesText = new WeakMap();
  function objecteText(z) {
    if (!objectesText.has(z)) {
      objectesText.set(z, {
        z, w: z.amplada, h: z.alcada, base: 1,
        get x() { return z.x + dadaDe(z).dx; }, set x(v) { dadaDe(z).dx = v - z.x; },
        get y() { return z.y + dadaDe(z).dy; }, set y(v) { dadaDe(z).dy = v - z.y; },
        get escala() { return dadaDe(z).escala; }, set escala(v) { dadaDe(z).escala = limitaEscala(this, v); },
        get angle() { return z.angle + dadaDe(z).gir; }, set angle(v) { dadaDe(z).gir = v - z.angle; },
      });
    }
    return objectesText.get(z);
  }
  const limitaEscala = (o, v) => (o.z ? clamp(v, ESCALA_TEXT.min, ESCALA_TEXT.max) : clamp(v, o.base * 0.1, o.base * 8));
  const esVeu = z => !!(dadaDe(z).text.trim() || z.exemple);
  function objecteSel() {
    if (estat.pas === PAS.adhesius) return estat.adhesius.includes(estat.adhesiuSel) ? estat.adhesiuSel : null;
    if (estat.pas !== PAS.textos || !estat.p) return null;
    const z = estat.p.textos.find(q => q.etiqueta === estat.textSel);
    return z && esVeu(z) ? objecteText(z) : null;
  }
  // Text sota el punt p (només els que tenen text o exemple). Si se'n solapen dos, guanya el seleccionat.
  function textSota(p) {
    if (!estat.p) return null;
    const sota = [...estat.p.textos].reverse().filter(z => {
      const e = efectiva(z), l = local(e, p);
      return esVeu(z) && Math.abs(l.x) <= e.amplada / 2 && Math.abs(l.y) <= e.alcada / 2;
    });
    const z = sota.find(q => q.etiqueta === estat.textSel) || sota[0];
    return z ? objecteText(z) : null;
  }
  const objecteSota = p => (estat.pas === PAS.textos ? textSota(p) : adhesiuSota(p));
  function selecciona(o) {
    if (estat.pas === PAS.textos) seleccionaText(o ? o.z.etiqueta : null);
    else { estat.adhesiuSel = o; panellPassos(); pinta(); }
  }
  // El panell no es refà (es perdria el cursor del camp que s'està escrivint): només es marca la targeta
  function seleccionaText(etiqueta) {
    if (estat.textSel === etiqueta) return;
    estat.textSel = etiqueta;
    panell.querySelectorAll('.cr-text[data-text]').forEach(t => t.classList.toggle('seleccionat', t.dataset.text === etiqueta));
    pinta();
  }
  // Tiradors de l'objecte seleccionat: cantonada = mida, rodona de dalt = gir
  function tirador(a, p) {
    const l = local(a, p), hw = a.w * a.escala / 2, hh = a.h * a.escala / 2, radi = 18 * escalaVista();
    if (Math.hypot(l.x - hw, l.y - hh) < radi) return 'mida';
    if (Math.hypot(l.x, l.y + hh + distanciaGir()) < radi) return 'gira';
    return null;
  }
  function dibuixaMarc(c, a) {
    const esc = escalaVista(), hw = a.w * a.escala / 2, hh = a.h * a.escala / 2, d = distanciaGir();
    c.save();
    c.translate(a.x, a.y);
    c.rotate(rad(a.angle));
    c.lineWidth = 4.5 * esc;
    c.strokeStyle = 'rgba(0,0,0,.4)';
    c.strokeRect(-hw, -hh, hw * 2, hh * 2);
    c.lineWidth = 2.5 * esc;
    c.strokeStyle = '#FD6F02';
    c.setLineDash([10 * esc, 6 * esc]);
    c.strokeRect(-hw, -hh, hw * 2, hh * 2);
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(0, -hh);
    c.lineTo(0, -hh - d);
    c.stroke();
    for (const [x, y] of [[hw, hh], [0, -hh - d]]) {
      c.beginPath();
      c.arc(x, y, 10 * esc, 0, Math.PI * 2);
      c.fillStyle = '#FD6F02';
      c.fill();
      c.strokeStyle = '#FFFFFF';
      c.stroke();
    }
    c.restore();
  }
  let controlsAdhesiu = null;
  function actualitzaControlsAdhesiu() {
    const a = controlsAdhesiu && controlsAdhesiu.a;
    if (!a || !controlsAdhesiu.mida.isConnected) return;
    controlsAdhesiu.mida.posa(Math.round(a.escala / a.base * 100));
    controlsAdhesiu.gir.posa(normalitzaAngle(a.angle));
  }
  const controlsText = {};   // per etiqueta: { mida, gir }
  function actualitzaControlsText(o) {
    const c = controlsText[o.z.etiqueta];
    if (!c || !c.mida.isConnected) return;
    c.mida.posa(Math.round(o.escala * 100));
    c.gir.posa(normalitzaAngle(o.angle));
  }
  // Algun objecte (foto, adhesiu o text) s'ha mogut
  function tocat(o) {
    if (o === estat.foto) { fotoTocada(); return; }
    estat.brut = true;
    if (o.z) actualitzaControlsText(o); else actualitzaControlsAdhesiu();
    pinta();
  }
  function escalaObjecte(o, p, k) {
    if (o === estat.foto) { zoomA(p, k); return; }
    const nova = limitaEscala(o, o.escala * k);
    k = nova / o.escala;
    o.x = p.x + (o.x - p.x) * k;
    o.y = p.y + (o.y - p.y) * k;
    o.escala = nova;
    tocat(o);
  }
  // Passos Textos i Adhesius: què fa un clic/toc a la vista prèvia
  let arrosTirador = null;
  function objectesPrem(e) {
    if (arrosTirador) return;   // ja s'està fent servir un tirador: un altre dit no fa res
    const p = puntDe(e);
    // Segon dit mentre se'n mou un: pessic (mida i gir)
    if (gest.punters.size) {
      canvas.setPointerCapture(e.pointerId);
      gest.punters.set(e.pointerId, p);
      iniciGest();
      return;
    }
    const sel = objecteSel(), mode = sel && tirador(sel, p);
    if (mode) {
      canvas.setPointerCapture(e.pointerId);
      arrosTirador = { id: e.pointerId, mode, a: sel, a0: { x: sel.x, y: sel.y, escala: sel.escala, angle: sel.angle }, inici: p };
      return;
    }
    const a = objecteSota(p);
    if (!a) {
      if (sel) selecciona(null);
      return;
    }
    if (a !== sel) selecciona(a);
    canvas.setPointerCapture(e.pointerId);
    gest.punters.set(e.pointerId, p);
    gest.objecte = a;
    canvas.classList.add('arrossegant');
    iniciGest();
    pinta();
  }
  function tiradorMou(e) {
    if (!arrosTirador || e.pointerId !== arrosTirador.id) return false;
    const { a, a0, inici, mode } = arrosTirador, p = puntDe(e);
    if (mode === 'mida') {
      const k = Math.hypot(p.x - a0.x, p.y - a0.y) / Math.max(1, Math.hypot(inici.x - a0.x, inici.y - a0.y));
      a.escala = limitaEscala(a, a0.escala * k);
    } else {
      let g = a0.angle + (Math.atan2(p.y - a0.y, p.x - a0.x) - Math.atan2(inici.y - a0.y, inici.x - a0.x)) * 180 / Math.PI;
      g = normalitzaAngle(g);
      a.angle = Math.abs(g) <= 2 ? 0 : g;
    }
    tocat(a);
    return true;
  }

  /* ---------- Gestos sobre la vista prèvia (moure, zoom, girar) ---------- */
  const gest = { punters: new Map(), inici: null, objecte: null, transparent: false, temporitzador: 0 };   // objecte: la foto, un adhesiu o un text
  function puntDe(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function iniciGest() {
    const o = gest.objecte;
    gest.inici = { obj: { x: o.x, y: o.y, escala: o.escala, angle: o.angle }, punts: [...gest.punters.values()].map(p => ({ ...p })) };
  }
  function transparentaUnMoment() {
    gest.transparent = true;
    clearTimeout(gest.temporitzador);
    gest.temporitzador = setTimeout(() => { if (!gest.punters.size) { gest.transparent = false; pinta(); } }, 500);
  }
  function fotoTocada() {
    estat.foto.tocada = true;
    estat.brut = true;
    actualitzaControlsFoto();
    pinta();
  }
  function zoomA(p, k) {
    const f = estat.foto, c = cobertura(f);
    const nova = clamp(f.escala * k, c * 0.2, c * 6);
    k = nova / f.escala;
    f.x = p.x + (f.x - p.x) * k;
    f.y = p.y + (f.y - p.y) * k;
    f.escala = nova;
    fotoTocada();
  }

  // En canviar de pas, el que s'estava movent es deixa anar (amb un altre dit a la pantalla, per exemple)
  function aturaGestos() {
    gest.punters.clear();
    gest.objecte = null;
    gest.transparent = false;
    arrosTirador = null;
    textActiu = null;
    canvas.style.cursor = '';
    canvas.classList.remove('arrossegant');
  }
  const editaObjectes = () => estat.pas === PAS.textos || estat.pas === PAS.adhesius;
  // La foto només es pot pujar o canviar al seu pas
  function fotoDeFora(fitxer) {
    if (DISSENY || estat.pas === PAS.foto) carregaFoto(fitxer);
    else avisa('La foto només es pot posar o canviar al pas 2 (Foto).');
  }

  function connectaGestos() {
    canvas.addEventListener('pointerdown', e => {
      if (DISSENY) { dissenyPrem(e); return; }
      if (e.button > 0) return;
      if (editaObjectes()) { e.preventDefault(); objectesPrem(e); return; }
      if (estat.pas !== PAS.foto || !estat.foto) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      gest.punters.set(e.pointerId, puntDe(e));
      gest.objecte = estat.foto;
      gest.transparent = true;
      canvas.classList.add('arrossegant');
      iniciGest();
      pinta();
    });
    canvas.addEventListener('pointermove', e => {
      if (DISSENY) { dissenyMou(e); return; }
      if (tiradorMou(e)) return;
      if (editaObjectes() && !gest.punters.size && e.pointerType === 'mouse') {
        const p = puntDe(e), sel = objecteSel(), t = sel && tirador(sel, p), o = objecteSota(p);
        canvas.style.cursor = t === 'mida' ? 'nwse-resize' : t === 'gira' ? 'alias' : o ? 'move' : 'default';
        const actiu = o && o.z ? o.z.etiqueta : null;
        if (actiu !== textActiu) { textActiu = actiu; pinta(); }
      }
      if (!gest.punters.has(e.pointerId)) return;
      gest.punters.set(e.pointerId, puntDe(e));
      const s = gest.inici, ps = [...gest.punters.values()], f = gest.objecte;
      if (ps.length === 1) {
        f.x = s.obj.x + ps[0].x - s.punts[0].x;
        f.y = s.obj.y + ps[0].y - s.punts[0].y;
      } else {
        // Dos dits: el punt que hi havia sota el mig dels dits el segueix (zoom + gir + moure)
        const [a0, b0] = s.punts, [a, b] = ps;
        const k = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, Math.hypot(b0.x - a0.x, b0.y - a0.y));
        const gir = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x);
        const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const vx = s.obj.x - m0.x, vy = s.obj.y - m0.y, cos = Math.cos(gir), sin = Math.sin(gir);
        f.x = m.x + k * (vx * cos - vy * sin);
        f.y = m.y + k * (vx * sin + vy * cos);
        f.escala = s.obj.escala * k;
        f.angle = s.obj.angle + gir * 180 / Math.PI;
      }
      tocat(f);
    });
    const deixa = e => {
      if (DISSENY) { dissenyDeixa(e); return; }
      if (arrosTirador && e.pointerId === arrosTirador.id) { arrosTirador = null; return; }
      if (!gest.punters.delete(e.pointerId)) return;
      if (gest.punters.size) iniciGest();
      else { gest.transparent = false; gest.objecte = null; canvas.classList.remove('arrossegant'); pinta(); }
    };
    canvas.addEventListener('pointerup', deixa);
    canvas.addEventListener('pointercancel', deixa);
    canvas.addEventListener('pointerleave', () => {
      if (!DISSENY && textActiu) { textActiu = null; canvas.style.cursor = ''; pinta(); }
    });
    canvas.addEventListener('wheel', e => {
      if (DISSENY) return;
      const p = puntDe(e), k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      // Als textos, només el seleccionat; a la resta de llocs, la roda mou la pàgina
      const a = estat.pas === PAS.adhesius ? adhesiuSota(p) : estat.pas === PAS.textos && objecteSel() === textSota(p) && objecteSel();
      if (a) { e.preventDefault(); escalaObjecte(a, p, k); return; }
      if (!estat.foto || estat.pas !== PAS.foto) return;
      e.preventDefault();
      transparentaUnMoment();
      zoomA(p, k);
    }, { passive: false });
    canvas.addEventListener('keydown', e => {
      if (DISSENY) return;
      const sel = objecteSel();
      if (sel && !sel.z && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); treuAdhesiu(sel); return; }
      const f = sel || (estat.pas === PAS.foto && estat.foto);
      if (!f) return;
      const pas = e.shiftKey ? 50 : 10;
      const accions = {
        ArrowLeft: () => { f.x -= pas; }, ArrowRight: () => { f.x += pas; },
        ArrowUp: () => { f.y -= pas; }, ArrowDown: () => { f.y += pas; },
        '+': () => escalaObjecte(f, { x: f.x, y: f.y }, 1.05), '-': () => escalaObjecte(f, { x: f.x, y: f.y }, 1 / 1.05),
      };
      if (!accions[e.key]) return;
      e.preventDefault();
      accions[e.key]();
      tocat(f);
    });

    // Les imatges de la mateixa pàgina (adhesius, miniatures, logo) no es poden arrossegar com a fitxers:
    // el navegador les donaria com una foto nova
    document.addEventListener('dragstart', e => { if (e.target.nodeName === 'IMG') e.preventDefault(); });
    // Arrossegar una foto a qualsevol lloc de la pàgina, o enganxar-la (Ctrl+V)
    document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
    document.addEventListener('drop', e => {
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      e.preventDefault();
      fotoDeFora(f);
    });
    document.addEventListener('paste', e => {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/'));
      if (!item) return;
      e.preventDefault();
      fotoDeFora(item.getAsFile());
    });
  }

  /* ---------- Desfés i refés ----------
     Cada canvi és una còpia de l'estat. No cal avisar de cada canvi: quan la imatge es deixa de
     repintar una estona, es compara amb l'última còpia. Així un arrossegament, o una paraula
     escrita de cop, és un sol canvi. */
  const HISTORIAL_MAX = 60, ESPERA_REGISTRE = 400;
  const historial = { passat: [], present: null, futur: [], temporitzador: 0, desfes: null, refes: null };
  const copiaFoto = f => f && { ...f, ajustos: { ...f.ajustos } };
  const copiaTextos = t => Object.fromEntries(Object.entries(t).map(([k, d]) => [k, { ...d }]));
  const numFoto = new WeakMap();
  let fotosVistes = 0;
  function captura() {
    const f = estat.foto, buida = JSON.stringify(dadaBuida());
    if (f && !numFoto.has(f.original)) numFoto.set(f.original, ++fotosVistes);
    return {
      pas: estat.pas,   // pas on s'ha fet el canvi
      p: estat.p, foto: copiaFoto(f), textos: copiaTextos(estat.textos),
      adhesius: estat.adhesius.map(a => ({ ...a })), sel: estat.adhesius.indexOf(estat.adhesiuSel),
      // Per saber si ha canviat res (els camps de text que no s'han tocat no compten)
      clau: JSON.stringify([
        estat.p && estat.p.imatge,
        f && [numFoto.get(f.original), f.x, f.y, f.escala, f.angle, f.mirall, f.ajustos],
        Object.entries(estat.textos).filter(([, d]) => JSON.stringify(d) !== buida).sort(([a], [b]) => (a < b ? -1 : 1)),
        estat.adhesius.map(a => [a.src, a.x, a.y, a.escala, a.angle, a.mirall]),
      ]),
    };
  }
  function programaRegistre() {
    if (!historial.present) return;   // mode disseny, o encara s'està carregant
    clearTimeout(historial.temporitzador);
    historial.temporitzador = setTimeout(() => {
      if (gest.punters.size || arrosTirador) programaRegistre();   // encara s'està movent
      else registra();
    }, ESPERA_REGISTRE);
  }
  function registra() {
    if (!historial.present) return;
    clearTimeout(historial.temporitzador);
    const ara = captura();
    if (ara.clau === historial.present.clau) return;
    historial.passat.push(historial.present);
    if (historial.passat.length > HISTORIAL_MAX) historial.passat.shift();
    historial.present = ara;
    historial.futur = [];
    actualitzaHistorial();
  }
  function actualitzaHistorial() {
    historial.desfes.disabled = !historial.passat.length;
    historial.refes.disabled = !historial.futur.length;
  }
  function desfes() {
    registra();   // el que s'acaba de fer també compta
    if (!historial.passat.length) return;
    const { pas } = historial.present;
    historial.futur.push(historial.present);
    historial.present = historial.passat.pop();
    restaura(historial.present, pas);
  }
  function refes() {
    registra();
    if (!historial.futur.length) return;
    historial.passat.push(historial.present);
    historial.present = historial.futur.pop();
    restaura(historial.present, historial.present.pas);
  }
  // Torna a l'estat s i va al pas on s'havia fet el canvi, perquè es vegi i es pugui tocar
  async function restaura(s, pas) {
    const camp = document.activeElement && document.activeElement.matches('textarea') && document.activeElement.closest('[data-text]');
    const etiqueta = camp && camp.dataset.text, abans = estat.foto;
    aturaGestos();
    estat.pas = s.p ? pas : PAS.plantilla;
    estat.p = s.p;
    estat.foto = copiaFoto(s.foto);
    estat.textos = copiaTextos(s.textos);
    estat.adhesius = s.adhesius.map(a => ({ ...a }));
    estat.adhesiuSel = estat.adhesius[s.sel] || null;
    estat.categoria = s.p ? s.p.categoria : estat.categoria;
    estat.brut = true;
    const f = estat.foto;
    if (f) {
      // La imatge filtrada es reaprofita si els ajustos són els mateixos; si no, es torna a calcular
      const igual = abans && abans.original === f.original && JSON.stringify(abans.ajustos) === JSON.stringify(f.ajustos);
      f.filtrada = igual ? abans.filtrada : f.original;
      if (!igual) aplicaFiltres();
    }
    canvas.classList.toggle('sense-foto', !f);
    actualitzaHistorial();
    if (s.p) {
      const r = await preparaPlantilla(s.p).catch(() => null);
      if (estat.p !== s.p) return;
      if (r) { estat.img = r.img; estat.zonaFoto = r.zona; }
    } else treuPlantilla();
    panellPassos();
    const area = etiqueta && [...panell.querySelectorAll('[data-text]')].find(t => t.dataset.text === etiqueta);
    if (area) $('textarea', area).focus({ preventScroll: true });
    pinta();
  }
  function iniciaHistorial() {
    historial.present = captura();
    actualitzaHistorial();
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      e.preventDefault();   // també als camps de text: el desfer del navegador no sap res dels altres canvis
      if (k === 'y' || e.shiftKey) refes(); else desfes();
    });
  }

  /* ---------- Estructura de la pàgina ---------- */
  function muntaEditor() {
    canvas = h('canvas', { class: 'cr-llenc sense-foto', width: W, height: H, tabindex: '0', 'aria-label': 'Vista prèvia de la publicació (1080 × 1440)' });
    ctx = canvas.getContext('2d');
    pista = h('p', { class: 'cr-pista' });
    panell = h('div', { class: 'cr-panell' });
    let botons = null;
    if (!DISSENY) {
      historial.desfes = h('button', { type: 'button', class: 'cr-boto-petit', title: 'Desfés (Ctrl+Z)', disabled: true, onclick: desfes }, '↶ Desfés');
      historial.refes = h('button', { type: 'button', class: 'cr-boto-petit', title: 'Refés (Ctrl+Y)', disabled: true, onclick: refes }, '↷ Refés');
      botons = h('div', { class: 'cr-historial' }, historial.desfes, historial.refes);
    }
    app.replaceChildren(h('div', { class: 'cr-editor' }, h('div', { class: 'cr-vista' }, canvas, botons || '', pista), panell));
    connectaGestos();
    if (document.fonts) document.fonts.addEventListener('loadingdone', () => { cacheMaquetes.clear(); pinta(); });
    window.addEventListener('resize', pinta);
  }
  const repintaPanell = () => (DISSENY ? panellDisseny() : panellPassos());

  let avisTemporitzador = 0;
  function avisa(text) {
    if (!pista) { alert(text); return; }
    pista.textContent = text;
    pista.className = 'cr-pista cr-error';
    clearTimeout(avisTemporitzador);
    avisTemporitzador = setTimeout(posaPista, 8000);
  }
  function posaPista() {
    if (!pista) return;
    pista.className = 'cr-pista';
    pista.textContent = DISSENY
      ? 'Arrossega un requadre per moure\'l. Cantonada taronja: mida. Rodona de dalt: gir.'
      : {
        [PAS.plantilla]: estat.p ? 'La foto, els textos i els adhesius es canvien als passos següents.' : 'Tria una plantilla per començar.',
        [PAS.foto]: estat.foto
          ? 'Arrossega la foto per moure-la. Roda del ratolí: zoom. Al mòbil, dos dits per fer zoom i girar.'
          : 'La part blava fosca és on anirà la foto.',
        [PAS.textos]: 'Toca un text i arrossega\'l per moure\'l. Cantonada taronja: mida. Rodona de dalt: gir. Al mòbil, també amb dos dits.',
        [PAS.adhesius]: 'Arrossega un adhesiu per moure\'l. Roda del ratolí: mida. Tecla Supr: el treu.',
        [PAS.descarrega]: 'Per canviar alguna cosa, torna enrere fins al seu pas.',
      }[estat.pas];
  }

  function mostraError(e) {
    console.error(e);
    app.replaceChildren(h('div', { class: 'cr-porta' }, h('h2', {}, 'Alguna cosa ha fallat'),
      h('p', { class: 'cr-error' }, e.message || String(e)), h('p', {}, 'Torna a carregar la pàgina. Si continua passant, avisa qui porta la web.')));
  }

  /* ---------- Entrada amb contrasenya ---------- */
  async function hashDe(contrasenya, { sal, iteracions }) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Cal obrir la pàgina amb https://');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(contrasenya), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: deB64(sal), iterations: iteracions, hash: 'SHA-256' }, base, 256);
    return aB64(new Uint8Array(bits));
  }
  async function comprovaAcces() {
    let clau = null;
    try {
      const r = await fetch(FITXER_CLAU, { cache: 'no-cache' });
      if (r.ok) clau = await r.json();
    } catch { /* sense fitxer: obert */ }
    if (!clau || !clau.hash) return;
    if (localStorage.getItem(CLAU_ACCES) === clau.hash) return;
    await new Promise(resol => {
      const camp = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Contrasenya', 'aria-label': 'Contrasenya', required: true });
      const boto = h('button', { type: 'submit', class: 'boto boto-primari' }, 'Entra');
      const error = h('p', { class: 'cr-error', hidden: true });
      const form = h('form', {
        onsubmit: async e => {
          e.preventDefault();
          boto.disabled = true;
          try {
            if (await hashDe(camp.value, clau) === clau.hash) { localStorage.setItem(CLAU_ACCES, clau.hash); resol(); return; }
            error.textContent = 'Contrasenya incorrecta.';
          } catch (err) { error.textContent = err.message; }
          error.hidden = false;
          boto.disabled = false;
          camp.select();
        },
      }, camp, boto);
      app.replaceChildren(h('div', { class: 'cr-porta' }, h('h2', {}, 'Creador de publicacions'),
        h('p', {}, "Eina del club per fer les imatges d'Instagram. Escriu la contrasenya (la demana la junta)."), form, error));
      camp.focus();
    });
  }

  /* =====================================================================
     MODE NORMAL: cinc passos
     ===================================================================== */
  // Es va d'un pas al del costat (endavant o enrere), i sense plantilla no es passa del primer
  const potAnar = n => Math.abs(n - estat.pas) <= 1 && (n === PAS.plantilla || !!estat.p);
  function vesA(n) {
    registra();   // el que s'ha fet en aquest pas hi queda apuntat
    estat.pas = clamp(n, 1, PASSOS.length);
    aturaGestos();
    panellPassos();
    pinta();
    if (window.matchMedia('(max-width: 980px)').matches) panell.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function panellPassos() {
    const cap = h('ol', { class: 'cr-passos' }, PASSOS.map((nom, i) => h('li', {},
      h('button', { type: 'button', 'data-pas': i + 1, 'aria-current': estat.pas === i + 1 ? 'step' : null, onclick: () => vesA(i + 1) }, h('span', {}, i + 1), nom))));
    const cos = [pas1, pas2, pas3, pasAdhesius, pas4][estat.pas - 1]();
    const navega = h('div', { class: 'cr-navega' },
      estat.pas > 1 ? h('button', { type: 'button', class: 'boto boto-secundari', onclick: () => vesA(estat.pas - 1) }, '← Enrere') : h('span'),
      estat.pas < PASSOS.length ? h('button', { type: 'button', class: 'boto boto-primari', 'data-pas': estat.pas + 1, onclick: () => vesA(estat.pas + 1) }, 'Següent →') : null);
    panell.replaceChildren(cap, ...[cos].flat(Infinity).filter(Boolean), navega);
    // Als passos sense res per tocar a la vista prèvia, el dit hi mou la pàgina
    canvas.classList.toggle('bloquejat', estat.pas === PAS.plantilla || estat.pas === PAS.descarrega);
    actualitzaNavegacio();
    posaPista();
  }
  function actualitzaNavegacio() {
    panell.querySelectorAll('button[data-pas]').forEach(b => { b.disabled = !potAnar(+b.dataset.pas); });
  }

  function targetaPlantilla(p, accio) {
    const img = h('img', { src: CARPETA_MINIS + nomFitxer(p.imatge).replace(/\.\w+$/, '') + '.webp', alt: '', loading: 'lazy', width: '360', height: '480' });
    img.addEventListener('error', () => { img.src = ruta(p.imatge); }, { once: true });   // plantilla nova sense miniatura encara
    return h('button', { type: 'button', class: 'cr-plantilla', 'aria-pressed': String(estat.p === p), onclick: accio },
      img, h('b', {}, p.nom), p.descripcio ? h('small', {}, p.descripcio) : null,
      p.activa ? null : h('small', { class: 'cr-inactiva' }, 'Desactivada'));
  }

  function pas1() {
    if (!estat.plantilles.length) return [h('h2', {}, 'Tria la plantilla'), h('p', { class: 'cr-error' }, 'No hi ha cap plantilla activa.')];
    const categories = [...new Set(estat.plantilles.map(p => p.categoria))];
    if (!categories.includes(estat.categoria)) estat.categoria = estat.p ? estat.p.categoria : categories[0];
    const graella = h('div', { class: 'cr-plantilles' });
    const pestanyes = h('div', { class: 'cr-zones', role: 'group', 'aria-label': 'Tipus de publicació' }, categories.map(c => h('button', {
      type: 'button', class: 'cr-boto-petit', 'data-categoria': c, onclick: () => { estat.categoria = c; omple(); },
    }, nomCategoriaPlantilla(c))));
    const omple = () => {
      pestanyes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.categoria === estat.categoria)));
      const visibles = estat.plantilles.filter(p => p.categoria === estat.categoria);
      graella.replaceChildren(...visibles.map(p => targetaPlantilla(p, () => {
        triaPlantilla(p);
        actualitzaNavegacio();
        posaPista();
        graella.querySelectorAll('.cr-plantilla').forEach((b, i) => b.setAttribute('aria-pressed', String(visibles[i] === p)));
      })));
      graella.scrollTop = 0;
    };
    omple();
    return [h('h2', {}, 'Tria la plantilla'), h('p', { class: 'cr-ajuda' }, 'Què vols publicar? Cal triar-ne una per continuar. Si més endavant tornes aquí per canviar-la, la foto, els textos i els adhesius es mantenen.'), pestanyes, graella];
  }

  function caixaPujada(petita) {
    const input = h('input', { type: 'file', accept: 'image/*' });
    input.addEventListener('change', () => { carregaFoto(input.files[0]); input.value = ''; });
    const caixa = h('label', { class: 'cr-pujar' + (petita ? ' petit' : '') }, input,
      petita ? '📷 Canvia la foto' : [h('span', { style: 'font-size:2.2rem' }, '📷'), 'Tria una foto', h('small', {}, "o arrossega-la aquí, o enganxa-la amb Ctrl+V. JPG, PNG o WebP.")]);
    caixa.addEventListener('dragenter', () => caixa.classList.add('sobre'));
    caixa.addEventListener('dragleave', () => caixa.classList.remove('sobre'));
    caixa.addEventListener('drop', () => caixa.classList.remove('sobre'));
    return caixa;
  }

  function control(etiqueta, { min, max, pas = 1, valor, format = v => v, canvi }) {
    const sortida = h('output', {}, format(valor));
    const r = h('input', { type: 'range', min, max, step: pas, value: valor });
    r.addEventListener('input', () => { sortida.textContent = format(+r.value); canvi(+r.value); });
    const camp = h('label', { class: 'cr-camp' }, h('span', {}, etiqueta, sortida), r);
    camp.posa = v => { r.value = v; sortida.textContent = format(+r.value); };
    return camp;
  }

  let controlsFoto = null;
  function actualitzaControlsFoto() {
    const f = estat.foto;
    if (!controlsFoto || !f || !controlsFoto.zoom.isConnected) return;
    controlsFoto.zoom.posa(Math.round(f.escala / cobertura(f) * 100));
    controlsFoto.gir.posa(Math.round(((f.angle % 360) + 540) % 360 - 180));
  }

  function pas2() {
    const f = estat.foto;
    if (!f) return [h('h2', {}, 'Puja la foto'), caixaPujada(false),
      h('p', { class: 'cr-ajuda', style: 'margin-top:12px' }, "La foto queda sota la plantilla. Després la podràs moure, ampliar, girar i ajustar-ne la llum i el color.")];

    const ajust = (clau, etiqueta) => control(etiqueta, {
      min: -100, max: 100, valor: f.ajustos[clau], format: v => (v > 0 ? '+' : '') + v,
      canvi: v => { f.ajustos[clau] = v; estat.brut = true; programaFiltres(); },
    });
    const zoom = control('Zoom', {
      min: 20, max: 600, valor: Math.round(f.escala / cobertura(f) * 100), format: v => v + ' %',
      canvi: v => { f.escala = cobertura(f) * v / 100; fotoTocada(); },
    });
    const gir = control('Gir', {
      min: -180, max: 180, valor: Math.round(f.angle), format: v => v + '°',
      canvi: v => { f.angle = v; fotoTocada(); },
    });
    controlsFoto = { zoom, gir };
    const ajustos = [ajust('brillantor', 'Brillantor'), ajust('contrast', 'Contrast'), ajust('saturacio', 'Saturació'), ajust('calidesa', 'Calidesa')];
    const boto = (text, accio) => h('button', { type: 'button', class: 'cr-boto-petit', onclick: accio }, text);
    return [
      h('h2', {}, 'Col·loca la foto'),
      h('p', { class: 'cr-ajuda' }, 'Arrossega-la a la vista prèvia per moure-la. Mentre la mous, la plantilla es fa transparent.'),
      caixaPujada(true),
      h('h3', {}, 'Posició'),
      zoom, gir,
      h('div', { class: 'cr-fila' },
        boto('↺ 90°', () => { f.angle -= 90; fotoTocada(); }),
        boto('↻ 90°', () => { f.angle += 90; fotoTocada(); }),
        boto('⇋ Mirall', () => { f.mirall = !f.mirall; fotoTocada(); }),
        boto('Centra-la', () => { ajustaFoto(); f.mirall = false; actualitzaControlsFoto(); pinta(); })),
      h('h3', {}, 'Llum i color'),
      ajustos,
      boto('Treu els ajustos', () => {
        f.ajustos = ajustosZero();
        ajustos.forEach(a => a.posa(0));
        aplicaFiltres();
        pinta();
      }),
    ];
  }

  const ajustosOberts = new Set();   // camps amb "Més ajustos" desplegat
  function pas3() {
    const p = estat.p;
    if (!p || !p.textos.length) return [h('h2', {}, 'Textos'), h('p', { class: 'cr-ajuda' }, 'Aquesta plantilla no té textos.')];
    let ultimCamp = null;
    const senseFocus = ev => ev.preventDefault();   // els botons no treuen el cursor del text
    const camps = p.textos.map(z => {
      const d = dadaDe(z);
      const valor = k => (d[k] != null ? d[k] : z[k]);
      const canvia = () => { estat.brut = true; pinta(); };
      const area = h('textarea', {
        rows: z.alcada >= 100 ? 2 : 1, 'aria-label': z.etiqueta, placeholder: z.exemple, value: d.text, spellcheck: 'true',
        oninput: () => { d.text = area.value; canvia(); },
        onfocus: () => { ultimCamp = area; },
      });
      ultimCamp = ultimCamp || area;

      // ✱ Destaca: posa (o treu) asteriscs al voltant del text seleccionat
      const destaca = h('button', {
        type: 'button', class: 'cr-boto-petit', title: 'Pinta el text seleccionat amb el color destacat', onpointerdown: senseFocus,
        onclick: () => {
          const a = area.selectionStart, b = area.selectionEnd, sel = area.value.slice(a, b);
          if (a === b) {
            area.setRangeText('**', a, b, 'end');
            area.selectionStart = area.selectionEnd = a + 1;
          } else if (/^\*[\s\S]*\*$/.test(sel)) area.setRangeText(sel.slice(1, -1), a, b, 'select');
          else {
            const [, abans, mig, despres] = sel.match(/^(\s*)([\s\S]*?)(\s*)$/);
            area.setRangeText(`${abans}*${mig}*${despres}`, a, b, 'select');
          }
          area.focus();
          area.dispatchEvent(new Event('input'));
        },
      }, '✱ Destaca');

      const lletra = h('select', {
        'aria-label': 'Tipus de lletra de ' + z.etiqueta,
        onchange: () => { d.tipografia = lletra.value === z.tipografia ? null : lletra.value; canvia(); },
      }, Object.keys(TIPOGRAFIES).map(nom => h('option', { value: nom }, nom + (nom === z.tipografia ? ' (plantilla)' : ''))));
      lletra.value = valor('tipografia');

      const color = (clau, etiqueta) => {
        const i = h('input', { type: 'color', list: 'cr-colors-club', value: valor(clau).toLowerCase(), 'aria-label': `${etiqueta} de ${z.etiqueta}`,
          oninput: () => { d[clau] = i.value.toUpperCase(); canvia(); } });
        return h('label', { class: 'cr-color' }, i, h('small', {}, etiqueta));
      };
      const ambContorn = h('input', { type: 'checkbox', checked: valor('contorn') !== '', 'aria-label': 'Contorn' });
      const colorContorn = h('input', { type: 'color', list: 'cr-colors-club', value: (valor('contorn') || z.contorn || '#FFFFFF').toLowerCase(), 'aria-label': `Color del contorn de ${z.etiqueta}` });
      ambContorn.addEventListener('change', () => { d.contorn = ambContorn.checked ? colorContorn.value.toUpperCase() : ''; canvia(); });
      colorContorn.addEventListener('input', () => { d.contorn = colorContorn.value.toUpperCase(); ambContorn.checked = true; canvia(); });

      const o = objecteText(z);
      const mida = control('Mida', { min: ESCALA_TEXT.min * 100, max: ESCALA_TEXT.max * 100, valor: Math.round(d.escala * 100), format: v => v + ' %', canvi: v => { o.escala = v / 100; canvia(); } });
      const gir = control('Gir', { min: -180, max: 180, valor: normalitzaAngle(o.angle), format: v => v + '°', canvi: v => { o.angle = v; canvia(); } });
      controlsText[z.etiqueta] = { mida, gir };

      const ajustos = h('details', { class: 'cr-mes', open: ajustosOberts.has(z.etiqueta) },
        h('summary', {}, 'Més ajustos: mida, gir, interlineat, contorn, posició'),
        mida, gir,
        control('Interlineat', { min: 50, max: 200, valor: valor('interlinia'), format: v => v + ' %', canvi: v => { d.interlinia = v; canvia(); } }),
        control('Gruix del contorn', { min: 0, max: 30, valor: valor('gruix'), canvi: v => { d.gruix = v; if (v && !ambContorn.checked) { ambContorn.checked = true; d.contorn = colorContorn.value.toUpperCase(); } canvia(); } }),
        h('p', { class: 'cr-ajuda' }, 'També pots moure el text, canviar-ne la mida i girar-lo directament a la vista prèvia.'),
        h('div', { class: 'cr-fila' },
          h('button', { type: 'button', class: 'cr-boto-petit', onclick: () => { d.dx = 0; d.dy = 0; d.gir = 0; tocat(o); } }, 'Torna\'l al seu lloc'),
          h('button', { type: 'button', class: 'cr-boto-petit', onclick: () => { Object.assign(d, dadaBuida(), { text: d.text }); canvia(); panellPassos(); } }, 'Treu tots els ajustos')));
      ajustos.addEventListener('toggle', () => { if (ajustos.open) ajustosOberts.add(z.etiqueta); else ajustosOberts.delete(z.etiqueta); });

      const tria = () => seleccionaText(z.etiqueta);
      return h('div', { class: 'cr-text' + (estat.textSel === z.etiqueta ? ' seleccionat' : ''), 'data-text': z.etiqueta, onfocusin: tria, onpointerdown: tria },
        h('label', { class: 'cr-etiqueta' }, z.etiqueta), window.Corrector ? Corrector.munta(area) : area,
        h('div', { class: 'cr-fila' }, destaca, lletra),
        h('div', { class: 'cr-fila cr-colors' }, color('color', 'Color'), color('color2', 'Destacat'),
          h('label', { class: 'cr-color' }, ambContorn, colorContorn, h('small', {}, 'Contorn'))),
        ajustos);
    });
    const insereix = e => {
      const t = ultimCamp;
      t.setRangeText(e, t.selectionStart, t.selectionEnd, 'end');
      t.dispatchEvent(new Event('input'));
      t.focus();
    };
    const barra = h('div', { class: 'cr-emojis' }, EMOJIS.map(e => h('button', {
      type: 'button', title: 'Afegeix ' + e, 'aria-label': 'Afegeix ' + e, onpointerdown: senseFocus, onclick: () => insereix(e),
    }, e)));
    return [
      h('h2', {}, 'Escriu els textos'),
      h('p', { class: 'cr-ajuda' }, 'Per pintar unes paraules de l\'altre color, posa-les entre *asteriscs* (o selecciona-les i prem «✱ Destaca»). Si el text no hi cap, la lletra es fa més petita sola; amb Retorn el parteixes en línies. Els camps buits no surten a la imatge.'),
      window.Corrector ? Corrector.selector() : null,
      h('datalist', { id: 'cr-colors-club' }, COLORS_CLUB.map(c => h('option', { value: c.toLowerCase() }))),
      camps,
      h('h3', {}, 'Emojis'),
      h('p', { class: 'cr-ajuda' }, "Toca'n un per afegir-lo on tens el cursor. A l'ordinador també pots obrir tots els emojis amb la tecla Windows + . (punt)."),
      barra,
    ];
  }

  function nomSortida() {
    const z = estat.p && estat.p.textos.find(z => (estat.textos[z.etiqueta] || {}).text);
    const titol = z ? estat.textos[z.etiqueta].text : '';
    const slug = titol.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(RE_EMOJI, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
    const d = new Date(), dd = n => String(n).padStart(2, '0');
    return `cnprat-${d.getFullYear()}${dd(d.getMonth() + 1)}${dd(d.getDate())}${slug ? '-' + slug : ''}.jpg`;
  }
  async function genera() {
    // Espera les lletres i els emojis que encara s'estan carregant
    if (document.fonts) await document.fonts.ready;
    await Promise.all([...emojis.values()].map(e => e.promesa));
    const c = h('canvas', { width: W, height: H });
    dibuixa(c.getContext('2d'), true);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
    return new File([blob], nomSortida(), { type: 'image/jpeg' });
  }

  function treuAdhesiu(a) {
    estat.adhesius = estat.adhesius.filter(x => x !== a);
    if (estat.adhesiuSel === a) estat.adhesiuSel = null;
    panellPassos();
    pinta();
  }
  function pasAdhesius() {
    const sel = estat.adhesius.includes(estat.adhesiuSel) ? estat.adhesiuSel : null;
    const boto = (text, accio, extra = {}) => h('button', { type: 'button', class: 'cr-boto-petit', onclick: accio, ...extra }, text);
    const parts = [
      h('h2', {}, 'Afegeix adhesius'),
      h('p', { class: 'cr-ajuda' }, "Opcional. Toca un adhesiu (o arrossega'l amb el ratolí fins a la imatge) per posar-lo. Un cop posat, arrossega'l per moure'l. Cantonada taronja: mida. Rodona de dalt: gir. Al mòbil, també amb dos dits. Queden per sota dels textos."),
    ];
    if (sel) {
      const i = estat.adhesius.indexOf(sel), n = estat.adhesius.length;
      const mida = control('Mida', { min: 10, max: 800, valor: Math.round(sel.escala / sel.base * 100), format: v => v + ' %', canvi: v => { sel.escala = sel.base * v / 100; tocat(sel); } });
      const gir = control('Gir', { min: -180, max: 180, valor: normalitzaAngle(sel.angle), format: v => v + '°', canvi: v => { sel.angle = v; tocat(sel); } });
      controlsAdhesiu = { a: sel, mida, gir };
      const mou = d => { estat.adhesius.splice(i, 1); estat.adhesius.splice(i + d, 0, sel); panellPassos(); pinta(); };
      parts.push(h('div', { class: 'cr-text' },
        h('span', { class: 'cr-etiqueta' }, 'Adhesiu seleccionat'),
        mida, gir,
        h('div', { class: 'cr-fila', style: 'margin-bottom:10px' },
          boto('⇋ Mirall', () => { sel.mirall = !sel.mirall; tocat(sel); }),
          boto('Duplica', () => {
            const copia = { ...sel, x: sel.x + 40, y: sel.y + 40 };
            estat.adhesius.splice(i + 1, 0, copia);
            estat.adhesiuSel = copia;
            panellPassos();
            pinta();
          }),
          boto('Al davant', () => mou(1), { disabled: i === n - 1 }),
          boto('Al darrere', () => mou(-1), { disabled: i === 0 }),
          boto('Treu-lo', () => treuAdhesiu(sel), { class: 'cr-boto-petit perill' }))));
    } else if (estat.adhesius.length) {
      parts.push(h('p', { class: 'cr-ajuda' }, "Toca un adhesiu de la imatge per seleccionar-lo i canviar-lo."));
    }
    const grups = new Map();
    for (const a of estat.cataleg) {
      const c = a.categoria || 'altres';
      if (!grups.has(c)) grups.set(c, []);
      grups.get(c).push(a);
    }
    for (const [categoria, llista] of grups) {
      parts.push(h('h3', {}, nomCategoria(categoria)), h('div', { class: 'cr-adhesius' }, llista.map(a => {
        const img = h('img', { src: CARPETA_MINIS_ADHESIUS + nomFitxer(a.imatge).replace(/\.\w+$/, '') + '.webp', alt: '', loading: 'lazy' });
        img.addEventListener('error', () => { img.src = ruta(a.imatge); }, { once: true });
        return botoAdhesiu({ class: 'cr-adhesiu', title: a.nom, 'aria-label': 'Afegeix ' + a.nom },
          lloc => afegeixAdhesiu(ruta(a.imatge), categoria === 'efectes' ? 760 : 460, lloc), img);
      })));
    }
    if (!estat.cataleg.length) parts.push(h('p', { class: 'cr-ajuda' }, "Encara no hi ha adhesius. Es pugen a Pages CMS → Media → Adhesius."));
    parts.push(h('h3', {}, 'Emojis grans'), h('div', { class: 'cr-emojis' }, EMOJIS.map(e => botoAdhesiu(
      { title: 'Afegeix ' + e, 'aria-label': 'Afegeix ' + e }, lloc => afegeixEmojiAdhesiu(e, lloc), e))));
    return parts;
  }

  function pas4() {
    const estatDesa = h('p', { class: 'cr-estat' });
    const descarrega = h('button', {
      type: 'button', class: 'boto boto-primari', onclick: async () => {
        descarrega.disabled = true;
        try {
          const fitxer = await genera();
          const url = URL.createObjectURL(fitxer);
          const enllac = h('a', { href: url, download: fitxer.name, hidden: true });
          document.body.append(enllac);
          enllac.click();
          enllac.remove();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          estat.brut = false;
          estatDesa.className = 'cr-estat cr-ok';
          estatDesa.textContent = `Descarregada: ${fitxer.name}`;
        } catch (e) {
          estatDesa.className = 'cr-estat cr-error';
          estatDesa.textContent = "No s'ha pogut generar la imatge: " + e.message;
        }
        descarrega.disabled = false;
      },
    }, '⬇ Descarrega la imatge');

    let comparteix = null;
    const prova = new File([new Blob()], 'prova.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [prova] })) {
      comparteix = h('button', {
        type: 'button', class: 'boto boto-secundari', onclick: async () => {
          try {
            await navigator.share({ files: [await genera()] });
            estat.brut = false;
          } catch (e) {
            if (e.name !== 'AbortError') { estatDesa.className = 'cr-estat cr-error'; estatDesa.textContent = e.message; }
          }
        },
      }, '↗ Comparteix (Instagram…)');
    }
    const nova = h('button', {
      type: 'button', class: 'cr-boto-petit', onclick: () => {
        if (estat.brut && !confirm('Encara no has descarregat aquesta imatge. Vols començar-ne una altra igualment?')) return;
        treuPlantilla();
        estat.foto = null;
        estat.textos = {};
        estat.adhesius = [];
        estat.adhesiuSel = null;
        estat.textSel = null;
        estat.brut = false;
        canvas.classList.add('sense-foto');
        vesA(1);
      },
    }, 'Comença una publicació nova');

    return [
      h('h2', {}, 'Descarrega-la'),
      h('p', { class: 'cr-ajuda' }, "La vista prèvia és exactament la imatge final (1080 × 1440 píxels, JPG). Al mòbil, «Comparteix» l'envia directament a Instagram."),
      h('div', { class: 'cr-final' }, descarrega, comparteix, estatDesa),
      h('hr', { class: 'cr-separador' }),
      nova,
    ];
  }

  async function iniciaNormal() {
    await comprovaAcces();
    app.replaceChildren(h('p', { class: 'cr-carregant' }, 'Carregant les plantilles…'));
    const r = await fetch(FITXER_PLANTILLES, { cache: 'no-cache' });
    if (!r.ok) throw new Error("No s'han pogut carregar les plantilles (" + r.status + ')');
    estat.plantilles = ordenaPlantilles(((await r.json()).plantilles || []).map(normalitzaPlantilla).filter(p => p.activa && p.imatge));
    try {
      const ra = await fetch(FITXER_ADHESIUS, { cache: 'no-cache' });
      if (ra.ok) estat.cataleg = ((await ra.json()).adhesius || []).filter(a => a.imatge && a.actiu !== false);
    } catch { /* sense adhesius */ }
    muntaEditor();
    panellPassos();   // sense cap plantilla triada: l'ha de triar l'usuari
    iniciaHistorial();
    pinta();
    window.addEventListener('beforeunload', e => { if (estat.brut && estat.foto) { e.preventDefault(); e.returnValue = ''; } });
  }

  /* =====================================================================
     MODE DISSENY (creador.html?disseny)
     ===================================================================== */
  let token = null, sessio = null;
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
  async function llegeixFitxer(cami) {
    const d = await gh(`repos/${REPO}/contents/${cami}?ref=${BRANCA}`);
    return { text: textDeB64(d.content), sha: d.sha };
  }
  const escriuFitxer = (cami, text, sha, missatge) => gh(`repos/${REPO}/contents/${cami}`, {
    method: 'PUT', body: JSON.stringify({ message: missatge, content: textAB64(text), branch: BRANCA, ...(sha ? { sha } : {}) }) });

  function demanaToken(missatge) {
    return new Promise(resol => {
      const camp = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'Token de GitHub', 'aria-label': 'Token de GitHub', required: true });
      const passos = [
        `Entra a GitHub amb el teu compte i obre <a href="${URL_TOKEN}" target="_blank" rel="noopener">aquesta pàgina</a> (Fine-grained token).`,
        '<b>Token name</b>: per exemple «Web CN Prat». <b>Expiration</b>: el que vulguis (màxim 1 any).',
        '<b>Resource owner</b>: <b>cnprat</b>. <b>Repository access</b>: <i>Only select repositories</i> → <b>cnprat.github.io</b>.',
        '<b>Permissions</b> → <i>Add permissions</i> → <b>Contents</b> → <b>Read and write</b>.',
        "<b>Generate token</b>, copia el codi (comença per <code>github_pat_</code>) i enganxa'l aquí.",
      ];
      app.replaceChildren(h('div', { class: 'cr-porta' },
        h('h2', {}, 'Mode disseny'),
        h('p', {}, "Per canviar les zones de text de les plantilles cal un compte de GitHub amb permís per modificar la web. Enganxa-hi el teu token (només es guarda en aquest navegador). Si ja el vas posar al mode neteja de la galeria, serveix el mateix."),
        h('form', { onsubmit: e => { e.preventDefault(); resol(camp.value.trim()); } }, camp, h('button', { type: 'submit', class: 'boto boto-primari' }, 'Entra')),
        missatge ? h('p', { class: 'cr-error' }, missatge) : null,
        h('details', {}, h('summary', {}, 'Com es crea el token (només el primer cop)'), h('ol', { html: passos.map(p => `<li>${p}</li>`).join('') })),
        h('p', {}, h('a', { href: 'creador.html' }, '← Torna al creador'))));
      camp.focus();
    });
  }

  async function iniciaDisseny() {
    $('#etiqueta-mode').hidden = false;
    token = localStorage.getItem(CLAU_TOKEN);
    let error = null;
    for (;;) {
      if (!token) token = await demanaToken(error);
      app.replaceChildren(h('p', { class: 'cr-carregant' }, 'Connectant amb GitHub…'));
      try {
        const usuari = await gh('user');
        const repo = await gh(`repos/${REPO}`);
        if (!repo.permissions || !repo.permissions.push) {
          error = 'Aquest compte no té permís per modificar la web.';
          localStorage.removeItem(CLAU_TOKEN);
          token = null;
          continue;
        }
        sessio = { login: usuari.login };
        break;
      } catch (e) {
        error = e.status === 401 ? 'Aquest token no és vàlid o ha caducat.' : e.message;
        if (e.status === 401) localStorage.removeItem(CLAU_TOKEN);
        token = null;
      }
    }
    localStorage.setItem(CLAU_TOKEN, token);
    // Es llegeix de GitHub (i no de la web publicada) per veure els últims canvis desats
    const { text } = await llegeixFitxer(FITXER_PLANTILLES);
    estat.plantilles = ordenaPlantilles((JSON.parse(text).plantilles || []).map(normalitzaPlantilla).filter(p => p.imatge));
    muntaEditor();
    await triaPlantilla(estat.plantilles[0]);
    panellDisseny();
    window.addEventListener('beforeunload', e => { if (estat.modificades.size) { e.preventDefault(); e.returnValue = ''; } });
  }

  // Punt p en coordenades de la zona (origen al centre, sense gir)
  function local(z, p) {
    const dx = p.x - z.x, dy = p.y - z.y, a = -rad(z.angle), cos = Math.cos(a), sin = Math.sin(a);
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
  }
  const escalaVista = () => W / canvas.getBoundingClientRect().width;
  const distanciaGir = () => 44 * escalaVista();

  function dibuixaGuies(c) {
    const esc = escalaVista();
    estat.p.textos.forEach((z, i) => {
      const sel = i === estat.seleccio;
      c.save();
      c.translate(z.x, z.y);
      c.rotate(rad(z.angle));
      c.lineWidth = 5 * esc;
      c.strokeStyle = 'rgba(0,0,0,.45)';
      c.setLineDash([]);
      c.strokeRect(-z.amplada / 2, -z.alcada / 2, z.amplada, z.alcada);
      c.lineWidth = 2.5 * esc;
      c.strokeStyle = sel ? '#FD6F02' : '#FFFFFF';
      c.setLineDash(sel ? [] : [10 * esc, 7 * esc]);
      c.strokeRect(-z.amplada / 2, -z.alcada / 2, z.amplada, z.alcada);
      c.setLineDash([]);
      // Etiqueta
      c.font = `700 ${13 * esc}px Nunito, sans-serif`;
      const tw = c.measureText(z.etiqueta).width + 12 * esc;
      c.fillStyle = sel ? '#FD6F02' : 'rgba(0,36,92,.85)';
      c.fillRect(-z.amplada / 2, -z.alcada / 2 - 22 * esc, tw, 22 * esc);
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.fillText(z.etiqueta, -z.amplada / 2 + 6 * esc, -z.alcada / 2 - 11 * esc);
      if (sel) {
        const r = 9 * esc, d = distanciaGir();
        c.strokeStyle = '#FD6F02';
        c.lineWidth = 2.5 * esc;
        c.beginPath();
        c.moveTo(0, -z.alcada / 2);
        c.lineTo(0, -z.alcada / 2 - d);
        c.stroke();
        for (const [x, y] of [[z.amplada / 2, z.alcada / 2], [0, -z.alcada / 2 - d]]) {
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.fillStyle = '#FD6F02';
          c.fill();
          c.lineWidth = 2.5 * esc;
          c.strokeStyle = '#fff';
          c.stroke();
        }
      }
      c.restore();
    });
  }

  let arrossega = null;
  function quinaAccio(p) {
    const zones = estat.p ? estat.p.textos : [], radi = 16 * escalaVista();
    const zs = zones[estat.seleccio];
    if (zs) {
      const l = local(zs, p);
      if (Math.hypot(l.x - zs.amplada / 2, l.y - zs.alcada / 2) < radi) return { mode: 'mida', i: estat.seleccio };
      if (Math.hypot(l.x, l.y + zs.alcada / 2 + distanciaGir()) < radi) return { mode: 'gira', i: estat.seleccio };
    }
    // La seleccionada té preferència si se'n solapen dues
    const ordre = zones.map((_, i) => i).sort((a, b) => (a === estat.seleccio) - (b === estat.seleccio)).reverse();
    for (const i of ordre) {
      const l = local(zones[i], p);
      if (Math.abs(l.x) <= zones[i].amplada / 2 && Math.abs(l.y) <= zones[i].alcada / 2) return { mode: 'mou', i };
    }
    return null;
  }
  function dissenyPrem(e) {
    if (!estat.p || e.button > 0) return;
    const p = puntDe(e), accio = quinaAccio(p);
    if (!accio) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const z = estat.p.textos[accio.i];
    arrossega = { ...accio, id: e.pointerId, z, z0: { ...z }, inici: p };
    if (accio.i !== estat.seleccio) { estat.seleccio = accio.i; panellDisseny(); }
    pinta();
  }
  function dissenyMou(e) {
    const p = puntDe(e);
    if (!arrossega) {
      const a = quinaAccio(p);
      canvas.style.cursor = !a ? 'default' : a.mode === 'mida' ? 'nwse-resize' : a.mode === 'gira' ? 'alias' : 'move';
      return;
    }
    if (e.pointerId !== arrossega.id) return;
    const { z, z0, inici, mode } = arrossega;
    if (mode === 'mou') {
      z.x = Math.round(z0.x + p.x - inici.x);
      z.y = Math.round(z0.y + p.y - inici.y);
    } else if (mode === 'mida') {
      const l = local(z0, p);
      z.amplada = Math.max(40, Math.round(Math.abs(l.x) * 2));
      z.alcada = Math.max(20, Math.round(Math.abs(l.y) * 2));
    } else {
      let a = Math.round(Math.atan2(p.y - z.y, p.x - z.x) * 180 / Math.PI + 90);
      if (a > 180) a -= 360;
      z.angle = Math.abs(a) <= 2 ? 0 : a;
    }
    modifica();
    actualitzaFormZona();
  }
  function dissenyDeixa(e) {
    if (arrossega && e.pointerId === arrossega.id) arrossega = null;
  }

  let formZona = {}, botoDesa = null, estatDesa = null, triaPlantillaSelect = null;
  function modifica() {
    estat.modificades.add(estat.p.imatge);
    if (botoDesa) botoDesa.disabled = false;
    if (estatDesa) { estatDesa.className = 'cr-estat'; estatDesa.textContent = `Canvis sense desar a ${estat.modificades.size} plantilla${estat.modificades.size === 1 ? '' : 'es'}.`; }
    if (triaPlantillaSelect) [...triaPlantillaSelect.options].forEach((o, i) => { o.textContent = nomOpcio(estat.plantilles[i]); });
    pinta();
  }
  const nomOpcio = p => p.nom + (p.activa ? '' : ' (desactivada)') + (estat.modificades.has(p.imatge) ? ' •' : '');
  function actualitzaFormZona() {
    const z = estat.p && estat.p.textos[estat.seleccio];
    if (!z) return;
    for (const [clau, input] of Object.entries(formZona)) {
      if (document.activeElement === input) continue;
      if (input.type === 'checkbox') input.checked = z[clau];
      else input.value = z[clau];
    }
  }

  function panellDisseny() {
    const p = estat.p;
    if (!p) { panell.replaceChildren(h('p', { class: 'cr-error' }, 'No hi ha cap plantilla. Puja-les a Pages CMS → Plantilles d\'Instagram.')); return; }
    estat.seleccio = clamp(estat.seleccio, 0, Math.max(0, p.textos.length - 1));

    triaPlantillaSelect = h('select', {
      'aria-label': 'Plantilla',
      onchange: async () => { estat.seleccio = 0; await triaPlantilla(estat.plantilles[triaPlantillaSelect.selectedIndex]); panellDisseny(); },
    }, [...new Set(estat.plantilles.map(q => q.categoria))].map(c => h('optgroup', { label: nomCategoriaPlantilla(c) },
      estat.plantilles.filter(q => q.categoria === c).map(q => h('option', {}, nomOpcio(q))))));
    triaPlantillaSelect.selectedIndex = estat.plantilles.indexOf(p);

    const campText = (etiqueta, valor, canvi, area) => {
      const i = h(area ? 'textarea' : 'input', area ? { rows: 2, value: valor } : { type: 'text', value: valor });
      i.addEventListener('input', () => { canvi(i.value); modifica(); });
      return h('label', { class: 'cr-camp' }, h('span', {}, etiqueta), i);
    };

    // Zona seleccionada
    formZona = {};
    const z = p.textos[estat.seleccio];
    let editorZona = h('p', { class: 'cr-ajuda' }, 'Aquesta plantilla no té textos.');
    if (z) {
      const num = (clau, etiqueta, min, max) => {
        const i = formZona[clau] = h('input', { type: 'number', min, max, step: 1, value: z[clau] });
        i.addEventListener('input', () => { if (i.value !== '' && Number.isFinite(+i.value)) { z[clau] = Math.round(+i.value); modifica(); } });
        return h('label', { class: 'cr-camp' }, h('span', {}, etiqueta), i);
      };
      const tria = (clau, etiqueta, opcions) => {
        const s = formZona[clau] = h('select', { onchange: () => { z[clau] = s.value; modifica(); } }, opcions.map(([v, t]) => h('option', { value: v }, t)));
        s.value = z[clau];
        return h('label', { class: 'cr-camp' }, h('span', {}, etiqueta), s);
      };
      const check = (clau, etiqueta) => {
        const c = formZona[clau] = h('input', { type: 'checkbox', checked: z[clau], onchange: () => { z[clau] = c.checked; modifica(); } });
        return h('label', { class: 'cr-check' }, c, etiqueta);
      };
      // Color amb selector, codi i colors del club. Per al contorn, també "sense" ('')
      const campColor = (clau, etiqueta, potSerBuit) => {
        const actual = () => z[clau] || '#FFFFFF';
        const triat = h('input', { type: 'color', value: actual().toLowerCase(), 'aria-label': etiqueta });
        const text = formZona[clau] = h('input', { type: 'text', value: z[clau], maxlength: 7, style: 'width:100px', placeholder: potSerBuit ? 'sense' : '' });
        const posa = col => { z[clau] = col; text.value = col; if (col) triat.value = col.toLowerCase(); if (sense) sense.checked = !col; modifica(); };
        triat.addEventListener('input', () => posa(triat.value.toUpperCase()));
        text.addEventListener('input', () => { if (colorValid(text.value)) posa(colorValid(text.value)); else if (potSerBuit && !text.value) posa(''); });
        const sense = potSerBuit ? h('input', { type: 'checkbox', checked: !z[clau], onchange: () => posa(sense.checked ? '' : colorValid(triat.value)) }) : null;
        return h('div', { class: 'cr-camp' }, h('span', { class: 'cr-etiqueta' }, etiqueta), h('div', { class: 'cr-fila' }, triat, text,
          ['#003179', '#E85406', '#FFFFFF'].map(col => h('button', {
            type: 'button', class: 'cr-boto-petit', title: col, 'aria-label': col,
            style: `background:${col};width:30px;height:30px;padding:0;border:2px solid var(--linia)`, onclick: () => posa(col),
          })),
          sense ? h('label', { class: 'cr-check', style: 'margin:0' }, sense, 'Sense') : null));
      };

      const etiqueta = formZona.etiqueta = h('input', { type: 'text', value: z.etiqueta });
      etiqueta.addEventListener('change', () => {
        let nom = etiqueta.value.trim() || 'Text';
        const altres = new Set(p.textos.filter(q => q !== z).map(q => q.etiqueta));
        for (let n = 2; altres.has(nom); n++) nom = `${etiqueta.value.trim() || 'Text'} ${n}`;
        z.etiqueta = etiqueta.value = nom;
        modifica();
        panellDisseny();
      });
      const exemple = formZona.exemple = h('input', { type: 'text', value: z.exemple });
      exemple.addEventListener('input', () => { z.exemple = exemple.value; modifica(); });

      editorZona = h('div', {},
        h('label', { class: 'cr-camp' }, h('span', {}, 'Nom del camp (el veu qui fa la publicació)'), etiqueta),
        h('label', { class: 'cr-camp' }, h('span', {}, "Text d'exemple"), exemple),
        h('div', { class: 'cr-graella-3' },
          num('x', 'Centre X', 0, W), num('y', 'Centre Y', 0, H), num('angle', 'Angle (°)', -180, 180),
          num('amplada', 'Amplada', 20, W * 2), num('alcada', 'Alçada', 10, H), num('mida', 'Lletra màx.', 8, 400)),
        h('div', { class: 'cr-graella' },
          tria('tipografia', 'Lletra', Object.keys(TIPOGRAFIES).map(n => [n, n])),
          tria('alineacio', 'Alineació', [['left', 'Esquerra'], ['center', 'Centre'], ['right', 'Dreta']])),
        campColor('color', 'Color del text'),
        campColor('color2', 'Color de les paraules *destacades*'),
        campColor('contorn', 'Contorn', true),
        h('div', { class: 'cr-graella' }, num('gruix', 'Gruix del contorn (%)', 0, 40), num('interlinia', 'Interlineat (%)', 50, 200)),
        check('majuscules', 'Tot en majúscules'),
        check('ombra', 'Ombra'),
        h('div', { class: 'cr-fila' },
          h('button', { type: 'button', class: 'cr-boto-petit', onclick: () => {
            const nova = { ...z, x: z.x + 30, y: z.y + 30 };
            const noms = new Set(p.textos.map(q => q.etiqueta));
            let n = 2; while (noms.has(`${z.etiqueta} ${n}`)) n++;
            nova.etiqueta = `${z.etiqueta} ${n}`;
            p.textos.splice(estat.seleccio + 1, 0, nova); estat.seleccio++; modifica(); panellDisseny();
          } }, 'Duplica'),
          h('button', { type: 'button', class: 'cr-boto-petit perill', onclick: () => {
            if (!confirm(`Vols treure el camp «${z.etiqueta}» d'aquesta plantilla?`)) return;
            p.textos.splice(estat.seleccio, 1); estat.seleccio = Math.max(0, estat.seleccio - 1); modifica(); panellDisseny();
          } }, 'Treu aquest camp')));
    }

    const afegeix = h('button', { type: 'button', class: 'cr-boto-petit', onclick: () => {
      const noms = new Set(p.textos.map(q => q.etiqueta));
      let nom = 'Text', n = 2; while (noms.has(nom)) nom = `Text ${n++}`;
      p.textos.push(normalitzaZona({ etiqueta: nom, exemple: 'Text nou', x: 540, y: 720, amplada: 700, alcada: 90, mida: 70, alineacio: 'center', ombra: true }));
      estat.seleccio = p.textos.length - 1; modifica(); panellDisseny();
    } }, '+ Afegeix un camp');

    botoDesa = h('button', { type: 'button', class: 'boto boto-primari', disabled: !estat.modificades.size, onclick: desaPlantilles }, 'Desa els canvis');
    estatDesa = estatDesa && estat.modificades.size ? estatDesa : h('p', { class: 'cr-estat' });

    panell.replaceChildren(
      h('h2', {}, 'Plantilla'),
      h('label', { class: 'cr-camp' }, triaPlantillaSelect),
      campText('Nom', p.nom, v => { p.nom = v; }),
      campText('Descripció (quan es fa servir)', p.descripcio, v => { p.descripcio = v; }, true),
      h('label', { class: 'cr-check' }, h('input', { type: 'checkbox', checked: p.activa, onchange: e => { p.activa = e.target.checked; modifica(); } }), 'Activa (surt al creador)'),
      h('h3', {}, 'Camps de text'),
      h('div', { class: 'cr-zones' }, p.textos.map((q, i) => h('button', {
        type: 'button', class: 'cr-boto-petit', 'aria-pressed': String(i === estat.seleccio),
        onclick: () => { estat.seleccio = i; panellDisseny(); pinta(); },
      }, q.etiqueta)), afegeix),
      editorZona,
      h('h3', {}, 'Foto de prova'),
      caixaPujada(true),
      h('hr', { class: 'cr-separador' }),
      botoDesa, estatDesa,
      h('p', { class: 'cr-ajuda', style: 'margin-top:8px' }, 'Els canvis surten al creador en un o dos minuts. Per afegir o treure plantilles: Pages CMS → Plantilles d\'Instagram.'),
      h('hr', { class: 'cr-separador' }),
      panellContrasenya(),
      h('hr', { class: 'cr-separador' }),
      h('p', { class: 'cr-ajuda' }, `Connectat com a ${sessio.login} · `,
        h('a', { href: '#', onclick: e => { e.preventDefault(); localStorage.removeItem(CLAU_TOKEN); location.reload(); } }, 'Desconnecta'),
        ' · ', h('a', { href: 'creador.html' }, 'Obre el creador')));
    posaPista();
    pinta();
  }

  // Desa només les plantilles canviades, sobre la versió més nova del fitxer
  function netejaPlantilla(p) {
    return {
      imatge: p.imatge, nom: p.nom, categoria: p.categoria, descripcio: p.descripcio, activa: p.activa,
      textos: p.textos.map(z => ({
        etiqueta: z.etiqueta, exemple: z.exemple, x: z.x, y: z.y, amplada: z.amplada, alcada: z.alcada, angle: z.angle,
        mida: z.mida, tipografia: z.tipografia, color: z.color, color2: z.color2, contorn: z.contorn, gruix: z.gruix,
        interlinia: z.interlinia, alineacio: z.alineacio, majuscules: z.majuscules, ombra: z.ombra,
      })),
    };
  }
  async function desaPlantilles() {
    botoDesa.disabled = true;
    estatDesa.className = 'cr-estat';
    estatDesa.textContent = 'Desant…';
    const noms = estat.plantilles.filter(p => estat.modificades.has(p.imatge)).map(p => p.nom);
    try {
      for (let intent = 0; ; intent++) {
        const { text, sha } = await llegeixFitxer(FITXER_PLANTILLES);
        const dades = JSON.parse(text);
        dades.plantilles = (dades.plantilles || []).map(q => {
          const meva = estat.modificades.has(q.imatge) && estat.plantilles.find(p => p.imatge === q.imatge);
          return meva ? netejaPlantilla(meva) : q;
        });
        try {
          await escriuFitxer(FITXER_PLANTILLES, JSON.stringify(dades, null, 2) + '\n', sha, `Creador de publicacions: ajusta ${noms.join(', ')}`);
          break;
        } catch (e) {
          if (!(e.status === 409 || e.status === 422) || intent > 1) throw e;
        }
      }
      estat.modificades.clear();
      triaPlantillaSelect.selectedIndex = estat.plantilles.indexOf(estat.p);
      [...triaPlantillaSelect.options].forEach((o, i) => { o.textContent = nomOpcio(estat.plantilles[i]); });
      estatDesa.className = 'cr-estat cr-ok';
      estatDesa.textContent = 'Desat. El creador es veurà actualitzat en un o dos minuts.';
    } catch (e) {
      botoDesa.disabled = false;
      estatDesa.className = 'cr-estat cr-error';
      estatDesa.textContent = "No s'ha pogut desar: " + e.message;
    }
  }

  function panellContrasenya() {
    const nova = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Contrasenya nova' });
    const repeteix = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Repeteix-la' });
    const missatge = h('p', { class: 'cr-estat' });
    const boto = h('button', { type: 'submit', class: 'cr-boto-petit' }, 'Canvia la contrasenya');
    const form = h('form', {
      onsubmit: async e => {
        e.preventDefault();
        missatge.className = 'cr-estat cr-error';
        if (nova.value.length < 6) { missatge.textContent = 'Ha de tenir 6 caràcters o més.'; return; }
        if (nova.value !== repeteix.value) { missatge.textContent = 'Les dues contrasenyes no coincideixen.'; return; }
        boto.disabled = true;
        missatge.className = 'cr-estat';
        missatge.textContent = 'Desant…';
        try {
          const sal = aB64(crypto.getRandomValues(new Uint8Array(16))), iteracions = 150000;
          const dades = {
            _nota: 'Contrasenya del creador de publicacions (creador.html). Es canvia des del mode disseny (creador.html?disseny).',
            sal, iteracions, hash: await hashDe(nova.value, { sal, iteracions }),
          };
          let sha = null;
          try { sha = (await llegeixFitxer(FITXER_CLAU)).sha; } catch (err) { if (err.status !== 404) throw err; }
          await escriuFitxer(FITXER_CLAU, JSON.stringify(dades, null, 2) + '\n', sha, 'Creador de publicacions: canvia la contrasenya');
          nova.value = repeteix.value = '';
          missatge.className = 'cr-estat cr-ok';
          missatge.textContent = 'Fet. La contrasenya nova funciona d\'aquí a un o dos minuts; tothom l\'haurà de tornar a escriure.';
        } catch (err) {
          missatge.className = 'cr-estat cr-error';
          missatge.textContent = "No s'ha pogut canviar: " + err.message;
        }
        boto.disabled = false;
      },
    }, h('div', { class: 'cr-graella' }, nova, repeteix), h('div', { style: 'margin-top:8px' }, boto));
    return h('div', {}, h('h3', { style: 'margin-top:0' }, "Contrasenya d'entrada al creador"),
      h('p', { class: 'cr-ajuda' }, 'La demana el creador (no el mode disseny). Evita que hi entri qualsevol, però no és una protecció forta.'),
      form, missatge);
  }

  /* ---------- Inici ---------- */
  (DISSENY ? iniciaDisseny() : iniciaNormal()).catch(mostraError);
})();
