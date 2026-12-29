import { communityStop } from './community'
export const fees: Record<string, number> = {
  Colosseum: 18,
  'St. Peter’s Basilica': 0,
  'Villa Borghese': 0,
  'Spanish Steps': 0,
  'Trevi Fountain': 0,
  'Piazza Navona': 0,
  Trastevere: 0,
  'Janiculum Hill': 0,
  'Capitoline Museums': 15,
  'Palazzo Massimo': 12,
  'Roman Forum': 0,
  'Monti food walk': 25,
  'Vatican Museums': 20,
  'Castel Sant’Angelo': 16,
  Pantheon: 5,
  'Botanical Garden': 5,
  'Campo de’ Fiori': 10,
}

// Fixed sample exchange rate for the prototype, not a live quote.
export function admission(city: string, name: string) {
  const item = communityStop(city, name)
  const price = item?.price ?? fees[name]
  const currency = item?.currency ?? '€'
  return {
    price,
    currency,
    euros:
      price === undefined
        ? undefined
        : currency === '£'
          ? Math.ceil(price * 1.2)
          : price,
  }
}
