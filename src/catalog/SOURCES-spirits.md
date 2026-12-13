# Destilados, licores, chupitos, mezclas y cócteles

`spirits.ts` se escribió a partir del conocimiento general del mercado español de bebidas. **No se ha contrastado con informes de ventas ni con las fichas oficiales de cada marca.**

- Destilados, licores y chupitos: no llevan graduación. La app usa una graduación típica por categoría (`src/nutrition.ts`) y la marca como estimada.
- Cócteles: `abv` y `ml` son aproximados, calculados a partir de recetas estándar (IBA) con la dilución habitual.
- Referencias de producto (Añejo, Carta Blanca, 12 años...): pueden haber cambiado de nombre o no estar disponibles en todos los puntos de venta.

Pendiente para una revisión futura: contrastar la popularidad con los informes de la Federación Española de Bebidas Espirituosas (FEBE) y completar la graduación desde las webs de cada marca.

Ampliación (dic 2026): chupitos y licores de fiesta, más whiskies, ginebras, ron y vodkas, y cócteles. Igual que lo anterior, a partir del conocimiento general del mercado español, sin contrastar con informes de ventas. El catálogo se puede ampliar sin recompilar con `public/catalog-extra.json` (ver `docs/CATALOGO.md`).
