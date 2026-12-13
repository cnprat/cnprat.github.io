/* Corrector ortogràfic dels textos de creador.html: subratlla les paraules dubtoses i en dona suggeriments.
   Els diccionaris (català, castellà i anglès) són a ortografia/ i només es baixen quan calen.
   Tot passa al navegador; el text no s'envia enlloc. L'idioma i les paraules afegides es guarden al navegador.

   Corrector.munta(textarea) → element per posar a la pàgina en lloc del textarea
   Corrector.selector()      → tria de l'idioma */
(() => {
  'use strict';
  const IDIOMES = { ca: 'Català', es: 'Castellano', en: 'English' };
  const CLAU_IDIOMA = 'creador-idioma', CLAU_PARAULES = 'creador-paraules';
  // Paraules del club que no són als diccionaris (en minúscules)
  const DEL_CLUB = ['cnprat', 'cnp', 'prat', 'llobregat', 'crol', 'instagram', 'màster', 'màsters', 'waterpolo', 'triatló', 'aquagym'];

  const llegeix = (clau, defecte) => { try { return localStorage.getItem(clau) ?? defecte; } catch { return defecte; } };
  const desa = (clau, valor) => { try { localStorage.setItem(clau, valor); } catch { /* mode privat */ } };
  let idioma = llegeix(CLAU_IDIOMA, 'ca');
  if (idioma && !IDIOMES[idioma]) idioma = 'ca';   // '' = desactivat
  let afegides;
  try { afegides = new Set(JSON.parse(llegeix(CLAU_PARAULES, '[]'))); } catch { afegides = new Set(); }

  /* ---------- Comunicació amb el treballador ---------- */
  let treballador = null, comptador = 0;
  const pendents = new Map();
  function demana(feina) {
    if (!treballador) {
      treballador = new Worker('ortografia/treballador.js', { type: 'module' });
      treballador.onmessage = ({ data }) => {
        const p = pendents.get(data.id);
        pendents.delete(data.id);
        if (p) data.error ? p.ko(new Error(data.error)) : p.ok(data);
      };
      treballador.onerror = () => {
        for (const p of pendents.values()) p.ko(new Error('El corrector no ha arrencat'));
        pendents.clear();
        treballador = null;
      };
    }
    return new Promise((ok, ko) => { pendents.set(++comptador, { ok, ko }); treballador.postMessage({ id: comptador, ...feina }); });
  }
  const jutjades = new Map();       // idioma + paraula → true si és correcta
  const suggeriments = new Map();   // idioma + paraula → promesa de llista
  async function comprova(paraules, llengua) {
    const noves = [...new Set(paraules)].filter(p => !jutjades.has(llengua + p));
    if (noves.length) {
      const { dolentes } = await demana({ feina: 'comprova', idioma: llengua, paraules: noves });
      for (const p of noves) jutjades.set(llengua + p, !dolentes.includes(p));
    }
  }
  function suggereix(paraula, llengua) {
    const clau = llengua + paraula;
    if (!suggeriments.has(clau)) {
      const promesa = demana({ feina: 'suggereix', idioma: llengua, paraula }).then(r => r.suggeriments);
      promesa.catch(() => suggeriments.delete(clau));
      suggeriments.set(clau, promesa);
    }
    return suggeriments.get(clau);
  }

  /* ---------- Paraules del text ---------- */
  // Els *asteriscs* (color destacat) poden anar enmig d'una paraula: es treuen i es recorda on era cada lletra
  const RE_OMET = /https?:\/\/\S+|www\.\S+|\S+@\S+|[@#][\p{L}\p{M}\p{N}_.]+/gu;
  const RE_PARAULA = /[\p{L}\p{M}\p{N}]+(?:['·.-][\p{L}\p{M}\p{N}]+)*/gu;
  function paraulesDe(text) {
    const pos = [];
    let net = '';
    for (let i = 0; i < text.length; i++) if (text[i] !== '*') { net += text[i]; pos.push(i); }
    net = net.replace(/[’‘´]/g, "'").replace(RE_OMET, m => ' '.repeat(m.length));
    const llista = [];
    for (const m of net.matchAll(RE_PARAULA)) {
      if (m[0].length < 2 || /[\p{N}.]/u.test(m[0])) continue;   // 4x100, 9h, 1:02.35, C.N.
      llista.push({ paraula: m[0], inici: pos[m.index], fi: pos[m.index + m[0].length - 1] + 1 });
    }
    return llista;
  }
  const permesa = p => { const m = p.toLocaleLowerCase(); return DEL_CLUB.includes(m) || afegides.has(m); };
  const dolenta = p => !permesa(p) && jutjades.get(idioma + p) === false;

  /* ---------- Camps ---------- */
  const crea = (etiqueta, classe, text) => { const e = document.createElement(etiqueta); if (classe) e.className = classe; if (text != null) e.textContent = text; return e; };
  const botoPetit = (classe, text, titol, accio) => {
    const b = crea('button', classe, text);
    b.type = 'button';
    b.title = titol;
    b.addEventListener('pointerdown', e => e.preventDefault());   // no treu el cursor del text
    b.addEventListener('click', accio);
    return b;
  };
  const camps = new Set();
  function vius() { for (const c of camps) if (c.vist && !c.area.isConnected) camps.delete(c); return [...camps]; }
  const revisaTots = () => { for (const c of vius()) c.revisa(); };

  function munta(area) {
    const fons = crea('div', 'cr-subratlla'), avisos = crea('div', 'cr-ortografia');
    fons.setAttribute('aria-hidden', 'true');
    avisos.setAttribute('aria-live', 'polite');
    const caixa = crea('div', 'cr-area');
    caixa.append(fons, area);
    const tot = crea('div');
    tot.append(caixa, avisos);

    let temporitzador = 0, torn = 0, mostrades = null;
    // Còpia invisible del text darrere del camp, amb les paraules dubtoses subratllades
    function pintaFons() {
      const text = area.value;
      fons.replaceChildren();
      let ultim = 0;
      if (idioma) for (const p of paraulesDe(text)) {
        if (!dolenta(p.paraula)) continue;
        fons.append(text.slice(ultim, p.inici), crea('mark', '', text.slice(p.inici, p.fi)));
        ultim = p.fi;
      }
      fons.append(text.slice(ultim) + '\n');
      encaixa();
    }
    function encaixa() {
      fons.style.width = area.clientWidth + 'px';   // sense la barra de desplaçament
      fons.style.height = area.clientHeight + 'px';
      fons.scrollTop = area.scrollTop;
    }
    function canvia(paraula, nova) {
      for (const p of paraulesDe(area.value).reverse()) {
        if (p.paraula !== paraula) continue;
        const asteriscs = area.value.slice(p.inici, p.fi).replace(/[^*]/g, '');
        area.setRangeText(nova + asteriscs, p.inici, p.fi, 'end');
      }
      area.dispatchEvent(new Event('input'));
      revisa();
    }
    function pintaAvisos() {
      const dolentes = idioma ? [...new Set(paraulesDe(area.value).map(p => p.paraula).filter(dolenta))] : [];
      const clau = idioma + '|' + dolentes.join('|');
      if (clau === mostrades) return;
      mostrades = clau;
      avisos.replaceChildren(...dolentes.slice(0, 6).map(paraula => {
        const fila = crea('div', 'cr-falta'), opcions = crea('span', 'cr-opcions', '…');
        const afegeix = botoPetit('cr-afegeix', 'És correcta', `No tornis a marcar «${paraula}»`, () => {
          afegides.add(paraula.toLocaleLowerCase());
          desa(CLAU_PARAULES, JSON.stringify([...afegides]));
          revisaTots();
          actualitzaSelectors();
        });
        fila.append(crea('b', '', paraula), opcions, afegeix);
        suggereix(paraula, idioma).then(llista => {
          opcions.replaceChildren(...llista.slice(0, 4).map(s => botoPetit('cr-suggeriment', s, `Canvia «${paraula}» per «${s}»`, () => canvia(paraula, s))));
          if (!llista.length) opcions.textContent = 'sense suggeriments';
        }, () => { opcions.textContent = ''; });
        return fila;
      }));
    }
    async function revisa() {
      clearTimeout(temporitzador);
      const meu = ++torn, llengua = idioma;
      // Si el nostre corrector està desactivat o falla, queda el del navegador
      area.spellcheck = !llengua;
      // (no es posa area.lang: css/estil.css amaga els elements de l'idioma que no es veu)
      if (llengua) {
        try { await comprova(paraulesDe(area.value).map(p => p.paraula), llengua); posaError(''); }
        catch (e) {
          console.error(e);
          area.spellcheck = true;
          posaError("No s'ha pogut carregar el corrector.");
        }
        if (meu !== torn) return;   // el text o l'idioma han canviat mentrestant
      }
      pintaFons();
      pintaAvisos();
    }
    area.addEventListener('input', () => {
      pintaFons();
      clearTimeout(temporitzador);
      temporitzador = setTimeout(revisa, 500);
    });
    area.addEventListener('scroll', () => { fons.scrollTop = area.scrollTop; });
    const camp = { area, revisa, vist: false };
    new ResizeObserver(() => { if (area.isConnected) { camp.vist = true; encaixa(); } }).observe(area);
    camps.add(camp);
    revisa();
    return tot;
  }

  /* ---------- Tria de l'idioma ---------- */
  let missatgeError = '';
  const selectors = new Set();
  function posaError(text) { if (text !== missatgeError) { missatgeError = text; actualitzaSelectors(); } }
  function actualitzaSelectors() {
    for (const s of selectors) {
      s.error.textContent = missatgeError;
      s.oblida.hidden = !afegides.size;
      s.oblida.textContent = `Oblida les paraules afegides (${afegides.size})`;
    }
  }
  function selector() {
    const tria = crea('select');
    for (const [codi, nom] of [...Object.entries(IDIOMES), ['', 'Desactivat']]) tria.append(new Option(nom, codi));
    tria.value = idioma;
    tria.addEventListener('change', () => { idioma = tria.value; desa(CLAU_IDIOMA, idioma); posaError(''); revisaTots(); });
    const etiqueta = crea('label', 'cr-idioma');
    etiqueta.append(crea('span', '', 'Corrector ortogràfic'), tria);
    const error = crea('span', 'cr-error');
    const oblida = botoPetit('cr-afegeix', '', 'Es tornaran a marcar com a dubtoses', () => {
      afegides.clear();
      desa(CLAU_PARAULES, '[]');
      revisaTots();
      actualitzaSelectors();
    });
    const tot = crea('div', 'cr-corrector');
    tot.append(etiqueta, oblida, error);
    selectors.clear();   // només n'hi ha un a la pàgina
    selectors.add({ error, oblida });
    actualitzaSelectors();
    return tot;
  }

  window.Corrector = { munta, selector };
})();
