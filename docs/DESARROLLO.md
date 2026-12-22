# Guía de desarrollo y publicación

Detalles técnicos de Cierrabares. Para el estado del proyecto y las decisiones de diseño, ver [PROYECTO.md](PROYECTO.md).

## Qué hace

1. **Añadir por fases.** Fase 1: se elige el tipo (cerveza, vino, chupito, cubata, cóctel, licor). Fase 2: hoja con los campos propios de ese tipo. Todo es opcional.
2. **Autocompletado.** Buscador sobre un catálogo incluido en la app (`src/catalog/`) que rellena marca, referencia, estilo, denominación, graduación y cantidad.
3. **Código de barras** (cerveza, vino, chupito, licor). Se escribe o se escanea con la cámara y se consulta [Open Food Facts](https://world.openfoodfacts.org). En la web usa el lector del navegador si lo tiene (Chrome en Android) y, si no, el de la librería de cámara (Safari).
4. **Diario** agrupado por días, con búsqueda, filtro por tipo, editar, repetir y borrar (con "Deshacer").
5. **Resumen** de la noche, el finde, la semana, el mes, el año (**Recap**) y todo el historial: totales, gráfico, tipos, favoritos, detalle de cerveza, lo más repetido de cada bebida, lugares, mejores valoradas, y estimación de UBE, kcal y litros.
6. **Avisos de resumen.**
   - Dentro de la app (web y móvil): al abrir aparece un aviso de cristal si hay un resumen nuevo sin ver (semana y mes anteriores; recap del 24 de diciembre al 31 de enero) y un punto rojo en la pestaña.
   - Notificaciones del sistema, **solo en la app nativa** (`src/notifications.ts`): lunes 10:00, día 1 a las 10:00 y 24 de diciembre a las 20:00. En la web de iPhone no se pueden programar sin un servidor.
7. **Copia de seguridad** exportando/importando CSV (acepta también los CSV de la versión 1).

## Arranque rápido

Requisitos: Node 20 o superior.

```bash
npm install
npm run web        # la app en el navegador
npm start          # menú de Expo: "w" para web, o QR con Expo Go
npm test           # pruebas de la lógica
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
  components/                Glass y Bubble (cristal), Lupa, Icon (SVG propios), Sheet, Toast, TabBar, Pager, Share, Scanner, ui
  screens/                   AddScreen, AddSheet, HistoryScreen, SummaryScreen, SettingsScreen
tests/                       Pruebas con node:test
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

Para ampliar el catálogo, ver [CATALOGO.md](CATALOGO.md).

## Versión web instalable (PWA)

```bash
npm run build:web      # genera dist/
```

`dist/` es una web estática. Al subir a `main` se publica sola en GitHub Pages; para otro alojamiento, ajusta `experiments.baseUrl` en `app.json`. Instalación:

- **iPhone:** abrir en **Safari** → Compartir → **Añadir a pantalla de inicio**.
- **Android:** abrir en Chrome → menú ⋮ → **Instalar aplicación**.

En iPhone, si no se abre la app durante semanas, iOS puede borrar los datos locales. Por eso existe **Ajustes → Exportar copia**.

## APK de Android

Hay dos caminos. El habitual es el B.

### A. Prueba rápida (el más rápido, sin GitHub)

Opción rápida, sin configurar GitHub.

```bash
npm install
npx eas-cli login          # cuenta gratuita en https://expo.dev
npx eas-cli build --platform android --profile preview
```

En 10-20 minutos da un enlace y un QR para descargar el `.apk`. Se puede mandar el enlace tal cual a otros móviles.

- **Actualizar:** no hace falta. Si hay una versión nueva, se hace otra compilación y se instala encima. Si Android se queja, basta desinstalar y volver a instalar; se pierden los datos del móvil, así que antes **Ajustes → Exportar copia**.
- Los enlaces de EAS pueden caducar. Para repartir de forma estable, usa el camino B.
- Todavía más rápido y sin APK: `npx expo start --tunnel` y abrir la app con **Expo Go** (solo mientras el ordenador esté encendido y en marcha el comando).

### B. GitHub Actions (APK automático, sin cuenta de Expo)

El flujo `.github/workflows/android-apk.yml` compila el APK en los servidores de GitHub.

1. Sube el proyecto a un repositorio de GitHub (público, o privado si solo lo van a descargar personas invitadas).
2. **Prueba:** pestaña *Actions* → *Android APK* → *Run workflow*. El APK queda como artefacto de esa ejecución durante 30 días.
3. **Para repartir:** `git tag v2.1.0 && git push origin v2.1.0`. El APK se publica en *Releases* con un enlace de descarga estable.

El número de versión de Android sube solo en cada ejecución, así que cada APK nuevo se puede instalar encima del anterior **si todos se han compilado con este flujo**, porque comparten la misma clave de firma. Esa clave es la de depuración de la plantilla de Expo: vale para repartir entre amigos, no para Google Play. Para Play, o para una clave propia, hay que configurar una firma de producción (con EAS o con un `keystore` guardado en los *secrets* del repositorio).

Si la compilación falla por la versión de Java, cambia `java-version` en el flujo (se usa 17).

### En cada Android

- Permitir "instalar apps de orígenes desconocidos" para la app desde la que se abre el archivo.
- Google Play Protect puede avisar de que no conoce la app. Se puede instalar igualmente.
- WhatsApp a veces bloquea los `.apk`: mejor enviar un enlace o un `.zip`.

### iPhone nativo

Requiere cuenta de Apple Developer (99 $/año): `npx eas-cli build --platform ios --profile production` y `eas submit` (TestFlight). Sin eso, usar la web instalable. El identificador es `com.cierrabares.app` (en `app.json`).

Lo comprobado y lo que falta por comprobar en móviles reales está en [PROYECTO.md](PROYECTO.md).
