# Cierrabares: estado del proyecto

Documento de traspaso para seguir trabajando versión a versión. Última versión cerrada: **2.0.4**. En curso: **2.1.0** (correcciones y pulido; sin APK hasta darla por cerrada).

## Qué es
App personal para anotar bebidas alcohólicas y ver estadísticas. Sin App Store: **PWA** en GitHub Pages (iPhone y cualquiera) y **APK de Android** generado con GitHub Actions. Todos los datos viven en el dispositivo (AsyncStorage / localStorage). Única llamada a internet: consulta opcional de códigos de barras a Open Food Facts. Idioma: español. Quien la usa y prueba no programa; un amigo programador continuará el código.

## Stack
Expo SDK 58, React Native 0.88, TypeScript, react-native-web, react-native-svg, expo-camera, expo-notifications, expo-blur, react-native-view-shot, expo-sharing. Pruebas con `node --test` (20 pruebas en `tests/logic.test.ts`).

## Mapa del código
- `App.tsx`: estado global, pager de 4 pestañas (Añadir, Diario, Resumen, Ajustes), hoja de añadir, escáner, compartir.
- `src/screens/`: `AddScreen`, `AddSheet` (formulario por categoría), `HistoryScreen`, `SummaryScreen`, `SettingsScreen`.
- `src/components/`: `Pager` (deslizar páginas, posición continua `pos`), `TabBar` (arrastrable), `Glass` (fondo y cristal), `Rise` (animación de entrada y bloqueo de clics tras arrastrar), `Share` (tarjeta, hoja y recap), `Scanner`, `Sheet`, `Toast`, `Icon`, `ui`.
- `src/types.ts` (8 categorías: cerveza, vino, chupito, cubata, cóctel, licor + sidra y otros; formatos), `theme.ts` (colores por categoría), `nutrition.ts` (UBE, kcal), `stats.ts`, `summaries.ts` (resúmenes y avisos), `barcode.ts` (Open Food Facts + `classifyProduct`), `csv.ts`, `storage.ts`, `catalog/` (cervezas, vinos, destilados).
- `scripts/postbuild-web.mjs`: convierte el build web en PWA (manifest, service worker, arreglo de altura en iOS).
- `assets/design/`: `make_icons.py` y `render_icons.py` generan todos los iconos (requiere Playwright y Pillow).
- `.github/workflows/android-apk.yml`: compila el APK y lo publica al crear una etiqueta `v*`.

## Decisiones de diseño tomadas (no deshacer sin hablar)
- Fondo en degradados suaves, sin círculos visibles. Tipografía de la app sin cambios.
- Textos aprobados: título «¿Qué te has tomado, cierrabares?»; Cerveza «Elige tu formato»; Chupito «¿Otro, en serio?»; Cóctel «Con nombre propio»; escáner «Rellena la ficha de manera automática con los datos básicos».
- Seis tarjetas en Añadir. Sidra y Otros solo aparecen en Resumen y filtros. Espumosos y cavas son variedades de vino.
- Escáner: tarjeta en «Añadir» (no es una pestaña) y también dentro de cada categoría.
- Término «recap» (nunca «rewind»). Tarjeta: título «Cierrabares, esta/este es tu {semana/mes/año}», segunda línea con el periodo, sin logo, colores por categoría, UBE y kcal, fondo oscuro.
- Icono: vaso con dos hielos algo hundidos, líquido de un solo tono, «+» camuflado.
- Hoja de añadir en dos pasos (rápido a media pantalla, completo al deslizar arriba); «Repetir último» es por categoría. Cerveza: formatos españoles primero y tamaño antes que estilo.
- Una sola exportación en Ajustes con tarjeta de consejo para preguntar a una IA.

## Cómo publicar
1. `git push` a GitHub; etiqueta `v2.0.x` para el APK (Actions → Releases).
2. Web: `npm run build:web` y publicar `dist` en GitHub Pages.
3. En iPhone, cerrar y reabrir la web app (o reinstalarla) para renovar la caché del service worker (versión actual `cierrabares-v5`; súbela cuando cambie algo importante en `public/sw.js`).
4. Cambiar de id de paquete hace que Android trate la app como nueva: los datos de la versión «Cuenta Copas» no pasan solos (exportar CSV y importar).

## Sin verificar en dispositivo real
- Arreglo del hueco inferior en iOS (solo probado en emulación de Chromium).
- Escáner con cámara, consulta a Open Food Facts, notificaciones programadas, imagen al compartir (nativo y web) y compilación del APK en Actions.

## Limitaciones conocidas
- En la web de iPhone no hay notificaciones programadas ni escáner por cámara fiable (según navegador).
- La firma del APK es la de depuración de Expo: vale entre amigos, no para Google Play.
- Chupito y cubata no se pueden deducir de un código de barras (un destilado se guarda como licor).

## Pendiente para 2.1.0
- Confirmar en iPhone real (15 y 6) que desaparece el hueco inferior. Si no, abrir Ajustes, tocar 7 veces la versión y mandar el texto del panel: sirve para decidir si hace falta cambiar `apple-mobile-web-app-status-bar-style` a `black` (obliga a reinstalar la app).
- Probar en móvil la hoja en dos pasos y las estadísticas de cerveza.
- Recoger los fallos nuevos.
