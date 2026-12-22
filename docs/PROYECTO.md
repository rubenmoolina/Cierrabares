# Cierrabares: estado del proyecto

Documento de traspaso para seguir trabajando versión a versión. Versión actual: **2.1.0** (la 2.0.5 no llegó a publicarse como APK).

## Qué es
App personal para anotar bebidas alcohólicas y ver estadísticas. Sin App Store: **PWA** en GitHub Pages (iPhone y cualquiera) y **APK de Android** generado con GitHub Actions. Todos los datos viven en el dispositivo (AsyncStorage / localStorage). Solo sale a internet para consultar Open Food Facts (código de barras o búsqueda por nombre, cuando se pide) y para descargar el catálogo extra de la propia web. Idioma: español. Quien la usa y prueba no programa; un amigo programador continuará el código.

## Stack
Expo SDK 58, React Native 0.88, TypeScript, react-native-web, react-native-svg, expo-camera, expo-notifications, expo-blur, react-native-view-shot, expo-sharing. Pruebas con `npm test` (carpeta `tests/`).

## Mapa del código
- `App.tsx`: estado global, pager de 4 pestañas (Añadir, Diario, Resumen, Ajustes), hoja de añadir, escáner, compartir.
- `src/screens/`: `AddScreen`, `AddSheet` (formulario por categoría), `HistoryScreen`, `SummaryScreen`, `SettingsScreen`.
- `src/components/`: `Pager` (deslizar páginas, posición continua `pos`), `TabBar` (arrastrable), `Glass` (fondo y cristal), `Rise` (animación de entrada y bloqueo de clics tras arrastrar), `Share` (tarjeta, hoja y recap), `Scanner`, `Sheet`, `Toast`, `Icon`, `ui`, `Lupa` (cristal que se desliza en la barra y los selectores, solo web), `Bubble`, `Toggle`, `SaveButton`, `RepeatMark` y `HapticTap` (vibración en iPhone).
- `src/types.ts` (8 categorías: cerveza, vino, chupito, cubata, cóctel, licor + sidra y otros; formatos), `theme.ts` (colores por categoría), `nutrition.ts` (UBE, kcal), `stats.ts`, `summaries.ts` (resúmenes y avisos), `barcode.ts` (Open Food Facts + `classifyProduct`), `csv.ts`, `storage.ts`, `backup.ts` (aviso de copia), `asco.ts` y `nights.ts` (Ascómetro), `drinkable.ts` (qué se puede apuntar), `limits.ts` (topes), `cells.ts` (casillas de los selectores), `catalog/` (cervezas, vinos, destilados).
- `scripts/postbuild-web.mjs`: convierte el build web en PWA (manifest, service worker, arreglo de altura en iOS).
- `assets/design/`: `logo.jpg` (original del logo) y `arranque.webp` (dibujo de la pantalla de arranque). Los iconos de `assets/` y `public/` salen de ese original.
- `.github/workflows/android-apk.yml`: compila el APK y lo publica al crear una etiqueta `v*`.

## Decisiones de diseño tomadas (no deshacer sin hablar)
- Fondo en degradados suaves, sin círculos visibles. Poppins solo en títulos y cifras grandes (web); el resto, la letra del sistema.
- Textos aprobados: título «¿Qué te has tomado, cierrabares?»; Cerveza «Elige tu formato»; Chupito «¿Otro, en serio?»; Cóctel «Con nombre propio»; escáner «Rellena la ficha de manera automática con los datos básicos».
- Seis tarjetas en Añadir. Sidra y Otros solo aparecen en Resumen y filtros. Espumosos y cavas son variedades de vino.
- Escáner: tarjeta en «Añadir» (no es una pestaña) y también dentro de cada categoría.
- Término «recap» (nunca «rewind»). La tarjeta de compartir es el «Informe de daños»: total, litros, UBE y kcal, reparto por colores, lo más pedido y el Ascómetro, siempre sobre fondo oscuro.
- Icono: vaso de cristal con luna, palotes y barras, sobre fondo negro.
- Hoja de añadir en dos pasos (rápido a media pantalla, completo al deslizar arriba); «Repetir último» es por categoría. Cerveza: formatos españoles primero y tamaño antes que estilo.
- Cuando algo se despliega, la respuesta es el propio movimiento (flecha, panel y página), no un destello en la fila.
- El Resumen da detalle solo de la cerveza; del resto, una lista de lo que más se repite. Los carajillos van con los licores.
- Una sola exportación en Ajustes con tarjeta de consejo para preguntar a una IA.

## Cómo publicar
1. Web: subir a `main` la publica sola en GitHub Pages (`deploy-web.yml`).
2. APK: crear una etiqueta `v2.x.x`; Actions la compila y la deja en Releases (`android-apk.yml`).
3. En iPhone, cerrar y reabrir la web app (o reinstalarla) para renovar la caché del service worker (el nombre está en `CACHE`, dentro de `public/sw.js`; súbelo cuando cambie algo importante ahí).
4. Cambiar de id de paquete hace que Android trate la app como nueva: los datos de la versión «Cuenta Copas» no pasan solos (exportar CSV y importar).

## Comprobado y sin comprobar
- En un iPhone real, con la web instalada: apuntar, vibración, barra, lupa, fichas y teclado, importar copia y Resumen.
- Sin comprobar en un móvil real: la APK 2.1.0, las notificaciones programadas y la vibración de las chapas en la web de Android.

## Limitaciones conocidas
- En la web no hay notificaciones programadas: harían falta un servidor y permisos.
- En iPhone solo vibra lo que nace de un toque; las chapas, no.
- La firma del APK es la de depuración de Expo, que es pública: vale entre amigos (siempre con el enlace de Releases), no para una tienda.
- Chupito y cubata no se pueden deducir de un código de barras (un destilado se guarda como licor).
- Ajustes: tocando 7 veces la versión sale un panel con medidas de la pantalla, útil si algo se ve descolocado.

## Ideas pendientes
- `AddSheet.tsx` y `ui.tsx` son largos: se podrían partir, sin prisa.
- Quitar «Carajillo» de la lista de cócteles, que ya está en Licor.
