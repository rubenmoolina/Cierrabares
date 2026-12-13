Cierrabares 🍻

Una app para apuntar lo que bebes y ver tus números: cuánto, cuándo y de qué. Funciona en iPhone y Android, sin cuentas, sin anuncios y sin servidor: todo se guarda solo en tu dispositivo.

Qué puedes hacer
Anotar en dos pasos. Elige la bebida (cerveza, vino, chupito, cubata, cóctel o licor) y guarda. Si quieres más precisión, abre «Más detalles». Todo es opcional.
Buscar en un catálogo amplio de cervezas, vinos, cavas, sidras, vermuts, licores, chupitos y cócteles. Perdona erratas y acentos. Si algo no está, lo escribes y la próxima vez ya aparece; también puedes buscarlo en internet.
Escanear el código de barras de una botella o lata para rellenar la ficha.
Revisar el diario por días, con búsqueda y filtros por tipo. Edita, repite o borra con «Deshacer».
Ver resúmenes de la noche, el finde, la semana, el mes, el año o todo el historial: totales, gráficos, marcas favoritas, mezclas y estimaciones de UBE, calorías y litros.
Compararte con Europa y subir de rango en el Ascómetro, con chapas, motes y alguna sorpresa escondida.
Compartir tu recap como imagen o como historias animadas.
Llevarte tus datos: exporta e importa una copia en CSV.

Las cifras de alcohol y calorías son estimaciones orientativas y no sustituyen el consejo médico.

Instalarla

La app no está en ninguna tienda. Hay dos formas de usarla:

Web app (iPhone y Android). Abre la web de la app y añádela a la pantalla de inicio.
iPhone: en Safari, Compartir → Añadir a pantalla de inicio.
Android: en Chrome, Instalar aplicación.
Para actualizar, cierra la app del todo y ábrela de nuevo.
APK (solo Android). Descarga el .apk de la sección Releases e instálalo. Puede que tengas que permitir instalar apps de orígenes desconocidos. Para actualizar, instala el APK nuevo encima del anterior, sin desinstalar.

La web app y el APK guardan los datos por separado. Antes de cambiar de móvil, de forma de instalación o de borrar los datos del navegador, usa Ajustes → Tus datos → Exportar copia.

Privacidad

No hay cuentas ni analítica. Los datos se quedan en tu dispositivo. La app solo se conecta a internet para:

buscar un producto en Open Food Facts, cuando escaneas un código o lo pides tú;
descargar de vez en cuando una lista de bebidas extra publicada junto a la propia web.
Para desarrolladores

Hecha con Expo (SDK 58), React Native y TypeScript. La web se genera con react-native-web y se publica en GitHub Pages; el APK se compila con GitHub Actions.

bash
npm install
npm run web         # la app en el navegador
npm test            # pruebas de la lógica
npm run typecheck
npm run build:web   # genera la web (PWA) en dist/
Subir a main publica la web automáticamente (.github/workflows/deploy-web.yml).
El APK se compila a mano desde Actions → «Android APK» (.github/workflows/android-apk.yml).
Si cambias el nombre del repositorio, actualiza experiments.baseUrl en app.json.

Más detalles en docs/DESARROLLO.md (estructura, compilación y publicación), docs/CATALOGO.md (cómo ampliar el catálogo) y docs/PROYECTO.md (decisiones de diseño). Historial de versiones en CHANGELOG.md.

Licencia

Consulta el archivo LICENSE.
