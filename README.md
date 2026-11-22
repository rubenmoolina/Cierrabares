# Cuenta Copas 🍺🍷🍸

App para registrar bebidas alcohólicas (cerveza, vino, cócteles, destilados y otros) y ver estadísticas por tipo, marca, variedad, lugar y mes.

- **Stack:** Expo SDK 58 · React Native 0.88 · TypeScript · react-native-web
- **Plataformas:** iPhone y Android (una sola base de código) y **web instalable (PWA)**
- **Datos:** 100 % locales en cada dispositivo (AsyncStorage en el móvil, localStorage en la web). No hay servidor, ni cuentas, ni red.
- **Idioma:** español.

## Arranque rápido

Requisitos: Node 20 o superior.

```bash
npm install
npm run web        # abre la app en el navegador
npm start          # menú de Expo: pulsa "w" para web, o escanea el QR con Expo Go
npm test           # pruebas de la lógica (estadísticas y CSV)
npm run typecheck  # comprobación de tipos
```

Para probarla en el móvil sin compilar nada: instala **Expo Go** (App Store / Google Play), ejecuta `npm start` y escanea el QR (móvil y ordenador en la misma wifi).

## Estructura

```
App.tsx                    Estado global (lista de bebidas), pestañas y guardado
src/
  types.ts                 Modelo `Drink`, tipos de bebida y variedades sugeridas
  stats.ts                 Todas las estadísticas (funciones puras, con tests)
  csv.ts                   Exportar / importar CSV
  storage.ts               Carga y guardado local
  dates.ts                 Utilidades de fechas
  theme.ts                 Colores
  dialog.ts, exportFile.ts Diálogos y compartir ficheros, con rama distinta para web y móvil
  components/ui.tsx        Componentes reutilizables (Chip, Button, Field, Stars, BarList…)
  screens/                 AddScreen, HistoryScreen, StatsScreen, SettingsScreen
tests/logic.test.ts        Pruebas con node:test
public/                    manifest.json, service worker e iconos de la versión web
scripts/postbuild-web.mjs  Convierte la exportación web en PWA instalable
eas.json                   Perfiles de compilación (APK de Android)
```

La navegación es un simple `useState` de pestañas en `App.tsx`. Si el proyecto crece, lo natural es migrar a **Expo Router** (lo recomienda `AGENTS.md`, que viene de la plantilla de Expo).

## Versión web instalable (PWA)

```bash
npm run build:web      # genera la carpeta dist/
```

`dist/` es una web estática: súbela a cualquier hosting estático **en la raíz de un dominio** (Netlify, Cloudflare Pages, Vercel, un servidor propio…). Las rutas de los ficheros son absolutas (`/_expo/...`), así que no funciona bien dentro de una subcarpeta (por ejemplo, GitHub Pages de un repositorio necesitaría configurar `experiments.baseUrl` en `app.json`).

Instalación en el móvil:

- **iPhone:** abrir la URL en **Safari** → botón Compartir → **Añadir a pantalla de inicio**.
- **Android:** abrir la URL en Chrome → menú ⋮ → **Instalar aplicación** (o "Añadir a pantalla de inicio").

Limitación importante en iPhone: si no se abre la app durante varias semanas, iOS puede borrar los datos locales de las web apps. Por eso existe **Ajustes → Exportar CSV**.

## APK de Android

Se compila en la nube de Expo (EAS), sin instalar Android Studio. Necesita una cuenta gratuita en https://expo.dev.

```bash
npm install
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

La primera vez pregunta si quiere vincular el proyecto a tu cuenta: responde que sí. Al terminar (unos 10–20 min) da un enlace para descargar el `.apk`, que se puede pasar por WhatsApp o enlace. En el Android hay que permitir "instalar apps de orígenes desconocidos" para el navegador o la app desde la que se abra.

El identificador de la app es `com.cuentacopas.app` (en `app.json`). Cámbialo antes de compilar si quieres otro.

## iPhone sin App Store

- **Web instalable** (arriba): gratis y sin cuentas. Es lo más sencillo.
- **TestFlight**: app nativa real, requiere cuenta de Apple Developer (99 $/año): `npx eas-cli build --platform ios --profile production` y `eas submit`.

## Modelo de datos

Cada bebida es un `Drink` (ver `src/types.ts`): `id`, `type`, `brand`, `variety`, `abv?`, `rating?` (1–5), `place?`, `notes?`, `date` (AAAA-MM-DD) y `createdAt`. Se guarda como JSON en la clave `cuenta-copas:drinks:v1`. Si cambias el formato, sube la versión de la clave y añade una migración en `storage.ts`.

Las marcas y variedades se agrupan sin distinguir mayúsculas ni tildes (`normalize` en `stats.ts`), así que "Estrella Galicia" y "estrella galicia" cuentan como la misma.

## Ideas para seguir

- Sincronizar entre dispositivos o compartir recap con amigos (hace falta un backend; Supabase o Firebase serían opciones sencillas).
- Foto de la botella o etiqueta, y escáner de código de barras.
- Precio y gasto total.
- Selector de fecha nativo en lugar del campo de texto.
- Gráficos más ricos (por semana, por día de la semana).
- Migrar la navegación a Expo Router.

## Qué se ha verificado

- `npm test`: 9 pruebas de estadísticas, CSV (ida y vuelta con comas, comillas y saltos de línea) y fechas.
- `npm run typecheck` sin errores.
- La exportación web se probó en Chrome con tamaño de móvil: alta, edición, borrado, persistencia tras recargar, estadísticas, manifiesto y service worker.
- Los bundles de Android e iOS compilan (`expo export`).
- **No** se ha probado en un móvil físico ni se ha compilado el APK.
