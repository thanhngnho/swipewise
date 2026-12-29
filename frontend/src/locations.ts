import type { Key } from './model.ts'

export type Method = 'swipe' | 'dollars' | 'flex' | 'barnard' | 'points'
export const methods: Record<Method, string> = {
  swipe: 'CU swipes',
  dollars: 'Dining Dollars',
  flex: 'Flex',
  barnard: 'Barnard swipes',
  points: 'Barnard points',
}
export type Place = {
  name: string
  area: string
  where: string
  accepts: Method[]
  check: Method[]
  note: string
}
export const places: Place[] = []
function add(
  area: string,
  name: string,
  where: string,
  accepts: Method[],
  check: Method[] = [],
  note = '',
) {
  places.push({ name, area, where, accepts, check, note })
}
const halls = [
  ['John Jay Dining Hall', 'John Jay Hall · first floor'],
  ['Ferris Booth Commons', 'Lerner Hall · third floor'],
  ['JJ’s Place', 'John Jay Hall · lower level · includes Take-4'],
  ['Faculty House', 'Wien Courtyard · floors 2 and 4'],
  ['Chef Mike’s Sub Shop', 'Uris Hall · includes Take-4'],
  ['Chef Don’s Pizza Pi', 'Mudd Building'],
  ['The Fac Shack', 'Wien Courtyard'],
  ['Grace Dodge Dining Hall', 'Teachers College'],
  ['Johnny’s Food Truck', 'West 114th by John Jay'],
]
for (const [i, [name, address]] of halls.entries()) {
  const shared = i < 4
  add(
    'Columbia dining',
    name,
    address,
    shared
      ? ['swipe', 'dollars', 'flex', 'barnard']
      : ['swipe', 'dollars', 'flex'],
    shared ? [] : ['barnard'],
    shared
      ? ''
      : 'Columbia lists this for Barnard exchange. Barnard’s guide omits it.',
  )
}
for (const [name, address] of [
  ['Blue Java · Butler', 'Butler Library · first floor'],
  ['Blue Java · Everett', 'Everett Library Café · Teachers College'],
  ['Blue Java · Mudd', 'Mudd Building · retail counter at Pizza Pi'],
  ['Blue Java · Uris', 'Uris Hall · first floor'],
  ['Café East', 'Lerner Hall'],
  ['Lenfest Café', 'Columbia retail café'],
])
  add('Columbia cafés', name, address, ['dollars', 'flex'])
add(
  'Columbia cafés',
  'Robert F. Smith Dining Hall',
  'Kravis Hall · Business School',
  ['flex'],
  [],
  'Flex or credit card only.',
)
add(
  'Barnard',
  'Hewitt Dining Hall',
  'Barnard Hall · lower level',
  ['barnard', 'points', 'swipe', 'dollars'],
  ['flex'],
)
add(
  'Barnard',
  'Diana Center Café',
  'Diana Center · second floor',
  ['barnard', 'points', 'swipe', 'dollars'],
  ['flex'],
)
add(
  'Barnard',
  'Liz’s Place',
  'Diana Center · lobby',
  ['points', 'dollars'],
  ['swipe', 'flex'],
  'Columbia lists an exchange here. Barnard describes it as points only.',
)
add(
  'Barnard',
  'Bubble Tea and Sushi Spot',
  'Milstein Center · lobby',
  ['points'],
  ['dollars', 'flex'],
  'Barnard lists points only. Ask before using a Columbia balance.',
)
for (const [name, address] of [
  ['Columbia Bookstore', 'Campus bookstore'],
  ['Campus vending machines', 'Machines with a Flex reader'],
  ['Campus copy machines', 'Participating machines'],
  ['Hartley Hospitality Desk', 'Hartley Hall'],
  ['JTS dining hall', '3080 Broadway · first floor · bring ID'],
])
  add('Campus & services', name, address, ['flex'])
for (const [name, address] of [
  ['Blue Java · Lerner', 'Lerner Hall'],
  ['Uris Deli', 'Uris Hall'],
])
  add(
    'Campus & services',
    name,
    address,
    [],
    ['flex'],
    'Name in the Flex directory. Check the current counter name and availability.',
  )
for (const [name, address] of [
  ['Chipotle', 'Broadway at W 110th St'],
  ['Cohen’s Fashion Optical', '2933 Broadway'],
  ['DIG Seasonal Market', '2884 Broadway'],
  ['Foodtown', '1316 Amsterdam Ave'],
  ['Hana Mart (H Mart)', '2828 Broadway'],
  ['Ivy League Stationers', 'Broadway between W 115th and 116th'],
  ['Joe Coffee · Business School', '645 W 130th St'],
  ['Joe Coffee · Northwest Corner', '550 W 120th St'],
  ['Joe Coffee · Dodge Hall', '2960 Broadway · Dodge'],
  ['Joe Coffee · Pulitzer Hall', '2960 Broadway · Pulitzer'],
  ['Just Salad', '2853 Broadway'],
  ['Junzi Kitchen', '2896 Broadway'],
  ['Koronet Pizza', '2848 Broadway'],
  ['Morton Williams', '2941 Broadway'],
  ['Niko Coffee', '1090 Amsterdam Ave'],
  ['Panda Express', '2852 Broadway'],
  ['Pinkberry', '2851 Broadway'],
  ['Playa Bowls', '2851 Broadway'],
  ['Shake Shack', '2957 Broadway'],
  ['Subsconscious', '1213 Amsterdam Ave'],
  ['Tom’s Restaurant', '2880 Broadway'],
  ['University Hardware & Housewares', '2906 Broadway'],
  ['Grubhub', 'Delivery · link your Columbia campus card in Grubhub'],
])
  add('Flex partners', name, address, ['flex'])

export function methodFor(k: Key, bc: boolean): Method {
  return k === 'regular' || k === 'extra' || k === 'rollover'
    ? bc
      ? 'barnard'
      : 'swipe'
    : k
}
export function exchangeActive(date: string) {
  return (
    (date >= '2026-09-08' && date <= '2026-12-23') ||
    (date >= '2027-01-19' && date <= '2027-05-14')
  )
}
export function canLog(p: Place, method: Method, date: string) {
  if (!p.accepts.includes(method) && !p.check.includes(method)) return false
  if (
    (method === 'barnard' && p.area !== 'Barnard') ||
    (method === 'swipe' && p.area === 'Barnard')
  )
    return exchangeActive(date)
  if (date >= '2026-12-26' && date <= '2027-01-18' && method === 'swipe') {
    return date <= '2027-01-10'
      ? p.name === 'John Jay Dining Hall'
      : p.name === 'JJ’s Place' ||
          (date >= '2027-01-15' && p.name === 'Ferris Booth Commons')
  }
  if (
    date >= '2026-12-26' &&
    date <= '2027-01-18' &&
    (method === 'dollars' || method === 'flex') &&
    p.area === 'Columbia dining'
  )
    return false
  return true
}
