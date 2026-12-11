# Cierrabares

Una app para apuntar lo que bebes y ver tus números: cuánto, cuándo y de qué. Funciona en iPhone y Android, sin cuentas y sin servidor: **todo se guarda solo en tu dispositivo**.

## Qué puedes hacer

- **Anotar en dos toques.** Elige la bebida (cerveza, vino, chupito, cubata, cóctel o licor), rellena lo que quieras y listo. Todo es opcional.
- **Autocompletar** marcas, referencias y graduaciones desde un catálogo incluido en la app.
- **Escanear el código de barras** de una botella o lata y rellenar la ficha con los datos básicos, con la categoría detectada automáticamente.
- **Revisar tu diario** por días, con búsqueda y filtros por tipo. Edita, repite o borra con «Deshacer».
- **Ver tus resúmenes** de la semana, el mes, el año o todo el historial: totales, gráficos, marcas favoritas, mezclas y estimación de UBE, kcal y litros.
- **Compartir tu recap** como tarjeta o como historias animadas.
- **Recibir avisos** cuando haya un resumen nuevo.
- **Llevarte tus datos**: exporta e importa una copia en CSV, y pásasela a tu IA de confianza si quieres sacar más métricas.

Las cifras de alcohol y calorías son estimaciones orientativas y no sustituyen el consejo médico.

## Instalarla

**iPhone** (sin App Store): abre la web de la app en Safari, pulsa Compartir y elige **Añadir a pantalla de inicio**.

**Android:** descarga el `.apk` de la sección [Releases](../../releases) e instálalo (puede que tengas que permitir instalar apps de orígenes desconocidos). También puedes abrir la web en Chrome y elegir **Instalar aplicación**.

Tus datos se quedan en el dispositivo. Si cambias de móvil o borras los datos del navegador, antes usa **Ajustes → Tus datos → Exportar copia**.

## Para desarrolladores

Hecha con Expo (SDK 58), React Native y TypeScript; la web se genera con react-native-web.

```bash
npm install
npm run web         # la app en el navegador
npm test            # pruebas de la lógica
npm run typecheck
```

Más detalles en [docs/DESARROLLO.md](docs/DESARROLLO.md) (estructura, catálogo, compilación y publicación) y [docs/PROYECTO.md](docs/PROYECTO.md) (decisiones de diseño y estado). Historial de versiones en [CHANGELOG.md](CHANGELOG.md).

## Datos de terceros

El escáner consulta [Open Food Facts](https://world.openfoodfacts.org), la única conexión a internet de la app, y solo cuando escaneas un código.
