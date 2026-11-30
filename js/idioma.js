/* =====================================================================
   IDIOMA DE LA WEB: català (per defecte), castellà i anglès.

   · L'idioma es tria amb el selector CA | ES | EN de la capçalera i es
     recorda per a les altres pàgines. També es pot forçar amb ?lang=es
     o ?lang=en a l'adreça (útil per compartir un enllaç en un idioma).

   · TEXTOS A LES PÀGINES HTML: cada versió va en un element amb l'atribut
     lang. Només es veu la de l'idioma actiu:
         <p lang="ca">Benvinguts</p>
         <p lang="es">Bienvenidos</p>
         <p lang="en">Welcome</p>
     (Dins de <body>, qualsevol element amb lang="..." es tracta com una
     versió d'idioma i s'amaga si no és l'idioma actiu.)

   · TÍTOL DE LA PESTANYA: <html data-titol-es="..." data-titol-en="...">

   · DADES (notícies, categories, botiga): els camps traduïts porten el
     sufix _es o _en (nom_es, contenido_en...). Si no hi són, surt el
     text en català.
   ===================================================================== */
(function () {
  const IDIOMES = ['ca', 'es', 'en'];
  const PER_DEFECTE = 'ca';
  const desa = l => { try { localStorage.setItem('idioma', l); } catch (e) {} };

  let l = new URLSearchParams(location.search).get('lang');
  if (IDIOMES.includes(l)) desa(l);
  else { try { l = localStorage.getItem('idioma'); } catch (e) { l = null; } }
  if (!IDIOMES.includes(l)) l = PER_DEFECTE;

  window.IDIOMES = IDIOMES;
  window.IDIOMA = l;
  const html = document.documentElement;
  html.lang = l;
  const titol = html.dataset['titol' + l[0].toUpperCase() + l[1]];
  if (l !== 'ca' && titol) document.title = titol;
  if (l !== 'ca') {
    const desc = html.dataset['desc' + l[0].toUpperCase() + l[1]];
    const m = document.querySelector('meta[name="description"]');
    if (desc && m) m.content = desc;
  }

  /* tr({ca:'Hola', es:'Hola', en:'Hello'}) -> text en l'idioma actiu (o en català) */
  window.tr = o => o == null ? '' : typeof o === 'object' ? (o[l] != null ? o[l] : (o.ca != null ? o.ca : '')) : String(o);

  /* camp(obj, 'nom') -> obj.nom_es / obj.nom_en si existeix, si no obj.nom */
  window.camp = (obj, k) => (obj && l !== 'ca' && obj[k + '_' + l]) || (obj && obj[k]) || '';

  /* Adreça de la pàgina actual en un altre idioma */
  window.urlIdioma = nou => {
    const u = new URL(location.href);
    u.searchParams.set('lang', nou);
    return u.href;
  };
})();
