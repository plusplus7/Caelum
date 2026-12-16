import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
import {aggregate} from '../bin/import.js'
import {readFileSync} from 'node:fs'
const url=new URL(process.env.ATLAS_URL)
assert.equal(url.hostname,'127.0.0.1')
const demo=aggregate(readFileSync('examples/demo.csv'))
assert.deepEqual(await (await fetch(new URL('routes.json',url))).json(),demo)
const browser=await chromium.launch()
try {
 for(const lang of ['en','zh-CN']) for(const width of [320,1360]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:true})
  const q=s=>page.locator('#'+s)
  await page.goto(url.href+(lang==='en'?'':'#zh-CN'))
  await q('list button').first().waitFor()
  assert.equal(await q('width').inputValue(),'1.5')
  assert(await q('casing').isChecked())
  assert(!await q('groupOrder').isVisible())
  await q('list button').first().click()
  const stable=()=>page.locator('#summary,#totals,#list').allTextContents()
  const before=await stable()
  for(const mode of ['flat','globe']){
   await q(mode).click()
   for(let n=0;n<2;n++){
    await q('casing').tap()
    await q('width').press('Home')
    for(let i=0;i<=12;i++){
     if(i) await q('width').press('ArrowRight')
     assert.equal(await q('width').inputValue(),String(1+i/4))
     assert.equal(await q('width').getAttribute('aria-valuetext'),await q('measure').textContent())
    }
    await q('normal').press('Enter')
    assert.equal(await q('width').inputValue(),'1.5')
    assert.equal(await q('casing').isChecked(),!!n)
   }
  }
  await q('groups summary').tap()
  for(const value of ['count-asc','count-desc','year-asc','year-desc']){
   await q('groupOrder').focus()
   await q('groupOrder').selectOption(value)
   assert(await q('groupOrder').evaluate(e=>e===document.activeElement))
   const [field,dir]=value.split('-')
   const ordered=demo.groups.slice().sort((a,b)=>(a[field]-b[field])*(dir==='asc'?1:-1))
   assert.deepEqual(await q('sums strong').allTextContents(),ordered.slice(0,8).map(g=>g.from+' → '+g.to))
   assert.deepEqual(await stable(),before)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await q('groups summary').press('Space')
  assert(!await q('groupOrder').isVisible())
  // Count sort is numeric, and reversal never reverses canonical ties.
  const groups=Array.from({length:17},(_,i)=>({
    year:2000+Math.floor(i/2),from:i%2?'SIN':'HND',to:i%2?'HND':'SIN',
    airline:'NH',count:i%4<2?10:2,km:'1.00',anyEstimated:i%2===0
  }))
  const {HND,SIN}=demo.airports
  await page.route('**/routes.json',r=>r.fulfill({json:{version:2,groups,airports:{HND,SIN},carriers:{NH:demo.carriers.NH}}}))
  await page.addInitScript(()=>{
    const context=CanvasRenderingContext2D.prototype
    const {arc,stroke,drawImage,isPointInStroke}=context
    context.arc=function(x,y,r,...args){
      if(r===4 && this.canvas.id==='map') window.marker={x,y}
      return arc.call(this,x,y,r,...args)
    }
    context.drawImage=function(...args){
      if(this.canvas.id==='map') window.paint={ink:0,halo:0}
      return drawImage.apply(this,args)
    }
    context.stroke=function(path){
      if(path instanceof Path2D && this.canvas.id==='map'){
        if(this.strokeStyle==='#0a2530') window.paint.ink++
        if(this.strokeStyle==='#fffdf0') window.paint.halo++
        if(this.strokeStyle==='#76cbff') window.paint.active=this.lineWidth
      }
      return stroke.apply(this,arguments)
    }
    context.isPointInStroke=function(...args){
      if(this.lineWidth!==16) throw Error('changed pick width')
      return isPointInStroke.apply(this,args)
    }
  })
  await page.reload()
  await q('list button').first().click()
  if(lang==='en') for(const mode of ['globe','flat']){
    await q(mode).click()
    const point=await page.evaluate(()=>window.marker)
    let expected
    for(const cased of [true,false]) {
      await q('casing').setChecked(cased)
      for(let i=0;i<=12;i++){
        await q('width').press(i?'ArrowRight':'Home')
        const result=await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(window.paint)))))
        assert.equal(result.active,2+i/4)
        assert(result.halo>0 && !!result.ink===cased)
        await q('map').tap({position:point})
        await q('chooser').waitFor()
        const names=await page.evaluate(()=>{
          const labels=[],next=document.querySelectorAll('#pickPages button')[2]
          do {
            labels.push(...Array.from(document.querySelectorAll('#picks button'),n=>n.getAttribute('aria-label')))
            if(next.disabled) return labels
            next.click()
          } while(labels.length<=4096)
        })
        assert.equal(names.length,groups.reduce((n,g)=>n+g.count,0))
        expected??=names
        assert.deepEqual(names,expected)
        await q('cancel').click()
      }
    }
  }
  await q('groups summary').click()
  for(const value of ['count-asc','count-desc','year-asc','year-desc']){
    await q('groupOrder').selectOption(value)
    const [field,dir]=value.split('-')
    const wanted=groups.slice().sort((a,b)=>(a[field]-b[field])*(dir==='asc'?1:-1))
    for(const start of [0,8,16]){
      if(start) await q('groupPages button').nth(2).press('Enter')
      const pageRows=wanted.slice(start,start+8)
      assert.deepEqual(await q('sums strong').allTextContents(),pageRows.map(g=>g.from+' → '+g.to))
      assert.deepEqual(await q('sums span').evaluateAll(a=>a.map(e=>Number(e.textContent.slice(0,4)))),pageRows.map(g=>g.year))
    }
    await q('groups summary').tap()
    await q('groups summary').tap()
    assert.equal(await q('groupPages span').innerText(),'17–17 / 17')
  }
  for (const count of [8,9]) {
    groups.length=0
    for(let i=0;i<count;i++) groups.push({year:2010+i,from:'HND',to:'SIN',airline:'NH',count:1,km:'1.00',anyEstimated:false})
    await page.reload()
    await q('groups summary').click()
    assert.equal(await q('sums li').count(),8)
    assert.equal(await q('groupPages button').nth(2).isVisible(),count===9)
    if(count===9){
      await q('groupPages button').nth(2).click()
      assert.equal(await q('sums li').count(),1)
    }
  }
  await page.close()
 }
}finally{await browser.close()}
