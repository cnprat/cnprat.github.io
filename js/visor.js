/* =====================================================================
   VISOR DE FOTOS (comú a tota la web; el carrega js/comu.js)
   - Qualsevol enllaç a una imatge que contingui una foto
     (<a href="foto.jpg"><img ...></a>) s'obre ampliat damunt la pàgina,
     en lloc d'obrir una pestanya nova.
   - Les fotos del mateix bloc es poden passar amb fletxes, amb el teclat
     (← →) o lliscant el dit. Bloc = l'element més proper amb l'atribut
     data-visor-grup o les classes .fotos, .galeria, .noticia-galeria.
   - Es tanca clicant la foto o fora, amb la ×, o amb Esc.
   - Des d'una altra pàgina: window.obreVisor(fotos, index, opcions)
       fotos   [{ src, text }]
       opcions { onCanvi(index)    avisa quan es canvia de foto
                 clar: true        fons clar darrere la foto (PNG transparents) }
   ===================================================================== */
(function () {
  const tr = window.tr || (o => typeof o === 'object' ? o.ca : o);
  const T = {
    ant: { ca: 'Foto anterior', es: 'Foto anterior', en: 'Previous photo' },
    seg: { ca: 'Foto següent', es: 'Foto siguiente', en: 'Next photo' },
    tanca: { ca: 'Tanca', es: 'Cerrar', en: 'Close' },
    visor: { ca: 'Foto ampliada', es: 'Foto ampliada', en: 'Enlarged photo' },
  };
  const FLETXA = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  const ES_IMATGE = /\.(jpe?g|png|webp|gif|avif)([?#].*)?$/i;
  const GRUP = '[data-visor-grup], .fotos, .galeria, .noticia-galeria';

  let dlg, img, peu, compta, fletxes, fotos = [], idx = 0, opcions = {};

  function crea() {
    dlg = document.createElement('dialog');
    dlg.className = 'visor';
    dlg.setAttribute('aria-label', tr(T.visor));
    dlg.innerHTML = `<div class="visor-cos">
        <img class="visor-img" alt="">
        <button class="visor-fletxa ant" type="button" data-pas="-1" aria-label="${tr(T.ant)}">${FLETXA(-1)}</button>
        <button class="visor-fletxa seg" type="button" data-pas="1" aria-label="${tr(T.seg)}">${FLETXA(1)}</button>
        <button class="visor-tanca" type="button" aria-label="${tr(T.tanca)}">&times;</button>
        <div class="visor-peu"><span class="visor-text"></span><span class="visor-compta"></span></div>
      </div>`;
    document.body.appendChild(dlg);
    img = dlg.querySelector('.visor-img');
    peu = dlg.querySelector('.visor-text');
    compta = dlg.querySelector('.visor-compta');
    fletxes = dlg.querySelectorAll('.visor-fletxa');

    fletxes.forEach(b => b.addEventListener('click', () => passa(+b.dataset.pas)));
    // Qualsevol clic que no sigui una fletxa (la foto, el fons, la ×) tanca el visor
    dlg.addEventListener('click', e => { if (!e.target.closest('.visor-fletxa')) dlg.close(); });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); passa(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); passa(1); }
    });
    // Lliscar el dit cap als costats al mòbil
    let x0 = null, y0 = null;
    dlg.addEventListener('touchstart', e => { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
    dlg.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { passa(dx < 0 ? 1 : -1); e.preventDefault(); }
    });
    dlg.addEventListener('close', () => {
      document.documentElement.classList.remove('visor-obert');
      if (opcions.retorn && opcions.retorn.focus) opcions.retorn.focus({ preventScroll: true });
    });
  }

  function pinta() {
    const f = fotos[idx];
    img.src = f.src;
    img.alt = f.text || '';
    peu.textContent = f.text || '';
    compta.textContent = fotos.length > 1 ? `${idx + 1} / ${fotos.length}` : '';
    fletxes.forEach(b => { b.hidden = fotos.length < 2; });
    // Precarrega les fotos del costat perquè el canvi sigui immediat
    if (fotos.length > 1) [idx + 1, idx - 1].forEach(i => { new Image().src = fotos[(i + fotos.length) % fotos.length].src; });
  }

  function passa(pas) {
    if (fotos.length < 2) return;
    idx = (idx + pas + fotos.length) % fotos.length;
    pinta();
    if (opcions.onCanvi) opcions.onCanvi(idx);
  }

  window.obreVisor = function (llista, inici, opc) {
    if (!llista || !llista.length) return;
    if (!dlg) crea();
    fotos = llista; idx = Math.min(Math.max(0, inici || 0), llista.length - 1); opcions = opc || {};
    if (!opcions.retorn) opcions.retorn = document.activeElement;
    dlg.classList.toggle('clar', !!opcions.clar);
    pinta();
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
      document.documentElement.classList.add('visor-obert');
    } else window.open(fotos[idx].src, '_blank');
  };

  // Text d'una foto: el peu visible de la seva figura o, si no n'hi ha, el text alternatiu
  function textDe(a) {
    const fig = a.closest('figure'), cap = fig && fig.querySelector('figcaption');
    const visible = cap && (cap.innerText || '').trim();
    if (visible) return visible;
    const im = a.querySelector('img');
    return (im && im.alt) || '';
  }
  const esFoto = a => a && a.querySelector('img') && ES_IMATGE.test(a.getAttribute('href') || '');

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!esFoto(a) || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const grup = a.closest('[data-visor-grup]') || a.closest(GRUP);
    const enllacos = grup ? [...grup.querySelectorAll('a[href]')].filter(esFoto) : [a];
    window.obreVisor(enllacos.map(x => ({ src: x.href, text: textDe(x) })), enllacos.indexOf(a), { retorn: a });
  });
})();
