# Cambios

## 2.1.0

Sustituye a la 2.0.5, que no llegó a publicarse como APK.

### Tus datos
- Si falla la lectura al abrir la app, avisa y no guarda una lista vacía encima. Si los datos están dañados, guarda antes una copia en el dispositivo. Avisa también si no puede guardar.
- Añadir dos bebidas muy seguidas ya no pierde la segunda, y un doble toque no la guarda dos veces.
- Recuerda hacer copia (como mucho una vez por semana). Ajustes dice cuándo fue la última y cuántas bebidas faltan.
- La copia (CSV) guarda la hora de cada bebida. Las antiguas se importan igual.
- Importar: basta con elegir el archivo, no duplica y el resultado sale como aviso, con lo que ha entrado y lo que ha fallado.

### Cálculos
- El agua cuenta 0 de alcohol y mantiene su chapa. Solo se apuntan bebidas con alcohol, agua y las versiones «sin» de cerveza, vino y sidra, que no dan chapas.
- Topes de graduación y cantidad por bebida, sin fechas futuras ni anteriores a 2000. «1.000» ml son mil.
- Los refrescos de limón cuentan su azúcar, la copa sola no suma refresco y todos los orujos cuentan 40 %.
- Los carajillos de Baileys y otras cremas cuentan 17 % en vez de 33 %.

### Añadir
- Menús rápidos rediseñados, con las marcas que más usas. Cubata tiene «Mezcla predilecta» y «Haz tu mezcla».
- Carajillo: se elige de qué es y se llama, por ejemplo, «Carajillo de Baileys».
- «Repetir último» lo copia todo; «Repetir una reciente», solo la bebida. Cada título lo dice.
- Al guardar, el botón se hunde, sale «Añadida» y vibra. El aviso trae una frase y «Deshacer».
- Los errores se ven encima del botón. La fecha va en DD/MM/AAAA.
- Las fichas se abren, se despliegan y se cierran en un solo movimiento, y con el teclado abierto los botones quedan a la vista.
- De noche, texto oscuro en el botón de cerveza, chupito y cóctel.

### Catálogo y escáner
- Nuevos: cervezas Ordio, café irlandés, asiático, belmonte, barraquito, cremaet, trifásico, queimada y vino caliente. Monster sustituye a Ginger beer.
- Al buscar una marca por su nombre sale toda su gama.
- El escáner propone una copa y no la botella entera, y distingue lata y botella. Botón pequeño junto a la barra recogida, en Diario y Resumen.

### Resumen y recap
- «Productos favoritos» arriba, con el color de cada bebida y también con los cócteles.
- De la cerveza quedan a la vista el ranking europeo y tus marcas; el resto va en «Más datos de cerveza».
- Vinos, cócteles, chupitos y licores (con los carajillos) tienen su propia lista, y los cubatas, sus mezclas. Se quitan «Marcas más repetidas» y «Variedades».
- Las columnas crecen al entrar, los meses salen enteros y los litros llevan siempre «L».
- La tarjeta y el recap se llaman «Informe de daños», con litros y equivalencias. La tarjeta se ajusta para que nada se corte y se comparte solo la imagen.
- En el recap, mantener el dedo pausa la historia. El recap anual sale en Nochebuena y dura hasta el 31 de enero.

### Ascómetro
- Un solo tono, «sin piedad», con frases que valen para cualquiera. Las chapas ganadas se conservan.
- Al borrar bebidas y volver a apuntarlas, sus tarjetas vuelven a salir.

### Aspecto y movimiento
- Logo, icono y arranque nuevos. Poppins en títulos y cifras grandes (web).
- Barra inferior nueva, que se recoge al bajar. Lupa de cristal en la barra, los selectores y los interruptores (web).
- La misma distancia entre palabras en Noche, Finde, Semana, Mes, Año y Todo.
- Más contraste de día y de noche, y tarjetas más opacas.
- Respeta «Reducir movimiento». VoiceOver dice qué opción está elegida.
- La web abre más rápido con mala cobertura.

### Ajustes y vibración
- Vibra al añadir, repetir y compartir, también en iPhone con iOS 26.5 o posterior. Las chapas vibran donde el navegador lo permite y en la APK.
- Bloque «Opciones», textos más cortos e iconos que no se confunden.

### Por dentro
- Fuera el código, los iconos y los cálculos que ya no se usaban. Librerías de compilación al día. Documentación revisada.

## 2.0.4 (cerrada)
- Carajillo con un solo criterio: Resumen, compartir, Diario, filtros, Ascómetro (tarjetas del carajillo) y graduación por defecto usan la misma regla (licor o cóctel con «carajillo» en formato, variedad, referencia o marca). Antes el Ascómetro miraba cualquier texto, de cualquier tipo de bebida.
- Cóctel pasa de rosa a naranja (#FF7A3D) para no confundirlo con el Vino; aplica en tarjeta, hoja, resumen, diario e imagen de compartir.
- **Carajillo como categoría propia en toda la app** (Resumen, imagen de compartir, recap, Diario y su filtro): una única regla (`isCarajillo`): licor o cóctel con «Carajillo» en el formato, la variedad o la referencia. Sale con color café y el icono del licor.
- **Catálogo reorganizado y ampliado:** ahora está en un formato de texto compacto sin duplicados (el código del catálogo pasó de ~47 KB a ~33 KB con más entradas). Nuevos: cremas y tequilas de sabores (Kick The Rules, Panizo, Tequila Rose, Sourz, José Cuervo Fresa Picosa y genéricas de fresa, mango, plátano, chocolate, turrón, melón…), cavas (Freixenet, Anna de Codorníu, Rigol, Bach, Segura Viudas…), champagnes, proseccos, lambruscos, asti, vermuts (Martini, Yzaguirre, Miró, Lacuesta, Casa Mariol, Zecchini…), pacharanes y cócteles como el Negroni sbagliato.
- **Android (web instalada con Chrome), causa real del solape con la barra de botones:** un apaño pensado para iPhone calculaba la altura de la app con la altura total de la pantalla, sin descontar la barra de botones, y la app quedaba más alta que lo visible (menú de abajo escondido, botones cortados). Ahora ese ajuste solo se aplica en iOS.
- **Catálogo (5 mejoras):** (1) la búsqueda ignora apóstrofos y guiones («Jack Daniels», «Ballantines»), perdona una errata («jaggermeister») y entiende alias (kalimotxo, patxaran…); (2) catálogo ampliado: cervezas 65→115, destilados 130→187, chupitos 16→40 (Tequifresi, mezcal, amaretto, absenta…), 40 cócteles y más vinos; (3) catálogo personal: lo que escribes a mano sale la próxima vez como sugerencia; (4) botón «Buscar en internet» (Open Food Facts) cuando algo no está; (5) `public/catalog-extra.json`: marcas nuevas sin recompilar la app (ver `docs/CATALOGO.md`).
- Teclado en iPhone (corregido con una captura real): la altura visible ya descuenta la barra de autorrelleno, así que la hoja ya no deja un hueco encima de ella; y la hoja empieza por debajo de la barra de estado en vez de meterse debajo.
- Teclado en Añadir: «modo escritura». Con el teclado abierto la cabecera se reduce a una línea, el campo queda arriba, las sugerencias ocupan todo el hueco y solo queda el botón «Añadir» pegado al teclado (Más/Menos detalles vuelve al cerrarlo).
- **Android, márgenes del sistema:** una sola fuente (`src/insets.tsx`) que mide en vivo la barra de estado y la barra de botones o gestos. Hoja de añadir, compartir, recap, escáner, avisos y barra de pestañas la usan; se acabaron los botones tapados por los botones del móvil.
- **Menú en dos pasos:** al abrir una categoría vuelve a empezar en el paso rápido (antes recordaba que ya se había ampliado) y el formulario completo tiene «Menos detalles ↓».
- **Formatos:** cerveza separada en grifo y botella/lata; nuevos Lata 33, Yonkilata 50 (lata de 50 cl) y Litrona (1 L); se quita Doble (las bebidas antiguas siguen contando bien). Licor: se quita Chupito y se añaden Copa 50, Copa 70, Vaso con hielo, Botella 70 cl y 1 L, más Carajillo.
- **Cubata:** el paso rápido incluye la mezcla (las que más pides primero).
- **Catálogo:** Ámbar (1900, 1900 sin filtrar, Gran Reserva, Triple 0…), búsqueda tolerante a palabras de más y fila «Usar lo escrito». Las marcas rápidas aprenden de tus bebidas.
- **Teclado:** la hoja de añadir sube con el teclado en vez de saltar.
- **Ascómetro (nuevo):** 47 tarjetas con mote, categoría, chapas y frase en tres intensidades; aviso animado al conseguir una; colección en Resumen y diapositiva en el recap. Se apaga en Ajustes.
- Easter eggs del Ascómetro: tarjetas de Nochebuena, Nochevieja, 1 de enero, San Fermín, martes/viernes 13, agua, «casa de mi madre», carajillo de obrero, litrona + carajillo, 10 noches en el mismo sitio y 100 bebidas. Un toque en la insignia de tu rango suelta una frase secreta; un toque en el aviso de la abuela (Ajustes) cambia su mensaje.
- Imagen de compartir rehecha: reparto por tipo, lo más pedido, bebida estrella y bloque del Ascómetro (rango, chapas, mejor tarjeta y aviso de la abuela).
- Arreglado en la versión web: el botón Compartir no generaba la imagen (faltaba html2canvas-pro). La vista previa se ajusta a la altura de la pantalla.
- Hoja de añadir: el contenido rápido se desplaza sin abrir el formulario (ya se llega a las marcas); botón «Más detalles / Menos detalles» grande y en el mismo sitio en los dos modos; transición con altura animada; en cóctel primero la receta (se colorea al elegirla) y luego el tamaño.
- Android: respaldo que mide la barra de botones del sistema por la diferencia entre pantalla y ventana, para que no tape el botón de abajo.
- Android: margen inferior mínimo de 16 dp (hay móviles que declaran 0 con la barra puesta) y el diagnóstico incluye marca, modelo y versión de Android.
- Nueva tarjeta «No llames a tu ex» (4 bebidas o más con alguna de madrugada). Resumen: «Tu cerveza frente a Europa» compara tus litros con la media de 7 países. Diario: la barra de pestañas se esconde con la hoja de detalle abierta (tapaba la información). Imagen de compartir: menos datos abajo y sin esquinas blancas al exportar.
- Añadir: las seis tarjetas de siempre (Cerveza, Vino, Chupito, Cubata, Cóctel, Licor). La sidra se entra desde Vino con un selector Vino | Sidra dentro de la hoja. En el Resumen, el carajillo (que se añade desde Licor) y la sidra salen como categorías propias. «Más detalles» con el mismo redondeo que «Añadir».
- Teclado en iPhone (web): la hoja se fija a la zona visible aunque Safari desplace la página, y deja sitio a la barra de autorrelleno del teclado, que antes tapaba la parte de abajo.
- **Resumen:** nuevos periodos «Noche» (de 6:00 a 6:00) y «Finde» (viernes o sábado, configurable).
- El panel de diagnóstico (7 toques en la versión) también mide Android: márgenes, ventana, densidad y zoom de letra.

## 2.0.3
- **Android:** los botones de abajo (Añadir bebida, barra de pestañas) ya no quedan bajo la barra de navegación de 3 botones o gestos (Samsung y otros): se suma la altura real de esa barra.
- **Menú rápido:** la marca elegida se resalta igual que el formato (y se desmarca al tocarla de nuevo).
- **Recap:** barras de progreso y botón de cerrar por debajo de la franja translúcida que iOS 26 pinta arriba.
- Descripción de la app en la web (`description`, Open Graph y manifest) y `versionCode` de Android para poder actualizar encima.
- **iOS, hueco blanco abajo:** causa documentada: al abrir la app instalada con la barra de estado translúcida, iOS da una altura una barra de estado más corta que la pantalla y deja sin pintar una franja. Ahora la raíz usa `100vh` en modo app instalada, se mide varias veces tras abrir y, además, la zona sin pintar ya no es negra. Incluye un panel de diagnóstico: en Ajustes, 7 toques seguidos sobre «Cierrabares · v2.0.3» muestran las medidas de pantalla (con botón de copiar).
- **Cerveza:** nuevos formatos (copa 33 cl, jarra 50 cl, botellín 25 y 22 cl, biberón 20 cl) y orden español primero, pintas al final. En la ficha el tamaño va antes que el estilo.
- **Estadísticas de cerveza:** nuevo bloque «Cerveza al detalle» (total, litros, graduación media, UBE, kcal, día más cervecero), grifo o botella, formatos, estilos, marcas y cervezas favoritas.
- **Hoja en dos pasos:** al elegir una categoría sale a media pantalla con «Repetir último» (de esa categoría), tamaño y marca rápida; deslizando hacia arriba (o «Más detalles») se abre el formulario completo.
- **Recap, último slide:** porcentaje junto al nombre, barras con extremo redondeado y zona vacía del mismo color, más clara.
- **Rendimiento:** quitado el desenfoque en las tarjetas (solo en barra, hojas y avisos) y el movimiento continuo del fondo; las pantallas dejan de repintarse al cambiar de pestaña; las páginas ocultas no se pintan; menos animaciones simultáneas en el Diario. Medido en 500 bebidas: tareas largas de 1314 ms a 0 ms, fotograma más lento de 150 ms a 33 ms.
- Descripción de la app en la web (`description`, Open Graph y manifest).
- Limpieza: imagen sin uso (`splash-icon.png`) y código sin uso fuera.

## 2.0.2 (Cierrabares)
- Renombrada de «Cuenta Copas» a **Cierrabares** (id `com.cierrabares.app`; las claves de datos siguen siendo `cuenta-copas:*` para no perder datos).
- Pestañas deslizables y barra inferior arrastrable de punta a punta (`Pager`, `TabBar`).
- Fondo en degradado suave (claro/oscuro) y animaciones de entrada (`Glass`, `Rise`).
- Escáner de códigos de barras como acceso directo en «Añadir», con detección automática de categoría. Nuevas categorías Sidra y Otros (sin tarjeta). Espumosos y cavas son variedades de vino.
- Resúmenes compartibles: tarjeta estática y recap animado tipo stories (`Share`).
- Ajustes > Tus datos: una sola exportación CSV con consejo para preguntar a una IA; importar y borrar.
- Corrección del hueco inferior en iOS (web): `#root` fijo + altura real (`scripts/postbuild-web.mjs`). **Sin confirmar en iPhone real.**
- Iconos Liquid Glass claro/oscuro (dos hielos, líquido de un solo tono).
- Limpieza de código y README.
