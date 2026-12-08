/* =====================================================================
   TEMA DE NADAL: gorro al logo, neu a les capçaleres, garlanda de llums
   sota el menú i felicitació a la portada.
   No s'activa aquí: el carrega js/comu.js segons dades/nadal.json
   (Pages CMS → "Tema de Nadal"). Els estils són a css/nadal.css.
   ===================================================================== */
function nadal() {
  const tr = window.tr || (o => o.ca);
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = (a, b) => a + Math.random() * (b - a);

  // ---- Gorro de Pare Noel sobre el nedador del logo ----
  // Les coordenades són les del logo (800 x 600): el gorro cau sobre el casquet blau.
  const GORRO = `<svg class="nadal-gorro" viewBox="0 0 800 600" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="nadalVermell" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F0313B"/><stop offset="1" stop-color="#B5121B"/>
      </linearGradient>
    </defs>
    <path d="M354 254 Q362 200 420 189 Q468 182 494 222 Q466 207 449 221 Q444 236 450 254 Z" fill="url(#nadalVermell)" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>
    <path d="M354 254 Q362 200 420 189 Q468 182 494 222 Q466 207 449 221 Q444 236 450 254 Z" fill="none" stroke="#7A0A12" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M340 252 Q402 226 464 250 Q470 263 462 276 Q402 254 344 278 Q334 265 340 252 Z" fill="#fff" stroke="#C9D8E8" stroke-width="3"/>
    <circle cx="494" cy="224" r="16" fill="#fff" stroke="#C9D8E8" stroke-width="3"/>
  </svg>`;
  function posaGorro(img) {
    if (!img || img.parentNode.classList.contains('nadal-logo')) return;
    const caixa = document.createElement('span');
    caixa.className = 'nadal-logo' + (img.classList.contains('hero-logo') ? ' nadal-logo-gran' : '');
    img.parentNode.insertBefore(caixa, img);
    caixa.appendChild(img);
    caixa.insertAdjacentHTML('beforeend', GORRO);
  }
  posaGorro(document.querySelector('.cap-logo img'));

  // ---- Garlanda de llums sota el menú ----
  const cap = document.querySelector('.cap');
  if (cap) {
    const garlanda = document.createElement('div');
    garlanda.className = 'nadal-garlanda';
    garlanda.setAttribute('aria-hidden', 'true');
    const n = Math.ceil(Math.max(screen.width, innerWidth) / 54);
    garlanda.innerHTML = Array.from({length: n}, (_, i) => `<i style="--c:${i % 5};--d:${(-r(0, 3)).toFixed(2)}s"></i>`).join('');
    cap.appendChild(garlanda);
  }

  // ---- Neu a les capçaleres (portada i pàgines interiors) ----
  function neva(lloc, quants) {
    if (quiet || !lloc) return;
    const neu = document.createElement('div');
    neu.className = 'nadal-neu';
    neu.setAttribute('aria-hidden', 'true');
    let html = '';
    for (let i = 0; i < quants; i++) {
      const t = r(9, 18);
      html += `<i style="left:${r(0, 100).toFixed(1)}%;--t:${t.toFixed(1)}s;--d:${(-r(0, t)).toFixed(1)}s;--s:${r(.55, 1.25).toFixed(2)};--o:${r(.45, .95).toFixed(2)};--w:${Math.round(r(8, 26))}px">${Math.random() < .35 ? '❄' : '•'}</i>`;
    }
    neu.innerHTML = html;
    lloc.prepend(neu);
  }
  const petit = innerWidth < 760;
  document.querySelectorAll('.cap-pagina').forEach(c => neva(c, petit ? 16 : 32));
  neva(document.querySelector('.hero'), petit ? 14 : 26);

  // ---- Portada: gorro al logo gran i felicitació ----
  posaGorro(document.querySelector('.hero-logo'));
  const pre = document.querySelector('.hero-pre');
  if (pre) {
    const ara = new Date();
    const any = ara.getMonth() === 11 ? ara.getFullYear() + 1 : ara.getFullYear();
    const paraules = tr({
      ca: ['BON', 'NADAL', 'I', 'FELIÇ', `${any}!`],
      es: ['¡FELIZ', 'NAVIDAD', 'Y', 'PRÓSPERO', `${any}!`],
      en: ['MERRY', 'CHRISTMAS', '&', 'HAPPY', `${any}!`],
    });
    const gir = [-4, 2, 0, -2, 3];
    const paraula = (p, i) => `<span class="lletra-logo${i % 2 ? '' : ' blau'}" data-t="${p}" style="--r:${gir[i]}deg"><b>${p}</b></span>`;
    // Dos blocs que no es parteixen per dins ("BON NADAL" / "I FELIÇ 2027!"): al mòbil es parteix entre els dos
    const lletres = `<span class="nadal-bloc">${paraules.slice(0, 2).map(paraula).join(' ')}</span> <span class="nadal-bloc">${paraules.slice(2).map((p, i) => paraula(p, i + 2)).join(' ')}</span>`;
    pre.insertAdjacentHTML('beforebegin', `<p class="nadal-felicitacio"><span class="nadal-estel" aria-hidden="true">✦</span> ${lletres} <span class="nadal-estel" aria-hidden="true">✦</span></p>`);
  }
}
// Es carrega des de la capçalera: cal esperar que la pàgina sigui sencera
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nadal); else nadal();
