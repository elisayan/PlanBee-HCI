// Fixed prototype estimates in minutes. The stop keeps its duration when moved.
export const romeVisits: Record<
  string,
  { minutes: number; photo?: string; point?: number[] }
> = {
  Colosseum: { minutes: 105 },
  'Roman Forum': { minutes: 90 },
  'Monti food walk': { minutes: 90 },
  'Capitoline Museums': { minutes: 90, photo: 'capitoline', point: [196, 116] },
  'Campo de’ Fiori': { minutes: 60, photo: 'campo' },
  Pantheon: { minutes: 45, photo: 'pantheon' },
  'St. Peter’s Basilica': { minutes: 90, photo: 'basilica' },
  'Vatican Museums': { minutes: 120, photo: 'vatican' },
  'Castel Sant’Angelo': { minutes: 90, photo: 'castel' },
  'Spanish Steps': { minutes: 45, photo: 'steps' },
  'Piazza Navona': { minutes: 60, photo: 'navona' },
  'Botanical Garden': { minutes: 90, photo: 'garden' },
  'Janiculum Hill': { minutes: 60, photo: 'janiculum' },
  'Piazza Venezia café': { minutes: 45, photo: 'venezia', point: [195, 103] },
  'Palazzo Massimo': { minutes: 90, photo: 'massimo', point: [257, 69] },
  'Arch of Constantine': { minutes: 45, photo: 'arch', point: [230, 141] },
  'Monti neighborhood walk': { minutes: 60, photo: 'monti', point: [237, 101] },
  'Celio district': { minutes: 60, photo: 'celio', point: [250, 151] },
  'Villa Borghese': { minutes: 90, photo: 'borghese' },
  Trastevere: { minutes: 90, photo: 'trastevere' },
  'Trevi Fountain': { minutes: 45, photo: 'trevi' },
  'Rome bakery break': { minutes: 45, point: [175, 111] },
}
