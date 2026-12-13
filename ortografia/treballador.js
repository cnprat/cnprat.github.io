/* Corrector ortogràfic en segon pla (el crida js/corrector.js).
   Rep   { id, feina: 'comprova', idioma, paraules: [...] }  →  torna { id, dolentes: [...] }
         { id, feina: 'suggereix', idioma, paraula }         →  torna { id, suggeriments: [...] }  */
import { createHunspellFromStrings } from './hunspell/dist/Hunspell.js';

const diccionaris = new Map();
function diccionari(idioma) {
  if (!diccionaris.has(idioma)) {
    const llegeix = async part => {
      const r = await fetch(new URL(`${idioma}-${part}.txt`, import.meta.url));
      if (!r.ok) throw new Error(`Diccionari ${idioma}: ${r.status}`);
      return r.text();
    };
    const promesa = Promise.all([llegeix('aff'), llegeix('dic')]).then(([aff, dic]) => createHunspellFromStrings(aff, dic));
    promesa.catch(() => diccionaris.delete(idioma));
    diccionaris.set(idioma, promesa);
  }
  return diccionaris.get(idioma);
}

function esCorrecta(d, p) {
  if (d.testSpelling(p)) return true;
  // TOT EN MAJÚSCULES: alguns noms propis només hi són com a "Sabadell"
  if (p === p.toLocaleUpperCase() && p !== p.toLocaleLowerCase()) {
    const min = p.toLocaleLowerCase();
    if (d.testSpelling(min) || d.testSpelling(min.replace(/(^|['-])\p{L}/gu, c => c.toLocaleUpperCase()))) return true;
  }
  // l'aigua, d'Andorra, post-partit: val si ho són totes les parts (les elisions d'una lletra no es miren)
  const parts = p.split(/['-]/);
  return parts.length > 1 && parts.every((t, i) => (p.includes("'") && /^([ldmnst]|ls|ns)$/i.test(t)) || (t && esCorrecta(d, t)));
}

self.addEventListener('message', async ({ data }) => {
  try {
    const d = await diccionari(data.idioma);
    if (data.feina === 'comprova') self.postMessage({ id: data.id, dolentes: data.paraules.filter(p => !esCorrecta(d, p)) });
    else self.postMessage({ id: data.id, suggeriments: d.getSpellingSuggestions(data.paraula).slice(0, 5) });
  } catch (e) {
    self.postMessage({ id: data.id, error: String((e && e.message) || e) });
  }
});
