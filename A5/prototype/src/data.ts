import { additionalPlaces } from './catalog'
// Figma stores the interest and destination photos in a shared image atlas.
// Coordinates are percentages of each visible frame (width, left, top, height).
export type Crop = [number, number, number, number?]
export const interests: { name: string; crop: Crop; places: string[] }[] = [
  {
    name: 'Landmarks',
    crop: [1403.51, -22.37, -0.66],
    places: ['Colosseum', 'Eiffel Tower', 'Milan Cathedral'],
  },
  {
    name: 'Outdoor',
    crop: [1422.22, -912.22, -996.22],
    places: ['Villa Borghese', 'Boboli Gardens', 'Hyde Park'],
  },
  {
    name: 'Museums',
    crop: [2352.94, -2130.15, -706.99],
    places: ['Louvre Museum', 'Uffizi Gallery', 'British Museum'],
  },
  {
    name: 'Photo Spots',
    crop: [1474.65, -1316.36, -1032.95],
    places: ['Trevi Fountain', 'Rialto Bridge', 'Tower Bridge'],
  },
  {
    name: 'Food',
    crop: [1022.36, -128.27, -204.95],
    places: ['Monti food walk', 'Borough Market', 'Mercato Centrale'],
  },
  {
    name: 'Cafés',
    crop: [1474.65, -26.04, -1180.41],
    places: ['Caffè Florian', 'Caffè Gilli', 'Caffè Gambrinus'],
  },
  {
    name: 'Shopping',
    crop: [1777.78, -41.67, -889.72],
    places: ['Galleria Vittorio Emanuele II', 'Oxford Street', 'Via del Corso'],
  },
  {
    name: 'Nightlife',
    crop: [1951.22, -514.02, -1561.89],
    places: ['Navigli District', 'Trastevere', 'Soho'],
  },
]
export const routes: {
  city: string
  author: string
  crop?: Crop
  stops: string[]
}[] = [
  {
    city: 'Paris',
    author: 'Mia',
    stops: [
      'Eiffel Tower',
      'Musée d’Orsay',
      'Louvre Museum',
      'Montmartre',
      'Sacré-Cœur',
      'Luxembourg Gardens',
    ],
  },
  {
    city: 'Florence',
    author: 'Luca',
    crop: [978.59, -367.43, -8.24, 1686.51],
    stops: [
      'Florence Cathedral',
      'Uffizi Gallery',
      'Ponte Vecchio',
      'Boboli Gardens',
      'Palazzo Pitti',
      'Piazzale Michelangelo',
    ],
  },
  {
    city: 'Milan',
    author: 'Anna',
    crop: [978.59, -122.78, -15.35, 1686.51],
    stops: [
      'Milan Cathedral',
      'Galleria Vittorio Emanuele II',
      'Sforza Castle',
      'Navigli District',
      'Brera Art Gallery',
      'San Siro Stadium',
    ],
  },
  {
    city: 'Naples',
    author: 'Leo',
    crop: [1014.64, -763.3, -0.82, 1748.63],
    stops: [
      'Naples Cathedral',
      'Castel Nuovo',
      'Spaccanapoli',
      'Cappella Sansevero',
      'Piazza del Plebiscito',
      'Castel dell’Ovo',
    ],
  },
  {
    city: 'London',
    author: 'Sofia',
    crop: [978.59, -122.78, -176.63, 1686.51],
    stops: [
      'Big Ben',
      'Westminster Abbey',
      'London Eye',
      'Tower Bridge',
      'Borough Market',
      'British Museum',
    ],
  },
  {
    city: 'Venice',
    author: 'Noah',
    crop: [1043.14, -655.75, -0.84, 1797.75],
    stops: [
      'St Mark’s Square',
      'Doge’s Palace',
      'Rialto Bridge',
      'Grand Canal',
      'Peggy Guggenheim',
      'Burano',
    ],
  },
]
export const places: Record<string, string[]> = {
  Rome: [
    'Colosseum',
    'Roman Forum',
    'Trevi Fountain',
    'Pantheon',
    'Villa Borghese',
    'Trastevere',
  ],
  ...Object.fromEntries(routes.map((r) => [r.city, r.stops])),
  Bologna: [
    'Piazza Maggiore',
    'Two Towers',
    'Archiginnasio',
    'Quadrilatero',
    'Santo Stefano',
    'San Luca',
  ],
  Capri: [
    'Marina Grande',
    'Piazzetta',
    'Augustus Gardens',
    'Blue Grotto',
    'Monte Solaro',
    'Villa San Michele',
  ],
  ...additionalPlaces,
  Palermo: [
    'Palermo Cathedral',
    'Norman Palace',
    'Ballarò Market',
    'Teatro Massimo',
    'Quattro Canti',
    'Mondello Beach',
  ],
}

export const extras: Record<string, Record<string, number[]>> = {
  Paris: {
    'Arc de Triomphe': [50, 55],
    'Notre-Dame': [200, 120],
    'Les Invalides': [110, 111],
  },
  London: {
    'Trafalgar Square': [137, 70],
    'St Paul’s Cathedral': [228, 55],
    'Buckingham Palace': [62, 118],
  },
  Milan: {
    'Sempione Park': [130, 42],
    'La Scala': [200, 45],
    'Sant’Ambrogio': [128, 112],
  },
  Florence: {
    'Basilica of Santa Croce': [243, 95],
    'Accademia Gallery': [196, 28],
    'Mercato Centrale': [143, 42],
  },
  Venice: {
    'Rialto Market': [149, 48],
    'Bridge of Sighs': [230, 121],
    'La Fenice': [175, 125],
  },
  Naples: {
    'Galleria Umberto I': [110, 102],
    'Santa Chiara': [174, 72],
    'National Archaeological Museum': [134, 28],
  },
}
