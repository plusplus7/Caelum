import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { aggregate, parse, profile, airports, carriers } from '../bin/import.js'
import { validate } from '../atlas/schema.js'

const header='departure_date,departure_airport,arrival_airport,status'
const minimal='2022-05-12,HND,SIN,flown'
const build=(s,options)=>aggregate(Buffer.from(s),options)
const direct=(s= minimal,options)=>build(header+'\n'+s,options)

test('all continents, aliases, territories and canonical carriers',()=>{
  assert.equal(new Set(Object.values(airports).map(a=>a[3])).size,7)
  assert.equal(airports.HKG[2],'HK')
  assert.notDeepEqual(airports.ISL,airports.IST)
  const text=header+',airline\n'+minimal+',unique-secret'
  assert.throws(()=>build(text),/CARRIER/)
  const data=build(text,{spec:{columns:(header+',airline').split(','),carriers:{'unique-secret':'NH'}}})
  assert.deepEqual(data.carriers,{NH:'All Nippon Airways'})
  assert.throws(()=>build(text,{spec:{columns:(header+',airline').split(','),carriers:{AA:'NH'}}}),/CARRIER/)
  assert(!JSON.stringify(data).includes('unique-secret'))
  assert.deepEqual(direct().carriers,{'-':'Unspecified'})
  data.carriers.NH='not catalogued'
  assert.throws(()=>validate(data,airports,carriers))
})
test('strict UTF-8, quoting, row widths, dates, time, airport and distances',()=>{
  assert.throws(()=>parse(Buffer.from([255])))
  assert.deepEqual(parse(Buffer.from('\ufeffone,two\r\n"a,b","x""y"\r\n')).rows,[['a,b','x"y']])
  for(const v of ['a,b\nx','a,b\n"unfinished,x','a\n"a"junk','a\nb"c','a,a\n1,2',
    header+',extra\n'+minimal+',x',header+'\n2023-02-29,HND,SIN,flown',header+'\n2024-02-29,NOTACODE,SIN,flown',
    header+',departure_time\n'+minimal+',24:01',header+',distance_km\n'+minimal+',Infinity',
    header+',arrival_date\n'+minimal+',2022-05-08']) assert.throws(()=>build(v))
})
test('status accounting, aliases, fresh attestation and mapping safety',()=>{
  const stub='departure_date,departure_airport,arrival_airport\n2020-05-01,HND,SIN'
  assert.throws(()=>build(stub))
  assert.equal(build(stub,{attest:true}).groups.length,1)
  assert.throws(()=>build(stub))
  assert.throws(()=>direct(minimal,{attest:true}))
  for(const status of ['booked','cancelled','unknown','no_show']) assert.equal(direct(minimal.replace('flown',status)).groups.length,0)
  for(const status of ['', 'maybe']) assert.throws(()=>direct(minimal.replace('flown',status)))
  const src='date,from,to,Ticket Status\n2022-05-12,HND,SIN,cancelled'
  const cols=header.split(',')
  for(const columns of [cols.slice(0,3),[...cols.slice(0,3),'flight_number']]) {
    assert.throws(()=>build(src,{spec:{columns},attest:true}))
  }
  assert.throws(()=>build(src,{spec:{columns:cols,statuses:{cancelled:'flown'}}}))
  assert.equal(build(src,{spec:{columns:cols}}).groups.length,0)
  for(const bad of [{version:2},{script:'x'},{url:'https://invalid.invalid'},{dateFormat:'auto'},{unit:'auto'}]) {
    assert.throws(()=>build(src,{spec:{columns:cols,...bad}}))
  }
})
test('equivalent declarative conversion, explicit units and sanitized profile',()=>{
  const source='hostile secret,from,to,travel_status,miles\n12/05/2022,HND,SIN,YES,100'
  const columns=[...header.split(','),'distance_km']
  const spec={columns,dateFormat:'DMY',statuses:{YES:'flown'},unit:'mi'}
  assert.deepEqual(build(source,{spec}),build(header+',distance_km\n'+minimal+',160.9344'))
  for (const key of ['dateFormat','unit','statuses']) {
    const partial={...spec}; delete partial[key]
    assert.throws(()=>build(source,{spec:partial}))
  }
  const safe=profile(Buffer.from(source))
  assert.deepEqual(safe,profile(Buffer.from(source)))
  assert(!/secret|YES|HND|SIN|100|2022/.test(JSON.stringify(safe)))
  assert(safe.every(v=>Object.keys(v).join(',')==='header,type'))
})
test('duplicates, contradictory evidence and distinct legs',()=>{
  assert.throws(()=>direct(minimal+'\n'+minimal),/CONFLICT/)
  assert.throws(()=>direct(minimal+'\n'+minimal.replace('flown','cancelled')),/CONFLICT/)
  for (const [column,a,b] of [['flight_number','DEMO1','DEMO2'],['departure_time','10:30','13:30']]) {
    assert.equal(build(header+','+column+'\n'+minimal+','+a+'\n'+minimal+','+b).groups[0].count,2)
  }
})
test('Inclusive UTC day, leap day, date line, future and departure year',()=>{
  const text=header+',arrival_date\n2025-12-31,HND,SIN,flown,2026-01-01\n2026-01-01,SIN,SYD,flown,2026-01-01'
  const original=process.env.TZ
  const clock=Date.now
  try {
    for(const tz of ['Etc/GMT+8','Asia/Tokyo']) {
      process.env.TZ=tz
      let tick=Date.parse('2025-12-31T23:59:59Z')
      Date.now=()=>{const t=tick; tick+=1000; return t}
      assert.equal(build(text).groups.length,0)
      assert.deepEqual(build(text).groups.map(g=>g.year),[2025,2026])
    }
  } finally { Date.now=clock; if(original) process.env.TZ=original; else delete process.env.TZ }
  const now=Date.parse('2024-02-29T00:00:00Z')
  for (const spec of [undefined,{columns:header.split(',')}]) {
    const leg='2024-02-29,HND,SIN,flown'
    assert.equal(direct(leg,{now:now-1,spec}).groups.length,0)
    assert.equal(direct(leg,{now,spec}).groups.length,1)
    for (const status of ['unknown','cancelled','booked']) {
      assert.equal(direct(leg.replace('flown',status),{now,spec}).groups.length,0)
    }
    const options={now,spec:spec && {columns:[...spec.columns,'arrival_date']}}
    const withArrival=(s,date)=>build(header+',arrival_date\n'+s+','+date,options).groups.length
    assert.equal(withArrival(leg,''),1)
    assert.equal(withArrival(leg,'2024-02-29'),1)
    assert.equal(withArrival(leg,'2024-03-01'),0)
    assert.equal(withArrival('2024-03-01,HND,SIN,flown','2024-02-29'),0)
    assert.throws(()=>withArrival(leg,'2024-02-30'),/DATE/)
  }
  assert.equal(build(header+',arrival_date\n'+minimal+',2022-05-11').groups.length,1)
  assert.deepEqual(direct('9999-01-01,HND,SIN,flown'),{version:2,groups:[],airports:{},carriers:{}})
})
test('directed deterministic totals, estimate flag, excluded facets and closed schema',()=>{
  const h=header+',distance_km,airline\n'
  const rows=[minimal+',15,NH','2022-05-13,SIN,HND,flown,-1,NH','2022-05-14,SFO,JFK,unknown,20,AA']
  const data=build(h+rows.join('\n'))
  assert.deepEqual(build(h+rows.reverse().join('\n')),data)
  assert.equal(data.groups.length,2)
  assert.equal(data.groups[0].count,1)
  assert(data.groups[1].anyEstimated && data.groups[1].km>5300)
  assert(!JSON.stringify(data).includes('SFO'))
  for (const obj of [{...data,secret:1},{...data,groups:[...data.groups,...data.groups]},
    {...data,groups:[{...data.groups[0],date:'secret'}]},{...data,carriers:{NH:'a',AA:'b'}}]) assert.throws(()=>validate(obj))
  assert.equal(aggregate(readFileSync('examples/demo.csv')).groups.length,13)
})
