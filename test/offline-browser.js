// Scratch output only. The fixed example never reads a user source or approval.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium,webkit}=createRequire(import.meta.url)('playwright')
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {numberedExample} from '../bin/import.js'
import {offlineDocument} from '../bin/offline.js'

const root=mkdtempSync(join(tmpdir(),'caelum-demo-'))
console.log(root)
const {data,slots}=numberedExample()
const html=await offlineDocument(data,slots)
const put=(name,bytes)=>{
  const file=join(root,name+'.html')
  writeFileSync(file,bytes,{mode:0o600,flag:'wx'})
  return pathToFileURL(file).href
}
const url=put('synthetic',html)
const broken=put('corrupt',html.toString().replace('id="payload" hidden>','id="payload" hidden>AA'))
for (const engine of [chromium,webkit]) {
  const browser=await engine.launch()
  try {
    for (const width of [320,1360]) {
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:true,offline:true})
      page.setDefaultTimeout(4500)
      const q=s=>page.locator('#'+s)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
      page.on('request',r=>{if(!r.url().startsWith(url) && r.url()!==broken) errors.push(r.url())})
      await page.addInitScript(()=>{
        const ctx=CanvasRenderingContext2D.prototype
        const fill=ctx.fillText
        ctx.fillText=function(text,x,y){
          if (text==='HND') window.hnd=window.lastAirport
          return fill.apply(this,arguments)
        }
        const arc=ctx.arc
        ctx.arc=function(x,y,r){
          if(r===4) window.lastAirport={x,y}
          return arc.apply(this,arguments)
        }
      })
      await page.goto(url)
      await q('year').waitFor()
      assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN')
      await page.clock.install()
      await page.clock.fastForward(960000)
      for (const lang of ['zh-CN','en']) {
        assert.equal(await page.locator('html').getAttribute('lang'),lang)
        assert.equal(await q('list .caption').count(),7)
        assert.equal(await q('list .caption').first().innerText(),'NH 081A')
        assert(await q('privateNotice').isVisible())
        await q('flat').click()
        const marker=await page.evaluate(()=>window.hnd)
        if(width>320) {
          assert(marker)
          await q('map').tap({position:marker})
          await q('chooser').waitFor()
          assert.match(await q('picks .caption').first().innerText(),lang==='en'?/Flight NH 081A/:/航班号 NH 081A/)
          await q('cancel').click()
        }
        await q('width').press('End')
        await q('casing').uncheck()
        await q('normal').click()
        await q('globe').click()
        await q('list button').first().press('Enter')
        assert.match(await q('summary').innerText(),/NH 081A/)
        await q('close').press('Enter')
        await q('year').selectOption('2023')
        assert.equal(await q('list .caption').count(),1)
        await q('reset').click()
        await q('groups summary').click()
        await q('groupOrder').selectOption('count-desc')
        assert.equal(await q('sums li').count(),7)
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        if(engine===chromium) {
          await page.evaluate(()=>scrollTo(0,0))
          await page.screenshot({path:join(root,lang+'-'+width+'.png'),fullPage:true})
        }
        await q('groups summary').click()
        await q('language').click()
      }
      await page.goto('about:blank')
      await page.goto(url)
      await q('year').waitFor()
      assert.equal(await q('list .caption').count(),7)
      await page.goto(broken)
      await q('payload').waitFor({state:'detached'})
      assert(await q('recoveryText').isVisible())
      assert(!await q('year').isVisible())
      assert.equal(await q('list button').count(),0)
      assert.deepEqual(errors,[])
      await page.close()
    }
    const noScript=await browser.newPage({javaScriptEnabled:false,offline:true,viewport:{width:320,height:812}})
    await noScript.goto(url)
    assert(await noScript.locator('#recoveryText [lang=en]').isVisible())
    assert(await noScript.locator('#privateNotice [lang=zh-CN]').isVisible())
    assert(!await noScript.locator('#year').isVisible())
    console.log(engine.name(),browser.version(),'passed')
  }finally{await browser.close()}
}
