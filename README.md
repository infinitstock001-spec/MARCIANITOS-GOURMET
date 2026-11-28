# Marcianitos Gourmet — web con juego de puntos y panel admin

Web para licuados frappé y marcianitos gourmet **hechos con amor por el equipo**. Incluye carta con imágenes, carrito, pedido por WhatsApp, alias de MercadoPago, juego de **1 punto por compra confirmada** y un **panel de administración** que ve los puntos de todos los jugadores.

## Cómo verla

### Recomendado (con panel y puntos centralizados)

Doble clic en **`INICIAR.bat`**. Levanta el servidor y abre:

- Tienda: `http://localhost:3000/`
- Panel: `http://localhost:3000/admin.html`
- PIN por defecto: **`marcianitos`** (cambialo en `server.js` o con la variable `ADMIN_PIN`)

Si preferís la terminal:

```powershell
node server.js
```

También podés abrir `index.html` con doble clic, pero en ese modo **no hay panel ni sincronización**: los puntos quedan solo en ese navegador.

## Panel de administración

`admin.html` muestra:

- Jugadores, ID, puntos, nivel, cantidad de compras y última compra.
- Detalle de cada compra: código `FACU-XXXX`, ítems, fecha y puntos sumados.
- Buscador por nombre, ID o código de pedido y orden por puntos/fecha/nombre.
- KPIs: jugadores, puntos totales, compras registradas y jugadores con puntos.
- Exportación a CSV y actualización automática cada 20 segundos.

Los datos se guardan en **`data/points.json`**. El cliente envía cada punto confirmado a `POST /api/players`; el panel lee `GET /api/admin/players` con el PIN en la cabecera `x-admin-pin`.

> El PIN está en `server.js`, no en el navegador. Cambialo antes de exponer el panel a internet. Para uso real conviene además servir HTTPS y poner un reverse proxy con autenticación.

## Los 10 arreglos originales

1. **Sabores finales:** Banana Split, Oreo, Chocolate, Frutilla, Banana y Café.
2. **Imagen por licuado:** frappé SVG con el color de cada sabor.
3. **Checkout en dos pasos:** se abre WhatsApp y recién se suma el punto con **"Ya lo envié, sumar punto"**.
4. **Punto por código de pedido:** cada código `FACU-XXXX` suma una sola vez; se puede repetir el mismo pedido otro día.
5. **Datos de entrega:** nombre y dirección obligatorios, teléfono opcional; se guardan para no reescribirlos.
6. **Totales claros:** Productos, Delivery y Total final. `deliveryFee: null` = a coordinar.
7. **Racha diaria:** calculada desde el historial real de pedidos.
8. **Limpieza de código:** sin lógica vieja de "A consultar" y con precios en todos los productos.
9. **SEO y redes:** `og:image`, `twitter:card`, `aria-label` en la galería y datos estructurados.
10. **Imágenes y accesibilidad:** lazy loading, `width`/`height`, alt descriptivos y saneamiento de datos.

## 5 ajustes de pulido y marketing

1. Hero con chip **"NUEVO · Frappé de café ☕"** y copia centrada en el beneficio: 1 punto por compra.
2. Etiquetas que venden: **"NUEVO ☕"** en Café y **"AHORA CREMOSO"** en Mantecol y UVA CON CHOCOLATE.
3. Frappés con `object-fit: contain` y fondo radial: ya no se cortan; Café tiene tarjeta destacada.
4. Navegación móvil deslizable en vez de oculta.
5. FAQ nuevas, título/descripción mejorados y datos estructurados de negocio.

## 5 mejoras nuevas

1. **Voz de equipo:** saqué "hecho por Facu" de todos los textos visibles. Ahora dice **"hechos con amor"**, "Atención directa con el equipo" y premios "del equipo". Los mensajes de WhatsApp saludan al equipo.
2. **Panel admin con puntos reales por usuario:** servidor Node sin dependencias, PIN, tabla, búsqueda, CSV y sincronización automática al confirmar cada punto.
3. **Sugerencia de venta cruzada en el carrito:** si el pedido no tiene licuado sugiere el Café; si no tiene marcianito sugiere Mantecol. Se suma con un clic.
4. **Carrito más accesible:** al abrir, el foco va al primer campo; `Escape` cierra y devuelve el foco al botón que lo abrió; `aria-modal` para lectores de pantalla.
5. **Atajo de acceso rápido + SEO extra:** botón "volver arriba", `manifest.webmanifest` con ícono para agregar a la pantalla de inicio y esquema `FAQPage` para Google.

## Sabores y precios

**Licuados frappé — $2.800 c/u:** Banana Split, Oreo, Chocolate, Frutilla, Banana y Café.

**Marcianitos cremosos — $1.500 c/u:** Oreo con pedacitos de galleta; dulce de leche con banana; Mantecol; UVA CON CHOCOLATE.

**Marcianitos de agua — $1.000 c/u:** limón, galáctico y frutilla.

> En la cartilla en imagen figura el agua a $1.080; dejé $1.000 porque es el precio que me pasaste antes. Cambialo en `config.js` si querés el de la imagen.

## Imágenes

Las imágenes de licuados son ilustraciones SVG con el color exacto de cada sabor (`imagenes/licuado-*.svg`). Si conseguís fotos reales, reemplazás los archivos por el mismo nombre y listo. La cartilla y el flyer siguen en "Así se ve nuestra cartilla".

## Juego

- El cliente escribe su nombre y recibe un ID `MARC-XXXX`.
- Cada compra confirmada suma 1 punto y queda en el panel con su código de pedido.
- Hay niveles, colección, misiones diarias, racha, premios, confeti e historial.
- Si se cierra la página antes de confirmar, el `pending` sigue vigente 7 días.

## Editar todo

- **`config.js`**: WhatsApp, zona, horarios, alias, `paymentLink`, `deliveryFee`, productos, imágenes, niveles, premios, misiones y texto de equipo.
- **`server.js`**: puerto, host y PIN del panel.
- El servidor no necesita `npm install`: usa solo módulos incluidos en Node.

## Archivos

- `index.html`, `styles.css`, `app.js`: tienda.
- `config.js`: datos y reglas del juego.
- `server.js`, `admin.html`, `admin.css`, `admin.js`: panel y punto centralizado de datos.
- `INICIAR.bat`: arranque con un clic en Windows.
- `manifest.webmanifest`, `imagenes/icon.svg`: acceso rápido.
- `data/points.json`: puntos de todos los jugadores (se crea solo).
- `imagenes/`: cartilla, flyer y frappés SVG.

## Publicar

- Para **solo la carta**: cualquier hosting estático sirve `index.html`, `styles.css`, `app.js`, `config.js` e `imagenes/`.
- Para **panel y puntos centralizados**: necesitás un hosting con Node (o un contenedor) que corra `node server.js`. Poné un PIN fuerte y HTTPS.
