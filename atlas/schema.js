// The build and browser share the same closed public data contract.
export function check(condition, code = 'INVALID_DATA') {
  if (!condition) throw new Error(code)
}

const exact = (object, names) => {
  check(object && Object.getPrototypeOf(object) === Object.prototype)
  check(Object.keys(object).every(k=>k && !k.includes('|')) && Object.keys(object).sort().join('|') === names)
}

export const maxGroup = 512, maxFlights = 4096
const limit = 9007199254740991n
export function hundredths(km) {
  check(typeof km === 'string' && /^(0|[1-9][0-9]{0,13})[.][0-9]{2}$/.test(km),'DISTANCE')
  const amount = BigInt(km.replace('.',''))
  check(amount <= limit,'DISTANCE')
  return amount
}

export function carrierLabel(name) {
  return typeof name==='string' && /^[\p{Script=Han}A-Za-z0-9 .·()（）&-]{1,60}$/u.test(name) &&
    /[\p{Script=Han}A-Za-z]/u.test(name) && name.trim()===name && !/\d{5}/.test(name)
}

export function validate(data, airports, carriers) {
  exact(data, 'airports|carriers|groups|version')
  check(data.version===2 && Array.isArray(data.groups))
  check(data.groups.length<=maxFlights,'TOTAL_LIMIT')
  const ports = new Set(), airlines = new Set()
  let previous='', remaining=maxFlights, budget=limit
  for (const g of data.groups) {
    exact(g, 'airline|anyEstimated|count|from|km|to|year')
    check(Number.isInteger(g.year) && g.year >= 1000 && g.year <= 9999)
    check(typeof g.from === 'string' && typeof g.to === 'string' && g.from !== g.to)
    check(typeof g.airline === 'string' && /^[A-Z0-9]{2}$|^-$/.test(g.airline))
    check(typeof g.anyEstimated === 'boolean')
    check(Number.isInteger(g.count) && g.count>0,'INVALID_COUNT')
    check(g.count<=maxGroup,'GROUP_LIMIT')
    check(g.count<=remaining,'TOTAL_LIMIT')
    remaining-=g.count
    const amount=hundredths(g.km)
    check(amount<=budget,'DISTANCE')
    budget-=amount
    const key = [g.year,g.airline,g.from,g.to].join('/')
    check(key>previous)
    previous=key
    ports.add(g.from).add(g.to)
    airlines.add(g.airline)
  }
  exact(data.airports, [...ports].sort().join('|'))
  exact(data.carriers, [...airlines].sort().join('|'))
  for (const code of ports) {
    check(/^[A-Z]{3}$/.test(code))
    const point = data.airports[code]
    check(Array.isArray(point) && point.length === 4)
    const [lon, lat, region, continent] = point
    check(Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90)
    check(typeof region === 'string' && /^[A-Z]{2}$/.test(region) && ['AF','AN','AS','EU','NA','OC','SA'].includes(continent))
    if (airports) check(JSON.stringify(point) === JSON.stringify(airports[code]))
  }
  for (const id of airlines) {
    const name = data.carriers[id]
    check(carrierLabel(name))
    if (carriers || id === '-') check(name === (id === '-' ? 'Unspecified' : carriers[id]))
  }
  return data
}
