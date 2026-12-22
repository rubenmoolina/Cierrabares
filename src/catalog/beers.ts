import { parseCatalog } from './parse';

/** Cervezas habituales en España. Cabecera = estilo; «Marca: referencias». */
export const BEERS = parseCatalog(`
# Lager
Mahou: Cinco Estrellas, Clásica, Maestra, Barrica
Estrella Galicia: Especial, 1906 Reserva Especial=6.5, Sin Filtrar
Cruzcampo: Especial, Gran Reserva, Gran Selección
San Miguel: Especial=5.4, Selecta, 1516
Estrella Damm
Ámbar: Especial, 1900, 1900 sin filtrar, Gran Reserva, Export
Amstel: Lager, Oro
Heineken: *, Silver
Alhambra: Reserva 1925, Especial, Tradicional
Moritz: *, 7, Epidor
Steinburg
Águila: Dorada
Victoria: Málaga
Keler: Lager
Corona: Extra
Budweiser
Desperados
Xibeca
La Virgen: Madrid Lager
Estrella de Levante: *, Sin Filtrar
Madrí: Excepción
Peroni: Nastro Azzurro
Birra Moretti
Löwenbräu
Spaten
Kronenbourg: 1664
Modelo: Especial
Sol
Tecate
Pacifico
Asahi: Super Dry
Sapporo
Kirin: Ichiban
Tiger
Cobra
Brooklyn: Lager
Mythos
Cervezas La Sagra: Rubia
Mica

# Sin alcohol
Ámbar: Triple 0, Sin alcohol
Mahou: Sin, 0,0, 0,0 Tostada
Estrella Galicia: 0,0
San Miguel: 0,0
Free Damm: *, Limón, Tostada
Amstel: 0,0
Heineken: 0,0
Corona: Cero

# Clara
Cruzcampo: Shandy

# Radler
San Miguel: Radler 0,0, Radler
Damm: Lemon
Amstel: Radler
Mahou: Radler
Alhambra: Radler
Ámbar: Radler

# Märzen
Voll-Damm: *, Doble Malta
Turia

# Pilsner
Ordio: Rebel Estiu=5.2
Stella Artois
Carlsberg
Grolsch
Beck's
Warsteiner
Bitburger

# Stout
Ordio: Lignito=6, Lignito Milk=8.5
Guinness: Draught
Murphy's: Irish Stout

# Trigo
Paulaner: Weissbier
Franziskaner: Weissbier
Erdinger: Weissbier
Hoegaarden
Damm: Inedit
1664: Blanc
Estrella Damm: Inedit

# Belga
Leffe: Rubia
Duvel
Chimay: Azul
Delirium: Tremens

# Sin gluten
Damm: Daura
Estrella Galicia: Sin Gluten
San Miguel: Sin Gluten
Cruzcampo: Sin Gluten
Estrella Damm: Sin Gluten

# Tostada
Damm: Bock
Mahou: Negra
Alhambra: Negra, Reserva Roja

# IPA
Ordio: Skunk Diaple=6.2, Aragón IPA=6
Damm: Complot
BrewDog: Punk IPA
Dougall's: IPA 942
Lagunitas: IPA

# Roja
Kilkenny
Ordio: Clau Revolution=7

# APA
Ordio: CO!=5, Toxic Boira=4.7

# Barley Wine
Ordio: Matadragon=14

# Bitter
Ordio: Biteruel=6

# —
Ordio: 1575 Espelta Bronchales
`);
