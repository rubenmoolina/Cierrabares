import { parseCatalog } from './parse';

/** Vinos y espumosos. Cabecera = «tipo @ denominación de origen». */
export const WINES = parseCatalog(`
# Tinto @ Rioja
Marqués de Cáceres: Crianza, Reserva
Campo Viejo: Crianza, Reserva
Cune: Crianza, Reserva
Viña Real: Crianza
Marqués de Riscal: Reserva, Crianza
Ramón Bilbao: Crianza, Reserva
Faustino V: Reserva
Faustino VII: Tinto
Muga: Reserva
El Coto: Crianza
Coto de Imaz: Reserva
Barón de Ley: Reserva
Lan: Crianza
Beronia: Crianza
Azpilicueta: Crianza
Viña Pomal: Crianza
Marqués de Murrieta: Reserva
Luis Cañas: Crianza
Federico Paternina: Banda Azul Crianza

# Rosado @ Rioja
Marqués de Cáceres: Rosado
Campo Viejo: Rosado
Muga: Rosado
El Coto: Rosado

# Blanco @ Rioja
Marqués de Cáceres: Blanco
El Coto: Blanco

# Tinto @ Ribera del Duero
Protos: Crianza, Roble, Reserva
Pesquera: Crianza, Reserva
Emilio Moro: Tinto, *
Arzuaga: Crianza
Legaris: Crianza
Pago de Carraovejas: Crianza, *
Vega Sicilia: Único, Valbuena 5º

# Tinto @ Toro
Fariña: Colegiata Crianza

# Tinto @ Bierzo
Pétalos del Bierzo: Tinto

# Blanco @ Rueda
Marqués de Riscal: Verdejo
José Pariente: Verdejo
Yllera: Verdejo
Protos: Verdejo
Cuatro Rayas: Verdejo
Nosis: Verdejo

# Blanco @ Rías Baixas
Terras Gauda: O Rosal
Martín Códax: Albariño
Paco & Lola: Albariño
Mar de Frades: Albariño
Condes de Albarei: Albariño

# Blanco @ Valdeorras
O Luar do Sil: Godello

# Tinto @ Catalunya
Torres: Sangre de Toro

# Tinto @ Penedès
Torres: Gran Coronas

# Blanco @ Penedès
Torres: Viña Sol

# Blanco @ Catalunya
Torres: Viña Esmeralda
Bach: Extrísimo Semidulce

# Rosado @ Navarra
Gran Feudo: Rosado
Señorío de Sarría: Rosado

# Tinto @ Navarra
Gran Feudo: Crianza

# Blanco @ Somontano
Enate: Chardonnay 234

# Tinto @ Somontano
Viñas del Vero: Crianza

# Tinto @ Jumilla
Juan Gil: Etiqueta Plata

# Tinto @ La Mancha
Don Simón: Tinto
Solana: Tinto

# Blanco @ La Mancha
Don Simón: Blanco

# Rosado @ La Mancha
Don Simón: Rosado

# Tinto @ Valdepeñas
Los Molinos: Tinto
Viña Albali: Reserva, Crianza
Señorío de los Llanos: Reserva

# Cava @ Cava
Freixenet: Cordón Negro Brut, Cordón Negro Semiseco, Carta Nevada Brut, Cordón Rosado, Carta Nevada, Cordón Negro, Cordón Negro Rosado, Carta Nevada Semiseco, Cordón Negro Brut Nature, Reserva Brut Nature
Codorníu: Clásico Semiseco, Brut Clásico, Anna de Codorníu Brut, Clásico Seco, Anna de Codorníu Rosado, Anna de Codorníu Chardonnay, Anna de Codorníu Brut Nature, Ice Edition
Segura Viudas: Brut Reserva
Juvé & Camps: Reserva de la Familia
Gramona: Imperial Brut
Mont Marçal: Brut Reserva
Castellblanch: Brut Zero
Canals & Munné: Brut Reserva, Brut
Bach: Extrísimo Semiseco, Extrísimo Brut
Rigol: Brut, Brut Nature
Jaume Serra: Brut, Semiseco
Vallformosa: Brut Nature
Castell d'Or: Brut
Marevia: Brut
Recaredo: Brut Nature
Mas Fontallada: Brut Nature

# Espumoso
Freixenet: Mía Moscato

# Generoso @ Jerez-Xérès-Sherry
Tío Pepe: Fino
La Ina: Fino
Croft: Original
Lustau: Amontillado

# Generoso @ Manzanilla-Sanlúcar de Barrameda
La Guita: Manzanilla

# Dulce @ Jerez-Xérès-Sherry
González Byass: Néctar Pedro Ximénez
Pedro Ximénez

# Tinto @ Extremadura
Habla: Del Silencio

# Espumoso @ Prosecco
Mionetto: Prosecco
Freixenet: Prosecco
Zonin: Prosecco
La Marca: Prosecco
Martini: Prosecco
Bottega: Gold
Chandon: Garden Spritz

# Rosado @ Douro
Mateus: Rosé

# Blanco @ Vinho Verde
Casal Garcia: Vinho Verde

# Espumoso @ Emilia-Romaña
Riunite: Lambrusco

# Tinto
Don Simón: Tinto, Sangría
Gato Negro: Cabernet Sauvignon
Santa Rita: 120

# Generoso @ Oporto
Sandeman: Oporto

# Generoso @ Manzanilla-Sanlúcar
La Guita: Manzanilla

# Espumoso @ Champagne
Moët & Chandon: Impérial, Ice Impérial, Rosé Impérial
Veuve Clicquot: Brut
Dom Pérignon
Laurent-Perrier: La Cuvée
Taittinger: Brut Réserve
Mumm: Cordon Rouge
Nicolas Feuillatte: Réserve Exclusive
Bollinger: Special Cuvée
Ruinart: Blanc de Blancs
Pommery: Brut Royal
Lanson: Black Label
Piper-Heidsieck: Cuvée Brut
Perrier-Jouët: Grand Brut
Louis Roederer: Cristal

# Espumoso @ Lambrusco
Riunite: Lambrusco
Cavicchioli: Lambrusco
Giacobazzi: Lambrusco

# Espumoso @ Asti
Martini: Asti
Cinzano: Asti
Freixenet: Mía Moscato

# Espumoso @ Alemania
Henkell: Trocken
Törley: Espumoso
`);

export const CIDERS = parseCatalog(`
# Sidra @ Asturias
El Gaitero: Sidra Natural, Sidra Achampanada
Trabanco: Sidra Natural
Valverán: Sidra Natural

# Sidra @ Galicia
Maeloc: Sidra Seca

# Sidra @ País Vasco
Zapiain: Sidra Natural
Isastegi: Sidra Natural
`);

/** Denominaciones de origen para sugerir en el formulario. */
export const WINE_REGIONS: string[] = [
  'Rioja',
  'Ribera del Duero',
  'Rueda',
  'Rías Baixas',
  'La Mancha',
  'Valdepeñas',
  'Penedès',
  'Cava',
  'Navarra',
  'Somontano',
  'Toro',
  'Jumilla',
  'Jerez-Xérès-Sherry',
  'Priorat',
  'Bierzo',
  'Cariñena',
  'Campo de Borja',
  'Utiel-Requena',
  'Catalunya',
  'Valdeorras',
  'Montsant',
  'Empordà',
  'Cigales',
  'Yecla',
  'Alicante',
  'Málaga',
];

