# Cómo crece el catálogo de bebidas

La app busca las sugerencias de «Añadir» en cinco sitios, de más a menos cercano:

1. **Lo que ya has tomado tú.** Todo lo que escribes a mano aparece la próxima vez como sugerencia (sale primero).
2. **Catálogo incluido** (`src/catalog/beers.ts`, `wines.ts`, `spirits.ts`): cervezas, vinos y espumosos, sidras, destilados, licores, vermuts, cremas, chupitos y cócteles. Funciona sin conexión. Está escrito en un formato compacto de texto (ver más abajo) y no hay entradas repetidas.
3. **Catálogo extra remoto** (`public/catalog-extra.json`): se descarga al abrir la app (como mucho cada 12 h), se guarda y se suma al anterior. Es la forma de añadir marcas **sin compilar la app**: se edita el JSON, se hace push a `main` y la web lo publica; la APK lo coge solo la próxima vez que se abra con conexión.
4. **Búsqueda en internet** (`src/catalog/online.ts`): botón «Buscar en internet» cuando algo no aparece; consulta Open Food Facts por nombre. Solo se envía el texto buscado y solo si la persona pulsa el botón.
5. **«Usar “lo que has escrito”»**: siempre se puede guardar a mano.

## Formato compacto del catálogo incluido

```
# Lager                     ← cabecera: estilo / categoría (en vinos: «Tinto @ Rioja» = tipo @ denominación)
Mahou: Cinco Estrellas, Clásica, Sin=0.0   ← «Marca: referencia, referencia»; «=» añade la graduación si está confirmada
Heineken                    ← marca sola
Amstel: *, Oro              ← «*» = la marca sola y además sus referencias
```

El lector (`src/catalog/parse.ts`) ignora los duplicados. Cócteles: `Nombre|% vol.|ml` por línea. Para que una marca salga la primera en los chips de «Chupito» se añade a `SHOT_FIRST` en `spirits.ts`.

## Formato de `public/catalog-extra.json`

```json
{ "items": [
  { "type": "chupito", "brand": "Tequifresi", "variety": "Licor" },
  { "type": "cerveza", "brand": "Madrí", "product": "Excepción", "variety": "Lager", "abv": 4.7 },
  { "type": "coctel", "name": "Mojito de fresa", "abv": 10, "ml": 200 }
] }
```

- `type`: `cerveza`, `vino`, `chupito`, `cubata`, `coctel`, `licor`, `sidra` u `otros`.
- Obligatorio: `brand` (y `name` en cócteles). Opcionales: `product`, `variety`, `region`, `abv` (% vol.), `ml`.
- La app descarta lo que esté mal formado (texto largo, números absurdos, categoría desconocida), así que un error en el JSON no rompe nada.
- La búsqueda ignora tildes, mayúsculas, apóstrofos y guiones, perdona una errata y entiende alias (`kalimotxo` → calimocho, `patxaran` → pacharán…; ver `ALIASES` en `src/catalog/index.ts`).

## Cuidado
- Las graduaciones de los destilados y licores no se ponen: la app usa una típica por categoría.
- Los datos de Open Food Facts son colaborativos y pueden tener errores; por eso solo se rellenan los campos de la ficha y la persona puede corregirlos.
