This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm test` and `npm run typecheck` before declaring any task done.

## Navigation

This app does **not** use Expo Router: `App.tsx` holds the state and `src/components/Pager.tsx` moves between the four tabs. Do not migrate it without asking.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Normas del dueño del proyecto (Cierrabares)

El dueño no programa y habla español. Un amigo programador continuará el código.

- Responde en **español sencillo y conciso**. Explica los pasos de GitHub uno a uno, sin dar nada por sabido.
- **Avisa antes de tocar GitHub** (lanzar workflows, renombrar, cambiar visibilidad, borrar o reemplazar Releases) y espera el OK. Subir cambios de código ya pedidos es normal.
- **No compiles el APK** (`android-apk.yml`) sin que el dueño diga que la versión está cerrada. Para probar se usa la web.
- **Sé honesto con lo no probado**: di siempre qué no se ha podido comprobar en un móvil real (iPhone, Android, APK).
- Antes de proponer un cambio de nombre, dirección o ruta de la web, explica qué se rompe (`baseUrl` en `app.json`, enlaces, datos de los usuarios).
- Los datos de los usuarios viven solo en su dispositivo. Cualquier cambio que pueda perderlos se explica antes, con la opción de exportar el CSV.
- Para dudas de dirección de la web: `https://rubenmoolina.github.io/Cierrabares/`. Los APK están en las Releases del repositorio; se conservan las versiones antiguas.
- **Textos cortos.** En la interfaz se habla de «web» o «APK», no de iPhone o Android: la web se usa en los dos.
- **Enseña una captura antes de subir** un cambio de estructura o de tamaño. Se sube a `main` cuando el dueño lo dice.
- El Cóctel es naranja y el Chupito verde azulado: no los acerques a otros colores.
- No escribas contenido satírico ni insultante sobre personas reales con nombre.
