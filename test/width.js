// Synthetic loopback only. Paint times include one frame after the canvas callback.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {aggregate} from '../bin/import.js'
import os from 'node:os'
const url=new URL(process.env.ATLAS_URL)
assert.equal(url.hostname,'127.0.0.1')
const demo=aggregate(readFileSync('examples/demo.csv'))
assert.deepEqual(await (await fetch(new URL('routes.json',url))).json(),demo)
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({executablePath:process.env.CHROME})
const dpr=Number(process.env.DPR||1)
console.log(browser.version(),os.cpus()[0].model,'1360x900 DPR',dpr)
try {
 for (const [total,projection] of [[4096,'mixed'],[512,'flat'],[512,'globe'],[4096,'flat'],[4096,'globe']]) {
  const mixed=projection==='mixed'
  const p=await browser.newPage({viewport:{width:1360,height:900},deviceScaleFactor:dpr,hasTouch:true})
  const q=s=>p.locator(s)
  const cdp=await p.context().newCDPSession(p)
  const payload={version:2,groups:Array.from({length:total/512},(_,i)=>({
    year:2000+i,from:i%2?'SIN':'HND',to:i%2?'HND':'SIN',airline:'NH',count:512,km:'1.00',anyEstimated:false})),
    airports:{HND:demo.airports.HND,SIN:demo.airports.SIN},carriers:{NH:demo.carriers.NH}}
  if (mixed) {
    payload.groups.at(-1).count--
    payload.groups.push({...payload.groups[0],year:2008,to:'JFK',count:1})
    payload.airports.JFK=demo.airports.JFK
  }
  await p.route('**/routes.json',r=>r.fulfill({json:payload}))
  await p.addInitScript(()=>{
    const Native=window.Path2D,ids=new WeakMap()
    window.measure={created:0,seen:new Set(),markers:[],frames:0}
    window.Path2D=class extends Native {
      constructor(...args){super(...args);ids.set(this,++measure.created)}
    }
    const ctx=CanvasRenderingContext2D.prototype
    for (const name of ['stroke','arc','drawImage','isPointInStroke']) {
      const original=ctx[name]
      ctx[name]=function(...args){
        if (this.canvas.id==='map') {
          if (name==='drawImage') {measure.frames++;measure.markers=[];measure.seen.clear()}
          if (name==='arc' && args[2]===4) measure.markers.push({x:args[0],y:args[1]})
          if (name==='stroke' && ids.has(args[0])) {
            measure.seen.add(ids.get(args[0]))
            if (this.strokeStyle==="#76cbff") measure.core=this.lineWidth
          }
          if(name==='isPointInStroke' && this.lineWidth!==16) throw Error('hit width')
        }
        return original.apply(this,args)
      }
    }
  })
  await p.goto(url.href)
  await q('#'+(mixed?'globe':projection)).click()
  await q('#list button').first().click()
  await q('#width').focus()
  const totals=await q('#totals').innerText()
  const point=await p.evaluate(()=>measure.markers[0])
  const picks=async()=>{
    await q('#map').tap({position:point})
    await q('#chooser').waitFor()
    const labels=await p.evaluate(()=>{
      const result=[],next=document.querySelectorAll('#pickPages button')[2]
      do {
        result.push(...Array.from(document.querySelectorAll('#picks button'),b=>b.getAttribute('aria-label')))
        if (next.disabled) return result
        next.click()
      } while(result.length<=4096)
    })
    return labels
  }
  const initial=await picks()
  assert.equal(initial.length,total)
  await q('#cancel').click()
  await q('#width').press('Home')
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.deepEqual(await picks(),initial)
  await q('#cancel').click()
  await q('#width').focus()
  const sample=async()=>{
    await cdp.send('HeapProfiler.collectGarbage')
    return {...await p.evaluate(()=>({created:measure.created,paths:measure.seen.size})),bytes:(await cdp.send('Runtime.getHeapUsage')).usedSize}
  }
  const run=values=>p.evaluate(async stops=>{
    const slider=document.querySelector('#width')
    const t=performance.now(),before=measure.frames
    for (const v of stops) {
      if(typeof v==='boolean') {document.querySelector('#casing').click(); continue}
      slider.value=v
      slider.dispatchEvent(new Event('input'))
    }
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    if(measure.frames-before!==1 || document.activeElement!==slider ||
      measure.core!==1+Number(slider.value)) throw Error('unexpected paint or focus')
    return Math.round(performance.now()-t)
  },values)
  await run([1.5])
  const samples=[await sample()],ms=[]
  for(let cycle=1;cycle<=10;cycle++){
    for(const v of [1,1.5,4,1.5]) ms.push(await run([v]))
    if(cycle%5===0) samples.push(await sample())
  }
  const keys=[]
  for (let i=0;i<10;i++) {
    await p.waitForTimeout(100)
    await p.evaluate(()=>{
      const slider=document.querySelector('#width')
      slider.addEventListener('input',()=>{measure.started=performance.now()},{once:true})
      measure.before=measure.frames
    })
    await p.keyboard.press(i%2?'End':'Home')
    keys.push(await p.evaluate(async expected=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      if (measure.core!==expected || measure.frames!==measure.before+1 ||
          document.activeElement.id!=='width') throw Error('spaced key paint or focus')
      return Math.round(performance.now()-measure.started)
    },i%2?5:2))
  }
  const burst=await run([4,1,1.5,1,4])
  const toggles=[],off=[],mixedBursts=[]
  for(let i=0;i<10;i++){
    await p.waitForTimeout(100)
    toggles.push(await run([true]))
  }
  mixedBursts.push(await run([4,true,1.5,4,1]))
  assert(!await q('#casing').isChecked())
  for(let i=0;i<10;i++) for(const v of [1,1.5,4,1.5]) off.push(await run([v]))
  mixedBursts.push(await run([1,true,1.5,1,4]))
  assert(await q('#casing').isChecked())
  mixedBursts.push(await run([1,true,1.5,1,4]))
  assert(!await q('#casing').isChecked())
  assert(samples.every(r=>r.created===samples[0].created&&r.paths===samples[0].paths))
  assert.equal(await q('#totals').innerText(),totals)
  assert.equal(await q('#list [aria-pressed=true]').count(),1)
  assert.deepEqual(await picks(),initial)
  await q('#picks button').last().press('Enter')
  assert.equal(await q('#list button').last().getAttribute('aria-pressed'),'true')
  if (mixed) {
    // The final pick is HND–JFK. Return to the centroid, then rotate JFK
    // behind the limb. Inspect actual route pixels before markers and text.
    assert.match(await q('#list button').last().getAttribute('aria-label'),/JFK/)
    await p.evaluate(()=>{
      const c=document.querySelector('#map'),ctx=c.getContext('2d')
      const {arc,drawImage,fill,stroke}=ctx
      let pending=false,halo=false,glyph=false,background
      ctx.drawImage=function(...args){
        pending=true
        halo=glyph=false
        drawImage.apply(this,args)
        background=this.getImageData(0,0,c.width,c.height).data
      }
      ctx.stroke=function(...args){
        if (pending && this.strokeStyle==='#fffdf0' && this.lineWidth>2) halo=true
        stroke.apply(this,args)
      }
      ctx.fill=function(...args){
        if (pending && halo && args[0] instanceof Path2D) glyph=true
        fill.apply(this,args)
      }
      ctx.arc=function(...args){
        if (pending) {
          pending=false
          const w=c.width,h=c.height,r=(Math.min(w,h)/2-24*devicePixelRatio)
          const pixels=this.getImageData(0,0,w,h).data
          let outside=0,near=0
          for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
            const i=4*(y*w+x),d=(x+.5-w/2)**2+(y+.5-h/2)**2
            // Allow a device-pixel fringe for the sphere border and AA.
            if (d>(r+2)**2 && (pixels[i]!==background[i] || pixels[i+1]!==background[i+1] ||
                pixels[i+2]!==background[i+2] || pixels[i+3]!==background[i+3])) outside++
            if (d>(r-4*devicePixelRatio)**2 && pixels[i]===118 &&
                pixels[i+1]===203 && pixels[i+2]===255) near++
          }
          measure.ink={outside,near,halo,glyph}
        }
        arc.apply(this,args)
      }
    })
    await q('#home').click()
    const b=await q('#map').boundingBox()
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2)
    await p.mouse.down()
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2-90)
    await p.mouse.up()
    for (const outlined of [false,true]) for (const key of ['Home','End']) {
      await q('#casing').setChecked(outlined)
      await q('#width').press(key)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      const ink=await p.evaluate(()=>measure.ink)
      assert.equal(ink.outside,0)
      assert(ink.near>0 && ink.halo && ink.glyph,JSON.stringify(ink))
    }
  }
  const sorted=[...ms].sort((a,b)=>a-b)
  console.log(JSON.stringify({projection,total,ms,median:(sorted[19]+sorted[20])/2,p95:sorted[37],max:sorted[39],burst,keys,samples,toggles,off,mixedBursts}))
  await p.close()
 }
} finally { await browser.close() }
