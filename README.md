# Cuenta Copas

App para registrar bebidas alcohólicas y ver estadísticas y resúmenes por semana, mes y año.

- **Stack:** Expo SDK 58 · React Native 0.88 · TypeScript · react-native-web
- **Plataformas:** iPhone y Android (una sola base de código) y **web instalable (PWA)**
- **Datos:** 100 % locales en cada dispositivo (AsyncStorage). Sin servidor ni cuentas. La única llamada a internet es la consulta opcional de códigos de barras.
- **Idioma:** español. **Tema:** claro y oscuro automáticos.

## Qué hace

1. **Añadir por fases.** Fase 1: se elige el tipo (cerveza, vino, chupito, cubata, cóctel, licor). Fase 2: hoja con los campos propios de ese tipo. Todo es opcional.
2. **Autocompletado.** Buscador sobre un catálogo incluido en la app (`src/catalog/`) que rellena marca, referencia, estilo, denominación, graduación y cantidad.
3. **Código de barras** (cerveza, vino, chupito, licor). Se escribe o se escanea con la cámara y se consulta [Open Food Facts](https://world.openfoodfacts.org). En la web solo hay escáner si el navegador tiene `BarcodeDetector` (Chrome en Android); en Safari de iPhone se escribe el código.
4. **Diario** agrupado por días, con búsqueda, filtro por tipo, editar, repetir y borrar (con "Deshacer").
5. **Resumen** semanal, mensual, anual (**Rewind**) y de todo el historial: totales, gráfico, tipos, marcas, variedades, mezclas, lugares, mejores valoradas, y estimación de UBE, kcal y litros.
6. **Avisos de resumen.**
   - Dentro de la app (web y móvil): al abrir aparece un aviso de cristal si hay un resumen nuevo sin ver (semana y mes anteriores; rewind del 1 de diciembre al 31 de enero) y un punto rojo en la pestaña.
   - Notificaciones del sistema, **solo en la app nativa** (`src/notifications.ts`): lunes 10:00, día 1 a las 10:00 y 31 de diciembre a las 20:00. En la web de iPhone no se pueden programar sin un servidor.
7. **Copia de seguridad** exportando/importando CSV (acepta también los CSV de la versión 1).

## Arranque rápido

Requisitos: Node 20 o superior.

```bash
npm install
npm run web        # la app en el navegador
npm start          # menú de Expo: "w" para web, o QR con Expo Go
npm test           # 16 pruebas de la lógica
npm run typecheck
```

Expo Go sirve para probar casi todo. La cámara y las notificaciones programadas funcionan mejor en una build de desarrollo.

## Estructura

```
App.tsx                      Estado global, pestañas, hoja de fases, avisos
src/
  types.ts                   Modelo `Drink`, tipos, formatos y variedades rápidas
  nutrition.ts               UBE, kcal y valores típicos (todo marcado como estimado)
  stats.ts                   Estadísticas (funciones puras, con tests)
  summaries.ts               Periodos, columnas del gráfico y avisos pendientes
  csv.ts / storage.ts        Exportar-importar y persistencia (con migración de tipos antiguos)
  barcode.ts                 Consulta a Open Food Facts
  notifications.ts           Notificaciones locales (solo nativo)
  catalog/                   Cervezas, vinos, destilados, chupitos, mezclas y cócteles
  theme.ts                   Paleta clara/oscura y color de cada tipo de bebida
  components/                Glass (cristal), Icon (SVG propios), Sheet, Toast, TabBar, Scanner, ui
  screens/                   AddScreen, AddSheet, HistoryScreen, SummaryScreen, SettingsScreen
tests/logic.test.ts          Pruebas con node:test
public/ scripts/             Manifiesto, service worker y postproceso de la PWA
eas.json                     Perfiles de compilación (APK)
```

### Sobre el aspecto "Liquid Glass"

El Liquid Glass real de iOS 26 solo existe en SwiftUI/UIKit. Aquí se imita con `src/components/Glass.tsx`: fondo de manchas de color suavizadas que cambia con el tipo de bebida, paneles translúcidos con desenfoque (`expo-blur` en móvil, `backdrop-filter` en web), borde con brillo y sombra suave. Si más adelante se quiere el efecto nativo, Expo ofrece `expo-glass-effect` para iOS 26 (requiere build nativa).

## Catálogo

Ver `src/catalog/SOURCES-*.md`.

- **Cervezas y vinos:** investigados en web. La graduación solo aparece cuando se confirmó en una fuente; el resto se deja vacía.
- **Destilados, licores y chupitos:** lista de marcas habituales en España **sin graduación**. La app usa una graduación típica por categoría (`src/nutrition.ts`) y la marca como estimada. No se ha contrastado con rankings de ventas.
- **Cócteles:** graduación y mililitros aproximados calculados a partir de recetas estándar. Son orientativos y editables.

Para ampliar el catálogo basta con añadir objetos a los arrays de `src/catalog/*.ts`.

## Versión web instalable (PWA)

```bash
npm run build:web      # genera dist/
```

`dist/` es una web estática: súbela a un hosting estático **en la raíz de un dominio** (Netlify, Cloudflare Pages, Vercel…). Instalación:

- **iPhone:** abrir en **Safari** → Compartir → **Añadir a pantalla de inicio**.
- **Android:** abrir en Chrome → menú ⋮ → **Instalar aplicación**.

En iPhone, si no se abre la app durante semanas, iOS puede borrar los datos locales. Por eso existe **Ajustes → Exportar CSV**.

## APK de Android

Hay dos caminos. Ninguno se ha ejecutado todavía: el entorno donde se desarrolló no tenía acceso a los servidores de Android ni de Expo. Lo comprobado es que `npx expo prebuild --platform android` genera el proyecto nativo sin errores, con permiso de cámara y sin micrófono.

### A. Prueba rápida (el más rápido, sin GitHub)

Para enseñarla a un amigo y ya está. No hace falta pensar en actualizaciones.

```bash
npm install
npx eas-cli login          # cuenta gratuita en https://expo.dev
npx eas-cli build --platform android --profile preview
```

En 10-20 minutos da un enlace y un QR para descargar el `.apk`. Se puede mandar el enlace tal cual a otros móviles.

- **Actualizar:** no hace falta. Si hay una versión nueva, se hace otra compilación y se instala encima. Si Android se queja, basta desinstalar y volver a instalar; se pierden los datos del móvil, así que antes **Ajustes → Exportar CSV**.
- Los enlaces de EAS pueden caducar. Para repartir de forma estable, usa el camino B.
- Todavía más rápido y sin APK: `npx expo start --tunnel` y abrir la app con **Expo Go** (solo mientras el ordenador esté encendido y en marcha el comando).

### B. GitHub Actions (APK automático, sin cuenta de Expo)

El flujo `.github/workflows/android-apk.yml` compila el APK en los servidores de GitHub.

1. Sube el proyecto a un repositorio de GitHub (público, o privado si solo lo van a descargar personas invitadas).
2. **Prueba:** pestaña *Actions* → *Android APK* → *Run workflow*. El APK queda como artefacto de esa ejecución durante 30 días.
3. **Para repartir:** `git tag v2.0.1 && git push --tags`. El APK se publica en *Releases* con un enlace de descarga estable.

El número de versión de Android sube solo en cada ejecución, así que cada APK nuevo se puede instalar encima del anterior **si todos se han compilado con este flujo**, porque comparten la misma clave de firma. Esa clave es la de depuración de la plantilla de Expo: vale para repartir entre amigos, no para Google Play. Para Play, o para una clave propia, hay que configurar una firma de producción (con EAS o con un `keystore` guardado en los *secrets* del repositorio).

Si la compilación falla por la versión de Java, cambia `java-version` en el flujo (se usa 17).

### En cada Android

- Permitir "instalar apps de orígenes desconocidos" para la app desde la que se abre el archivo.
- Google Play Protect puede avisar de que no conoce la app. Se puede instalar igualmente.
- WhatsApp a veces bloquea los `.apk`: mejor enviar un enlace o un `.zip`.

### iPhone nativo

Requiere cuenta de Apple Developer (99 $/año): `npx eas-cli build --platform ios --profile production` y `eas submit` (TestFlight). Sin eso, usar la web instalable. El identificador es `com.cuentacopas.app` (en `app.json`).

## Qué se ha verificado y qué no

- Verificado: `npm test` (16 pruebas), `npm run typecheck`, los bundles de web, Android e iOS compilan, y en Chrome con tamaño de móvil (claro y oscuro): fases de añadir, autocompletado del catálogo, importación, persistencia, aviso y navegación de resúmenes, diario, edición.
- **No verificado:** ejecución en un móvil real, escáner con cámara, notificaciones programadas, la consulta a Open Food Facts (el entorno de desarrollo no tenía acceso a internet para probarla; el formato de respuesta se ha implementado según la documentación) y compilación del APK.
- Las cifras de UBE y kcal son estimaciones orientativas, no información médica.

## Ideas para seguir

- Sincronizar o compartir resúmenes entre amigos (requiere backend).
- Foto de la etiqueta y relleno de la ficha con IA, con revisión del usuario.
- Precio y gasto total.
- Selector de fecha nativo.
- Migrar la navegación a Expo Router.
