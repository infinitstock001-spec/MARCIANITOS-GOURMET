/* ============================================================
   EDITÁ SOLO ESTE ARCHIVO PARA CAMBIAR PRECIOS, SABORES Y JUEGO
   (guardás y recargás la página)
   ============================================================ */
window.STORE_CONFIG = {
  storeName: "Marcianitos Gourmet",
  // Textos públicos: hablamos del equipo, no de una sola persona.
  owner: "equipo",
  team: "el equipo Marcianitos",
  madeWith: "hechos con amor",

  // WhatsApp en formato internacional (54 = Argentina, 9 = celular)
  whatsapp: "5492613372398",
  whatsappDisplay: "+54 9 261 337-2398",

  zones: ["Fray Luis Beltrán, Mendoza"],
  hours: "todo el día",

  // Alias exacto (con el punto final, como lo escribiste)
  paymentAlias: "facundo501.",

  // Si conseguís un link directo de cobro de MercadoPago, pegalo acá.
  // Vacío = el botón se lo pide al equipo por WhatsApp.
  paymentLink: "",

  // null = se coordina por WhatsApp. Si querés cobrar un extra, poné el número (ej. 500).
  deliveryFee: null,

  currency: "ARS",

  images: {
    menu: "imagenes/sabores.jpeg",
    flyer: "imagenes/flayer.jpeg"
  },

  /* ---------- JUEGO: 1 punto por compra confirmada ---------- */
  game: {
    pointsPerPurchase: 1,

    levels: [
      { points: 0,  name: "Cadete cósmico",  emoji: "👽" },
      { points: 1,  name: "Explorador",       emoji: "🛸" },
      { points: 3,  name: "Capitán",          emoji: "🚀" },
      { points: 5,  name: "Comandante",       emoji: "🌟" },
      { points: 10, name: "Leyenda marciana", emoji: "👑" }
    ],

    // Cambiá estos textos por los premios reales cuando los definas.
    rewards: [
      { points: 3,  reward: "Sorpresa del equipo 🎁" },
      { points: 5,  reward: "Premio especial 🎁" },
      { points: 10, reward: "Combo secreto 👽" }
    ],

    collection: [
      { points: 0,  emoji: "👽", name: "Cadete" },
      { points: 1,  emoji: "🛸", name: "Explorador" },
      { points: 3,  emoji: "🚀", name: "Capitán" },
      { points: 5,  emoji: "🌟", name: "Comandante" },
      { points: 10, emoji: "👑", name: "Leyenda" },
      { points: 15, emoji: "🏆", name: "Campeón cósmico" }
    ],

    // Misiones rotativas diarias (no dan puntos extra: 1 compra = 1 punto).
    missions: [
      { text: "Hoy: probá el licuado de Frutilla 🍓", productId: "licuado-frutilla", minQty: 1 },
      { text: "Hoy: pedí un Oreo bien cremoso 🍪", productId: "licuado-oreo", minQty: 1 },
      { text: "Hoy: banana split para compartir 🍌", productId: "licuado-banana-split", minQty: 1 },
      { text: "Hoy: chocolate para despegar 🍫", productId: "licuado-chocolate", minQty: 1 },
      { text: "Hoy: despertá con frappé de café ☕", productId: "licuado-cafe", minQty: 1 },
      { text: "Hoy: dos licuados y un marcianito 🚀", minQtyTotal: 3 },
      { text: "Hoy: llevá banana y frutilla 🍌🍓", minQtyTotal: 2 }
    ]
  },

  products: [
    /* ---- LICUADOS: $2.800 cada uno (6 sabores) ---- */
    { id: "licuado-banana-split", category: "licuados", name: "Banana Split",  description: "Banana, frutilla, chocolate y crema en un solo vaso.", price: 2800, emoji: "🍨", accent: "lime",   badge: "Sabor", image: "imagenes/licuado-banana-split.svg" },
    { id: "licuado-oreo",         category: "licuados", name: "Oreo",          description: "Cookies y crema, bien cremoso y con pedacitos.",    price: 2800, emoji: "🍪", accent: "violet", badge: "Sabor", image: "imagenes/licuado-oreo.svg" },
    { id: "licuado-chocolate",    category: "licuados", name: "Chocolate",     description: "Chocolate intenso, estilo frappé de heladería.",     price: 2800, emoji: "🍫", accent: "violet", badge: "Sabor", image: "imagenes/licuado-chocolate.svg" },
    { id: "licuado-frutilla",     category: "licuados", name: "Frutilla",      description: "Frutilla fresca, rosa y bien cremosa.",              price: 2800, emoji: "🍓", accent: "pink",   badge: "Sabor", image: "imagenes/licuado-frutilla.svg" },
    { id: "licuado-banana",       category: "licuados", name: "Banana",        description: "Banana cremosa, clásica y siempre bien fresca.",     price: 2800, emoji: "🍌", accent: "lime",   badge: "Sabor", image: "imagenes/licuado-banana.svg" },
    { id: "licuado-cafe",         category: "licuados", name: "Café",          description: "Café frappé, bien frío y cremoso.",                  price: 2800, emoji: "☕", accent: "violet", badge: "NUEVO ☕", badgeTone: "new", featured: true, image: "imagenes/licuado-cafe.svg" },

    /* ---- MARCIANITOS CREMOSOS: $1.500 ---- */
    { id: "marcianito-crema-oreo", category: "marcianitos", line: "crema", name: "Marcianito crema Oreo",                     description: "Oreo con pedacitos de galleta.",          price: 1500, emoji: "🛸", accent: "lime",   badge: "Crema" },
    { id: "marcianito-crema-ddl",  category: "marcianitos", line: "crema", name: "Marcianito crema dulce de leche con banana", description: "Dulce de leche con banana, combo perfecto.", price: 1500, emoji: "🍌", accent: "violet", badge: "Crema" },
    // Antes era de agua: ahora pasó a la línea cremosa de $1.500.
    { id: "marcianito-agua-mantecol", category: "marcianitos", line: "crema", name: "Mantecol",            description: "Maní y dulce, ahora bien cremoso.", price: 1500, emoji: "🥜", accent: "violet", badge: "AHORA CREMOSO", badgeTone: "new" },
    // Antes era de agua: ahora es cremoso con chocolate y se llama UVA CON CHOCOLATE.
    { id: "marcianito-agua-uva",      category: "marcianitos", line: "crema", name: "UVA CON CHOCOLATE", description: "Uva bañada en chocolate cremoso.",   price: 1500, emoji: "🍇", accent: "violet", badge: "AHORA CREMOSO", badgeTone: "new" }, image:"imagenes"/Marcianitos-Gourmet-licuados-frappes.png"}

    /* ---- MARCIANITOS DE AGUA: $1.000 ---- */
    { id: "marcianito-agua-limon",    category: "marcianitos", line: "agua", name: "Marcianito agua limón",    description: "Ligero y refrescante.",       price: 1000, emoji: "🍋", accent: "lime", badge: "Agua" },
    { id: "marcianito-agua-galactico",category: "marcianitos", line: "agua", name: "Marcianito agua galáctico",description: "El favorito de la nave.",     price: 1000, emoji: "🌌", accent: "sky",  badge: "Agua" },
    { id: "marcianito-agua-frutilla", category: "marcianitos", line: "agua", name: "Marcianito agua frutilla", description: "Clásico que siempre vuelve.", price: 1000, emoji: "🍓", accent: "pink", badge: "Agua" }
  ]
};
