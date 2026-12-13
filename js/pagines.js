/* =====================================================================
   PÀGINES ACTIVES, INVISIBLES I DESACTIVADES
   L'estat de cada pàgina es tria a Pages CMS → "Pàgines de la web", que
   desa dades/pagines.json. No cal tocar aquest fitxer per canviar-lo.

     activa       surt al menú i als enllaços, i s'hi pot entrar
     invisible    no surt al menú i els enllaços s'amaguen, però s'hi pot
                  entrar amb l'adreça directa
     desactivada  no surt enlloc i, si s'hi entra, porta a 404.html

   Els enllaços a una pàgina no activa s'amaguen sols. Per amagar també el
   que hi ha al voltant (una secció, una frase), posa-hi data-pagina="clau".

   Compte: la web és estàtica i el repositori és públic. "Desactivada" treu
   la pàgina de la vista, però no protegeix dades confidencials.

   Es carrega al <head>, després de js/idioma.js.
   ===================================================================== */
(function () {
  const ARREL = new URL('../', document.currentScript.src).href;
  // clau -> adreça de la pàgina
  const PAGINES = {
    noticies: 'noticies.html',
    galeria: 'galeria.html',
    casal: 'casal.html',
    tarifes: 'tarifes.html',
    documentacio: 'documentacio.html',
    marques: 'marques/',
    creador: 'creador.html',
  };
  const ESTATS = ['activa', 'invisible', 'desactivada'];
  // Si no es pot llegir dades/pagines.json: tot actiu, menys aquestes
  const PER_DEFECTE = { marques: 'invisible', creador: 'invisible' };
  const MEMORIA = 'pagines';

  // Clau d'una adreça relativa a l'arrel ("tarifes.html?x=1" -> "tarifes"), o undefined.
  // GitHub Pages també serveix les pàgines sense ".html" (/casal).
  const clauPagina = p => {
    const net = p.split(/[?#]/)[0];
    return Object.keys(PAGINES).find(k => PAGINES[k].endsWith('/')
      ? net.startsWith(PAGINES[k])
      : net === PAGINES[k] || net + '.html' === PAGINES[k]);
  };
  window.clauPagina = clauPagina;

  const aqui = clauPagina(decodeURI(location.pathname).slice(new URL(ARREL).pathname.length));

  const estil = document.createElement('style');
  document.head.appendChild(estil);

  const selector = k => [`[data-pagina="${k}"]`]
    // A la mateixa pàgina no s'amaguen els enllaços propis (idiomes, "Totes les notícies"...), només el menú
    .concat(k === aqui ? [] : ['', './', '/', ARREL].map(pre => `a[href^="${pre}${PAGINES[k]}"]`))
    .join(',');

  // segur = false: encara no sabem l'estat definitiu (s'està llegint el fitxer)
  function aplica(estats, segur, conegut) {
    const estat = k => ESTATS.includes(estats[k]) ? estats[k] : PER_DEFECTE[k] || 'activa';
    const claus = Object.keys(PAGINES);
    const fora = claus.filter(k => estat(k) !== 'activa');
    let css = fora.length ? `${fora.map(selector).join(',')}{display:none!important}` : '';
    // Primera visita: els enllaços esperen l'estat per no aparèixer i desaparèixer
    if (!segur && !conegut) css += `${claus.map(selector).join(',')}{visibility:hidden!important}`;
    const tancada = aqui && estat(aqui) === 'desactivada';
    if (aqui && (tancada || (!segur && !conegut))) css += 'html{visibility:hidden!important}';
    estil.textContent = css;
    if (tancada && segur) location.replace(ARREL + '404.html');
  }

  // Últim estat conegut, per pintar el menú bé des del primer moment
  let desat = null;
  try { desat = JSON.parse(localStorage.getItem(MEMORIA)); } catch (e) {}
  if (!desat || typeof desat !== 'object') desat = null;

  if (location.protocol === 'file:') { aplica({}, true); return; }   // obert sense servidor: no es pot llegir el fitxer
  aplica(desat || {}, false, !!desat);

  const talla = new AbortController();
  const rellotge = setTimeout(() => talla.abort(), 4000);
  fetch(ARREL + 'dades/pagines.json', { cache: 'no-cache', signal: talla.signal })   // no-cache: el canvi del panell es veu de seguida
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(nou => {
      if (!nou || typeof nou !== 'object') throw new Error('dades/pagines.json no és vàlid');
      try { localStorage.setItem(MEMORIA, JSON.stringify(nou)); } catch (e) {}
      aplica(nou, true);
    })
    .catch(() => aplica(desat || {}, true))
    .finally(() => clearTimeout(rellotge));
})();
