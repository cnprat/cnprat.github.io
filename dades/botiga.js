/* =====================================================================
   BOTIGA DEL CLUB
   Cada article és un bloc { ... }. Les fotos van a imatges/botiga/<article>/.

   CAMPS
     nom          nom de l'article (català)
     descripcio   text curt (català)
     nom_es, descripcio_es, nom_en, descripcio_en
                  traduccions (opcionals; si falten surt el català)
     preu         número (p. ex. 25 o 12.5). null = "Consulta el preu"
     imatges      llista de fotos (opcional). Amb dues o més, a la targeta
                  surten fletxes per passar-les. Clicant la foto s'amplia.
                  Cada article té la seva carpeta a imatges/botiga/.
     talles       llista de talles (opcional)
     esgotat      true si ara no n'hi ha
   ===================================================================== */

window.BOTIGA = {
  // Com es compra (surt a sota dels articles)
  comComprar:    "Tots els nostres productes s'han d'adquirir a l'oficina del club. Si tens dubtes sobre talles o disponibilitat, truca'ns al 93 478 31 76 o escriu a info@cnprat.cat.",
  comComprar_es: 'Todos nuestros productos se adquieren en la oficina del club. Si tienes dudas sobre tallas o disponibilidad, llámanos al 93 478 31 76 o escribe a info@cnprat.cat.',
  comComprar_en: 'All our products are sold at the club office. For questions about sizes or availability, call us on 93 478 31 76 or email info@cnprat.cat.',

  articles: [
    { nom: 'Dessuadora amb cremallera', nom_es: 'Sudadera con cremallera', nom_en: 'Zip-up hoodie',
      descripcio: 'Novetat! La nova dessuadora del club, amb caputxa i cremallera.', descripcio_es: '¡Novedad! La nueva sudadera del club, con capucha y cremallera.', descripcio_en: 'New! The new club hoodie, with hood and zip.',
      preu: 70, imatges: ['imatges/botiga/dessuadora-cremallera/dessuadora-cremallera-1.webp', 'imatges/botiga/dessuadora-cremallera/dessuadora-cremallera-2.webp'], talles: ['8', '10', '12', '14', 'S', 'M', 'L', 'XL', 'XXL'] },
    { nom: 'Dessuadora', nom_es: 'Sudadera', nom_en: 'Hoodie',
      descripcio: 'La nostra dessuadora, ben calenteta per a l’hivern.', descripcio_es: 'Nuestra sudadera, bien calentita para el invierno.', descripcio_en: 'Our hoodie, nice and warm for the winter.',
      preu: 40, imatges: ['imatges/botiga/dessuadora/dessuadora.webp'], talles: ['8', '10', '12', '14', 'S', 'M', 'L', 'XL', 'XXL'] },
    { nom: 'Samarreta de competició', nom_es: 'Camiseta de competición', nom_en: 'Competition T-shirt',
      descripcio: 'Samarreta tècnica amb els colors del club.', descripcio_es: 'Camiseta técnica con los colores del club.', descripcio_en: 'Technical T-shirt in the club colours.',
      preu: 25, imatges: ['imatges/botiga/samarreta-competicio/samarreta-competicio-1.webp', 'imatges/botiga/samarreta-competicio/samarreta-competicio-2.webp'], talles: ['8', '10', '12', '14', 'S', 'M', 'L', 'XL', 'XXL'] },
    { nom: 'Pantalons curts', nom_es: 'Pantalón corto', nom_en: 'Shorts',
      descripcio: 'Amb el logo del club brodat.', descripcio_es: 'Con el logo del club bordado.', descripcio_en: 'With the embroidered club logo.',
      preu: 25, imatges: ['imatges/botiga/pantalons-curts/pantalons-curts.webp'], talles: ['8', '10', '12', '14', 'S', 'M', 'L', 'XL', 'XXL'] },
    { nom: 'Banyador de competició noi', nom_es: 'Bañador de competición chico', nom_en: "Boys' racing swimsuit",
      descripcio: 'Slip de competició amb el disseny del club.', descripcio_es: 'Slip de competición con el diseño del club.', descripcio_en: 'Racing briefs with the club design.',
      preu: 30, imatges: ['imatges/botiga/banyador-noi/banyador-noi-1.webp', 'imatges/botiga/banyador-noi/banyador-noi-2.webp'], talles: ['8', '10', '12', '14', 'XS', 'S', 'M', 'L', 'XL'] },
    { nom: 'Banyador de competició noia', nom_es: 'Bañador de competición chica', nom_en: "Girls' racing swimsuit",
      descripcio: 'Banyador de competició amb el disseny del club.', descripcio_es: 'Bañador de competición con el diseño del club.', descripcio_en: 'Racing swimsuit with the club design.',
      preu: 45, imatges: ['imatges/botiga/banyador-noia/banyador-noia-1.webp', 'imatges/botiga/banyador-noia/banyador-noia-2.webp'], talles: ['8', '10', '12', '14', 'XS', 'S', 'M', 'L', 'XL'] },
    { nom: 'Casquet de competició', nom_es: 'Gorro de competición', nom_en: 'Competition swim cap',
      descripcio: 'Casquet de silicona amb el logo del club.', descripcio_es: 'Gorro de silicona con el logo del club.', descripcio_en: 'Silicone cap with the club logo.',
      preu: 8, imatges: ['imatges/botiga/casquet-competicio/casquet-competicio.webp'] },
    { nom: "Casquet d'entrenament", nom_es: 'Gorro de entrenamiento', nom_en: 'Training swim cap',
      descripcio: 'Casquet de silicona Potablaves, groc o blanc.', descripcio_es: 'Gorro de silicona Potablaves, amarillo o blanco.', descripcio_en: 'Potablaves silicone cap, yellow or white.',
      preu: 5, imatges: ['imatges/botiga/casquet-entrenament/casquet-entrenament-1.webp', 'imatges/botiga/casquet-entrenament/casquet-entrenament-2.webp'] },
    { nom: 'Motxilla petita', nom_es: 'Mochila pequeña', nom_en: 'Small backpack',
      descripcio: 'Motxilla amb el logo del club.', descripcio_es: 'Mochila con el logo del club.', descripcio_en: 'Backpack with the club logo.',
      preu: 40, imatges: ['imatges/botiga/motxilla-petita/motxilla-petita.webp'] },
    { nom: 'Motxilla gran', nom_es: 'Mochila grande', nom_en: 'Large backpack',
      descripcio: 'Motxilla gran amb butxaques de reixeta i el logo del club.', descripcio_es: 'Mochila grande con bolsillos de rejilla y el logo del club.', descripcio_en: 'Large backpack with mesh pockets and the club logo.',
      preu: 45, imatges: ['imatges/botiga/motxilla-gran/motxilla-gran.webp'] },
    { nom: 'Banyador noia (liquidació)', nom_es: 'Bañador chica (liquidación)', nom_en: "Girls' swimsuit (clearance)",
      descripcio: 'Oferta liquidació: últimes unitats del model anterior.', descripcio_es: 'Oferta liquidación: últimas unidades del modelo anterior.', descripcio_en: 'Clearance: last units of the previous design.',
      preu: 15, imatges: ['imatges/botiga/banyador-noia-liquidacio/banyador-noia-liquidacio-1.webp', 'imatges/botiga/banyador-noia-liquidacio/banyador-noia-liquidacio-2.webp'], talles: ['8', '10', '12', '14', 'XS', 'S', 'M', 'L', 'XL'] },
    { nom: 'Banyador noi (liquidació)', nom_es: 'Bañador chico (liquidación)', nom_en: "Boys' swimsuit (clearance)",
      descripcio: 'Oferta liquidació: últimes unitats del model anterior.', descripcio_es: 'Oferta liquidación: últimas unidades del modelo anterior.', descripcio_en: 'Clearance: last units of the previous design.',
      preu: 15, imatges: ['imatges/botiga/banyador-noi-liquidacio/banyador-noi-liquidacio-1.webp', 'imatges/botiga/banyador-noi-liquidacio/banyador-noi-liquidacio-2.webp'], talles: ['8', '10', '12', '14', 'XS', 'S', 'M', 'L', 'XL'] },
  ],
};
