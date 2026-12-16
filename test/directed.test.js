import test from 'node:test'
import assert from 'node:assert/strict'
import {geoDistance,geoEquirectangular,geoOrthographic} from 'd3-geo'
import {aggregate,carriers,airports} from '../bin/import.js'
import {render} from '../bin/release.js'
import {reviewedCatalog} from '../bin/review.js'
import {validate} from '../atlas/schema.js'
import {frame,fragments,arrow,arrowRadius} from '../atlas/paths.js'

const columns='departure_date,departure_airport,arrival_airport,status,airline,distance_km,flight_number'.split(',')
const row=(day=1,km='10',from='AKL',to='SFO',year=2020)=>[year+'-01-'+String(day).padStart(2,'0'),from,to,'flown','NZ',km,'MARKER'+day]
const csv=(rows,mapped)=>Buffer.from([mapped?columns.map((_,i)=>'column_'+i):columns,...rows].join('\n'))
const run=(rows,mapped,unit='km')=>aggregate(csv(rows,mapped),{spec:mapped?{columns,unit}:undefined})
function both(rows) {
  const result=run(rows,false)
  assert.deepEqual(run(rows,true),result)
  return result
}
function refuse(rows,pattern) {
  for(const mapped of [false,true]) assert.throws(()=>run(rows,mapped),pattern)
}
async function same(a,b) {
  for (const base of ['/','/flights/']) {
    const files=await render(a,base)
    assert.equal(Object.keys(files).length,6)
    assert.deepEqual(files,await render(b,base))
    for(const file of Object.values(files)) assert.doesNotMatch(file.toString(),/MARKER|2020-01-|private-alias|unused-fixture|review-scope/)
  }
}

test('exact decimal sum, estimates, conversion and cumulative boundaries',()=>{
  assert.equal(both([row(1,'10.004'),row(2,'10.001')]).groups[0].km,'20.01')
  assert.deepEqual(both([row(1,'6286.50')]),run([row(1,'3906.25')],true,'mi'))
  const tiny=both([row(1,'.0000000001')]).groups[0]
  assert.equal(tiny.km,'0.00')
  assert.equal(tiny.anyEstimated,false)
  for(const v of ['90071992547409.90','90071992547409.91']) assert.equal(both([row(1,v)]).groups[0].km,v)
  for(const v of ['90071992547409.92','90071992547409.915']) refuse([row(1,v)],/DISTANCE/)
  const top=row(1,'90071992547409.90')
  both([top,row(2,'.01','SFO','AKL')])
  refuse([top,row(2,'.02','SFO','AKL')],/DISTANCE/)
  const data=both([row()])
  for(const km of [1,null,'-1.00',' 1.00','1.00\n','1e1','1','1.0','01.00','1.000','1.005','NaN','Infinity','90071992547409.92']) {
    assert.throws(()=>validate({...data,groups:[{...data.groups[0],km}]}),/DISTANCE/)
  }
})
test('closed v2, five directed seam legs and immutable visible geometry',async()=>{
  const rows=[row(1,10500),row(2,10500),row(3,10500),row(4,10510,'SFO','AKL'),row(5,10510,'SFO','AKL')]
  const data=both(rows)
  assert.deepEqual(data.groups.map(g=>[g.from,g.count,g.km]),[['AKL',3,'31500.00'],['SFO',2,'21020.00']])
  for(const bad of [{version:1},{legs:[]},{groups:data.groups.toReversed()},{groups:[{...data.groups[0],estimated:true}]}]) {
    assert.throws(()=>validate({...data,...bad}))
  }
  await same(data,both(rows.toReversed().map(([d,...rest])=>[d.replace('-01-','-02-'),...rest])))
  const sample=frame(airports.AKL,airports.SFO)
  const projection=geoEquirectangular().scale(180)
  const paths=new Set()
  for (const [i,g] of data.groups.entries()) for(let rank=0;rank<g.count;rank++) {
    const points=sample({g:{sizes:[3,2],reverse:!!i,offset:0},rank},180)
    paths.add(JSON.stringify(points))
    const parts=fragments(projection,points)
    assert.equal(parts.length,2)
    assert(parts.every(p=>p.length>=2))
    const glyph=parts.map(p=>arrow(p,()=>true)).find(Boolean)
    assert.equal(Math.sign(Math.cos(glyph[2])),i?-1:1)
    assert.equal(fragments(geoOrthographic(),points).length,0)
  }
  assert.equal(paths.size,5)
  assert(!arrow([[0,0],[23.99,0]],()=>true))
  assert.deepEqual(arrow([[0,0],[24,0]],x=>x-5>=4),[12,0,0])
  assert(!arrow([[0,0],[24,0]],x=>x-5-3.01>=4))
})
test('private changes do not affect assets, multiplicity or rank',async()=>{
  const estimate=String(geoDistance(airports.AKL,airports.SFO)*6371.0088)
  for (const [a,b] of [[[10,30],[15,25]],[['',10,30],[15,25,'']],[['',estimate,40],[40,'','']]]) {
    const data=amounts=>both(amounts.map((distance,i)=>row(i+1,distance)))
    await same(data(a),data(b))
  }
})
test('maximum group and collection checked on both inputs before use',()=>{
  const dense=Array.from({length:4097},(_,i)=>[...row(1,1,'AKL','SFO',2000+Math.floor(i/512)).slice(0,6),'F'+i])
  for(const n of [511,512,4095,4096]) assert.equal(both(dense.slice(0,n)).groups.reduce((s,g)=>s+g.count,0),n)
  refuse(dense,/LIMIT/)
  refuse([...dense.slice(0,512),row(1,1,'AKL','SFO',2000)],/LIMIT/)
  const many=dense.map((_,i)=>[(1000+i%1000)+'-01-01','AKL','SFO','flown',
    ['BA','AA','UA','NZ','SQ'][Math.floor(i/1000)],'1','F'+i])
  refuse(many,/LIMIT/)
  const data=both(many.slice(0,-1))
  assert.equal(data.groups.length,4096)
  for(const count of [0,-1,.5,'1',513,Number.MAX_SAFE_INTEGER,2**53]) {
    assert.throws(()=>validate({...data,groups:[{...data.groups[0],count}]}),/LIMIT|INVALID_COUNT/)
  }
})
test('owner-only catalog requires independent exact scoped approval',()=>{
  const pairs=[['Z0','Example Air'],['Z1','unused-fixture']]
  const approval={scope:'review-scope',pairs}
  assert.equal(reviewedCatalog(carriers,approval,approval.scope,pairs).Z0,'Example Air')
  for(const entries of [[['Q0','Example Air']], [['Z0','Changed']], [['NZ','Shadow']], [['Z0','Same'],['Z1','Same']]]) {
    assert.throws(()=>reviewedCatalog(carriers,approval,approval.scope,entries))
    if (entries.length===2 || entries[0][0]==='NZ') assert.throws(()=>reviewedCatalog(carriers,{...approval,pairs:entries},approval.scope,entries))
  }
  assert.throws(()=>reviewedCatalog(carriers,approval,'another',pairs))
  assert.throws(()=>reviewedCatalog(carriers,undefined,'another',pairs))
  refuse([[...row().slice(0,4),'Z0','1','X']],/CARRIER/)
})
test('320px short and limb-clipped runs regain arrows only with enough clear length',()=>{
  for(const [projection,points] of [
    [geoOrthographic(),[[50,0],[110,0]]],
    [geoEquirectangular(),[[-6,0],[6,0]]]
  ]) {
    projection.translate([160,160]).clipExtent([[0,0],[320,320]]).precision(0)
    const short=fragments(projection.scale(96),points)[0]
    assert(!arrow(short,()=>true))
    const long=fragments(projection.scale(138),points)[0]
    const forward=arrow(long,(x,y)=>x-long[0][0]>=14 && long.at(-1)[0]-x>=14 && y===160)
    assert.equal(forward[2],0)
    assert.equal(Math.abs(arrow(long.toReversed(),()=>true)[2]),Math.PI)
    assert(!arrow(long,()=>false))
  }
  const run=[[0,0],[24,0]]
  for(const scale of [1,2]) for(const active of [false,true]) {
    const radius=arrowRadius(active)
    assert(radius>=Math.hypot(4,4)+(active?2:1))
    for(const clearance of [3.99,4]) {
      const boundary=(12-radius-clearance)*scale
      assert.equal(!!arrow(run,x=>x-radius-boundary/scale>=4),clearance===4)
    }
  }
})

test('public code colours are stable and retain contrast against the route casing',async()=>{
  const {carrierColor,routeColor,ink,ivory}=await import('../atlas/palette.js')
  const fixed={NZ:'#ffca69',NH:'#76cbff',SQ:'#ff9d86',CX:'#f3a7d3',QF:'#83e5c4',BA:'#c9b4ff',UA:'#dceb82','-':'#d2dde5'}
  for(const [id,hex] of Object.entries(fixed)) assert.equal(carrierColor(id),hex)
  const codes=[...Object.keys(carriers),'00','99','Z9','-']
  const reference=new Map(codes.map(k=>[k,carrierColor(k)]))
  const luminance=hex=>hex.slice(1).match(/../g).reduce((sum,v,i)=>{
    const s=parseInt(v,16)/255
    return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)
  },0)
  for(const code of codes.toReversed()) {
    assert.equal(routeColor(code,false),reference.get(code))
    assert.notEqual(routeColor(code,true),reference.get(code))
    for(const hex of [routeColor(code,true),routeColor(code,false),ivory]) {
      assert.match(hex,/^#[0-9a-f]{6}$/)
      assert((luminance(hex)+.05)/(luminance(ink)+.05)>=3)
    }
  }
})
