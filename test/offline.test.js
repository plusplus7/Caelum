import test from 'node:test'
import assert from 'node:assert/strict'
import {offlineDocument} from '../bin/offline.js'
import {numberedExample} from '../bin/import.js'
import {checkSlots} from '../atlas/slots.js'

test('standalone document, inert projection and closed slots',async()=>{
  const {data,slots}=numberedExample()
  const html=(await offlineDocument(data,slots)).toString()
  assert(!/\b(?:src|href)=|fetch\(|NH083|routes\.json|local\.js|sessionStorage/.test(html))
  assert.match(html,/Content-Security-Policy/)
  assert.match(html,/connect-src 'none'/)
  assert.match(html,/lang="zh-CN"/)
  const bytes=Buffer.from(html.match(/id="payload" hidden>([^<]+)/)[1],'base64')
  assert.deepEqual(JSON.parse(bytes),{data,slots})
  for(const bad of [[],[...slots,[]],slots.map(()=>[]),...['</script>','NH123\n',' NH1',123,null].map(number=>{
    const copy=structuredClone(slots)
    copy[0][0]={number}
    return copy
  })]) assert.throws(()=>checkSlots(data,bad))
})

test('historical cutoff, stable slots and public byte invariance', async()=>{
  const {historicalProjection}=await import('../bin/import.js')
  const {render}=await import('../bin/release.js')
  const columns=['departure_date','departure_airport','arrival_airport','status','airline','flight_number']
  const rows=['NH2','NH 0001A','','NH2','nh01a','NH91','NH92'].map((value,i)=>
    ['2020-01-0'+(i+1),'HND','SIN',i===5?'cancelled':'flown','NH',value].join(','))
  for(const mapped of [true,false]){
    const input=(records)=>Buffer.from([(mapped?columns.map((_,i)=>'c'+i):columns).join(','),...records].join('\n'))
    const project=records=>historicalProjection(input(records),{pairs:[],repeats:[]},
      mapped?{columns}:undefined,[],'2020-01-06',false)
    const {data,slots}=project(rows)
    assert.deepEqual(slots,[[{number:'NH 0001A'},{number:'NH2'},{number:'NH2'},{number:'nh01a'},{}]])
    assert.deepEqual(project(rows.slice().reverse()),{data,slots})
    assert.throws(()=>project([...rows,'2020-01-08,HND,SIN,flown,NH,</script>']))
    const original=await render(data,'/')
    const variant=project(rows.map(r=>r.replace('nh01a','NH998')))
    assert.deepEqual(original,await render(variant.data,'/'))
    assert.equal(Object.keys(original).length,6)
    assert(!Object.values(original).some(bytes=>bytes.includes('nh01a') || bytes.includes('privateView')))
  }
})
