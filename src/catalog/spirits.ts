import { parseCatalog, parseCocktails } from './parse';

// Marcas y referencias habituales en bares y supermercados de España, a partir del conocimiento general del
// mercado (no contrastadas con fichas oficiales). No llevan graduación: la app usa una típica por categoría.
// Formato: ver parse.ts. Cabecera = categoría (Ron, Ginebra, Crema…).

/** Destilados, licores, vermuts y cremas (sirven para chupitos, cubatas y licores). */
export const SPIRITS = parseCatalog(`
# Ron
Barceló: Añejo, Blanco, Gran Añejo
Brugal: Añejo, Extra Viejo
Havana Club: Añejo 3 años, Añejo Especial, Añejo 7 años
Bacardí: Carta Blanca, Carta Oro, Carta Negra
Negrita
Cacique
Santa Teresa
Arehucas
Zacapa: 23
Diplomático: Reserva Exclusiva
Captain Morgan: Original Spiced
Matusalem
Flor de Caña
Pampero
Bundaberg
Ron Miel: Ron con miel

# Ginebra
Larios: 12, Rosé
Gordon's: London Dry, Pink
Beefeater: London Dry, Pink
Tanqueray: London Dry, Ten
Bombay: Sapphire
Seagram's
Puerto de Indias: Clásica, Strawberry
Gin Mare
Hendrick's
Nordés
Malfy
Monkey 47
Brockmans
Xoriguer
Roku
Whitley Neill
Bulldog
Sipsmith
Gin Eva

# Whisky
Johnnie Walker: Red Label, Black Label, Double Black, Blue Label, Green Label
J&B: Rare
Ballantine's: Finest, 12 años
Chivas Regal: 12 años
Dewar's: White Label, 12 años
Cutty Sark
Jack Daniel's: Old No. 7, Honey, Fire
Jim Beam: White, Black
Glenfiddich: 12 años
The Macallan: 12 años
Jameson
William Lawson's
Grant's
Bell's
Four Roses
Famous Grouse
Teacher's
Lagavulin: 16 años
Maker's Mark
Wild Turkey
Black & White

# Vodka
Absolut: *, Citron, Vanilia, Raspberri
Smirnoff: *, Red, Ice
Eristoff
Grey Goose
Cîroc
Beluga
Stolichnaya
Russian Standard
Skyy
Belvedere
Ketel One
Vodka: Limón, Fresa

# Tequila
José Cuervo: Especial, Silver, Reposado
Sierra
Olmeca
Patrón: Silver
Don Julio
1800
El Jimador
Cazadores
Herradura
Sauza
Mezcal
Tequila: Blanco, Reposado, Añejo

# Brandy
Soberano
Carlos I
Torres: 10
Cardenal Mendoza
Fundador
Veterano
Lepanto
Magno
Hennessy: VS
Rémy Martin: VSOP
Courvoisier

# Anís
Anís del Mono
Chinchón
Machaquito
Cazalla

# Pacharán
Zoco
Baines
Etxeko
Usua
Basarana
Pacharán casero
Pacharán de Navarra

# Orujo
Ruavieja
Orujo de hierbas
Orujo de café
Aguardiente de orujo
Orujo blanco

# Vermut
Martini: Rosso, Bianco, Extra Dry, Riserva Rubino
Cinzano: Rosso, Bianco
Yzaguirre: Rojo, Reserva, 1884 Selección, Blanco, Rosado
Miró: *, Rojo, Blanco, Reserva Etiqueta Negra
Lustau: *, Rojo, Blanco
Casa Mariol: *, Negro, Blanco
Padró
Lacuesta: Rojo, Reserva
Perucchi
Zecchini: Rosso, Bianco
Cabecita Loca
Tanda
La Copa (González Byass)
Italicus

# Licor
Licor 43
Jägermeister
Disaronno
Cointreau
Aperol
Campari
Frangelico
Kahlúa
Malibú
Southern Comfort
Limoncello
Pimm's
Fernet-Branca
Tía María
Sambuca Molinari
Cynar
Chartreuse
Drambuie
Hierbas ibicencas
Fireball
Amaretto
Licor de café
Licor de manzana
Grand Marnier
Midori
Blue Curaçao
Sheridan's
Mozart
Pernod
Ricard
Ouzo
Xenta: Absenta
Absenta
Sambuca Ramazzotti
Tequifresi
Licor de melón
Licor de fresa
Select

# Crema
Baileys: Original
Amarula
Crema de orujo
Kick The Rules: Fresa, Mango, Chocolate, Plátano
Panizo: Fresa, Mango, Melón, Chocolate Dubái, Limoncello, Meloncello
Tequila Rose: *, Fresa
Tequifresi
Crema de tequila: Fresa, Mango, Chocolate, Plátano, Turrón, Melón, Melocotón, Coco, Café, Dulce de leche, Chocolate Dubái
Licor 43: Chocolate, Baristo, Orochata
Sourz: Mango, Manzana, Cereza
José Cuervo: Especial Fresa Picosa, Margarita
`);

/** Chupitos que no son una marca de la lista anterior. */
export const SHOTS = parseCatalog(`
# Crema
Baileys
Tequila rosa

# Licor
Chupito de hierbas
Xenta
B-52
Jägerbomb
Chupito de Jäger
Chupito de fresa
Chupito de chocolate
Chupito de plátano
Chupito de mango

# Orujo
Orujo blanco

# Vodka
Kamikaze

# Anís
Ouzo
`);

/** Marcas que se sugieren primero en Chupito, por este orden. */
export const SHOT_FIRST = ['Jägermeister', 'Tequifresi', 'José Cuervo', 'Sierra', 'Licor 43', 'Sambuca Molinari', 'Baileys', 'Ruavieja'];

export const MIXERS: string[] = [
  'Coca-Cola',
  'Coca-Cola Zero',
  'Tónica',
  'Fanta Naranja',
  'Fanta Limón',
  'Sprite',
  '7UP',
  'Kas Naranja',
  'Kas Limón',
  'Red Bull',
  'Monster',
  'Zumo de naranja',
  'Zumo de piña',
  'Nestea',
  'Soda',
  'Ginger ale',
  'Limón',
  'Sin mezcla (solo)',
];
export const CUBATA_BASES: string[] = [
  'Ron',
  'Ginebra',
  'Whisky',
  'Vodka',
  'Tequila',
  'Brandy',
  'Licor',
  'Pacharán',
  'Vermut',
];


// Graduaciones y mililitros aproximados de la bebida ya preparada, calculados a partir de recetas estándar (IBA)
// con la dilución habitual. Son orientativos: la app los marca como estimados y se pueden corregir.
// Formato: «Nombre|% vol.|ml».
export const COCKTAILS = parseCocktails(`
Mojito|10|200
Caipiriña|15|180
Margarita|20|120
Daiquiri|18|110
Piña colada|8|250
Cosmopolitan|17|130
Negroni|22|110
Aperol Spritz|8|200
Moscow Mule|7|250
Tequila Sunrise|9|200
Long Island|12|300
Sex on the Beach|8|250
Pisco Sour|17|110
Whisky Sour|15|120
Old Fashioned|25|80
Manhattan|28|90
Espresso Martini|20|110
Mimosa|6|150
Bellini|7|150
Carajillo|12|100
Sangría|8|200
Tinto de verano|6|250
Calimocho|6|250
Rebujito|6|250
Agua de Valencia|10|250
Bloody Mary|8|250
Michelada|3|350
Mai Tai|15|160
Paloma|8|250
Tom Collins|8|250
Americano|9|150
Hugo Spritz|7|200
Dark 'n' Stormy|8|250
Rusty Nail|30|70
Zurracapote|9|250
Clara con limón|2.5|330
Vermut con sifón|9|150
Gin Fizz|10|160
Kir Royale|10|120
Sidra con hielo|4|250
Negroni sbagliato|14|120
Boulevardier|25|90
Campari Spritz|8|200
Limoncello Spritz|8|200
Aperol Spritz de fresa|7|200
Mimosa de cava|8|150
Café irlandés|8|200
Café asiático|11|100
Café belmonte|11|100
Barraquito|6|100
Cremaet|12|80
Trifásico|7|100
Queimada|25|60
Vino caliente|10|200
`);
