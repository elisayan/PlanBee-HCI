import { routes, type Crop } from './data'
export type Route = (typeof routes)[number]
const details: Record<
  string,
  { crops: Crop[]; legs: string[]; prices: number[]; lines: string[] }
> = {
  Paris: {
    crops: [
      [1904.76, -0.89, -234.52],
      [2162.16, -1683.11, -649.66],
      [2352.94, -2130.15, -706.99],
      [1951.22, -26.22, -781.4],
      [1155.23, -144.95, -469.13],
      [1467.89, -392.66, -587.84],
    ],
    legs: [
      '18 min by transit',
      '10 min walk',
      '25 min by transit',
      '7 min walk',
      '30 min by transit',
    ],
    prices: [23, 16, 22, 0, 0, 0],
    lines: [
      'd536fef98d1eb161.svg',
      '51b1b86f5b6fe197.svg',
      '07c0bff81b2b0c2f.svg',
      '49bf3ad57bb05d9f.svg',
      '2a0db99592fcc6d1.svg',
    ],
  },
  Florence: {
    crops: [
      [1467.89, -576.15, -0.69],
      [1474.65, -579.03, -590.55],
      [1767.96, -925.14, -708.01],
      [1951.22, -1245.73, -781.4],
      [1226.05, -945.4, -491],
      [4155.84, -3843.51, -1664.29],
    ],
    legs: [
      '9 min walk',
      '5 min walk',
      '12 min walk',
      '6 min walk',
      '20 min by transit',
    ],
    prices: [15, 25, 0, 10, 16, 0],
    lines: [
      'f94301ce50033993.svg',
      '7be58b2ba2343f1f.svg',
      '50259ca3534b91eb.svg',
      '7abc7422e14ddf02.svg',
      '15350dc8a7e1ed63.svg',
    ],
  },
  Milan: {
    crops: [
      [1306.12, -180.61, -0.61],
      [1777.78, -41.67, -889.72],
      [1545.89, -193.96, -799.28],
      [1474.65, -394.7, -738.02],
      [1963.19, -762.88, -982.52],
      [1474.65, -763.36, -738.02],
    ],
    legs: [
      '4 min walk',
      '15 min walk',
      '25 min by transit',
      '22 min by transit',
      '30 min by transit',
    ],
    prices: [15, 0, 5, 0, 15, 30],
    lines: [
      'eddb70cd6ed0960d.svg',
      'cce6085112fd817a.svg',
      'f33063b3a726049c.svg',
      'a5f6926482ebf0ca.svg',
      '601bc26cc4456b5f.svg',
    ],
  },
  Naples: {
    crops: [
      [1474.65, -922.35, -760.14],
      [1311.48, -1001.23, -656.35],
      [1739.13, -1539.67, -870.38],
      [1367.52, -0.64, -838.03],
      [1311.48, -181.56, -787.5],
      [1584.16, -427.72, -951.24],
    ],
    legs: [
      '15 min by transit',
      '14 min walk',
      '6 min walk',
      '18 min by transit',
      '14 min walk',
    ],
    prices: [0, 6, 0, 10, 0, 0],
    lines: [
      '34924ed50e3dbfab.svg',
      'd18e47e21819e181.svg',
      '05ceae1f9a74d4ed.svg',
      'a2caf0f045a9743b.svg',
      'e49bc0f4f6a6178d.svg',
    ],
  },
  London: {
    crops: [
      [1748.63, -734.46, -1050],
      [2077.92, -1039.94, -1299.35],
      [1951.22, -1245.73, -1171.65],
      [1474.65, -210.37, -148.16],
      [1951.22, -1489.63, -1171.65],
      [1818.18, -1611.93, -1091.76],
    ],
    legs: [
      '6 min walk',
      '12 min walk',
      '24 min by transit',
      '14 min walk',
      '28 min by transit',
    ],
    prices: [0, 30, 32, 0, 0, 0],
    lines: [
      'a3d538f2da9f570a.svg',
      '22baa4172f1b4e6c.svg',
      '80568ff8aeaca037.svg',
      'e85ced707b483879.svg',
      '0d8850282309f708.svg',
    ],
  },
  Venice: {
    crops: [
      [1367.52, -20.51, -957.91],
      [1422.22, -201.11, -996.22],
      [1403.51, -373.25, -983.11],
      [1797.75, -1166.29, -0.84],
      [1122.81, -440.53, -786.49],
      [1474.65, -763.36, -1032.95],
    ],
    legs: [
      '4 min walk',
      '10 min walk',
      '8 min walk',
      '15 min walk',
      '50 min by transit',
    ],
    prices: [0, 30, 0, 10, 16, 0],
    lines: [
      '4b99e6320cb34c48.svg',
      '15bf329688fb33a6.svg',
      'ccada4021ec0f4a5.svg',
      '760c03eca62a5ce2.svg',
      '5f1e236a61b7ad73.svg',
    ],
  },
}
export const durations = [60, 60, 75, 60, 60, 90]
export function duration(minutes: number) {
  return [
    minutes >= 60
      ? Math.floor(minutes / 60) +
        (minutes % 60 ? ' h' : minutes === 60 ? ' hour' : ' hours')
      : '',
    minutes % 60 ? (minutes % 60) + ' min' : '',
  ]
    .filter(Boolean)
    .join(' ')
}
export function communityStop(city: string, name: string, next?: string) {
  const route = routes.find((r) => r.city === city)
  const i = route?.stops.indexOf(name) ?? -1
  if (!route || i < 0) return
  const d = details[city]
  const sameLeg = next && route.stops[i + 1] === next
  return {
    crop: d.crops[i],
    price: d.prices[i],
    currency: city === 'London' ? '£' : '€',
    minutes: durations[i],
    leg: sameLeg ? d.legs[i] : undefined,
    line: sameLeg ? d.lines[i] : undefined,
  }
}
