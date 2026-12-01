/* =====================================================================
   BOTIGA DEL CLUB
   Cada article és un bloc { ... }. Les fotos van a imatges/botiga/.

   CAMPS
     nom          nom de l'article (català)
     descripcio   text curt (català)
     nom_es, descripcio_es, nom_en, descripcio_en
                  traduccions (opcionals; si falten surt el català)
     preu         número (p. ex. 25 o 12.5). null = "Consulta el preu"
     imatge       ruta de la foto (opcional)
     talles       llista de talles (opcional)
     esgotat      true si ara no n'hi ha
   ===================================================================== */

window.BOTIGA = {
  // Com es compra (surt a sota dels articles)
  comComprar:    "Pots comprar els articles a l'oficina del club en horari d'atenció o demanar-los per correu electrònic a info@cnprat.cat. [PENDENT: concreta horaris i forma de pagament]",
  comComprar_es: 'Puedes comprar los artículos en la oficina del club en horario de atención o pedirlos por correo electrónico a info@cnprat.cat. [PENDIENTE: concretar horarios y forma de pago]',
  comComprar_en: "You can buy items at the club office during opening hours or order them by email at info@cnprat.cat. [PENDING: opening hours and payment method]",

  articles: [
    { nom: 'Banyador oficial', nom_es: 'Bañador oficial', nom_en: 'Official swimsuit',
      descripcio: 'Banyador de competició amb els colors del club.', descripcio_es: 'Bañador de competición con los colores del club.', descripcio_en: 'Racing swimsuit in the club colours.',
      preu: null, imatge: 'imatges/botiga/banyador.jpg', talles: ['6', '8', '10', '12', 'XS', 'S', 'M', 'L'] },
    { nom: 'Casquet de silicona', nom_es: 'Gorro de silicona', nom_en: 'Silicone swim cap',
      descripcio: 'Casquet amb el logo del club.', descripcio_es: 'Gorro con el logo del club.', descripcio_en: 'Swim cap with the club logo.',
      preu: null, imatge: 'imatges/botiga/casquet.jpg' },
    { nom: 'Samarreta del club', nom_es: 'Camiseta del club', nom_en: 'Club T-shirt',
      descripcio: 'Samarreta tècnica de cotó.', descripcio_es: 'Camiseta técnica de algodón.', descripcio_en: 'Cotton sports T-shirt.',
      preu: null, imatge: 'imatges/botiga/samarreta.jpg', talles: ['S', 'M', 'L', 'XL'] },
    { nom: 'Barnús', nom_es: 'Albornoz', nom_en: 'Bathrobe',
      descripcio: 'Barnús de microfibra amb el logo brodat.', descripcio_es: 'Albornoz de microfibra con el logo bordado.', descripcio_en: 'Microfibre bathrobe with embroidered logo.',
      preu: null, imatge: 'imatges/botiga/barnus.jpg', talles: ['S', 'M', 'L'] },
    { nom: 'Motxilla', nom_es: 'Mochila', nom_en: 'Backpack',
      descripcio: 'Motxilla impermeable per a la piscina.', descripcio_es: 'Mochila impermeable para la piscina.', descripcio_en: 'Waterproof pool backpack.',
      preu: null, imatge: 'imatges/botiga/motxilla.jpg' },
    { nom: 'Xandall', nom_es: 'Chándal', nom_en: 'Tracksuit',
      descripcio: 'Xandall oficial per a competicions.', descripcio_es: 'Chándal oficial para competiciones.', descripcio_en: 'Official competition tracksuit.',
      preu: null, imatge: 'imatges/botiga/xandall.jpg', talles: ['8', '10', '12', 'S', 'M', 'L', 'XL'], esgotat: true },
  ],
};
