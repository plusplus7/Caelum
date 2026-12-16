// Synthetic ordinary preview plus a disconnected numbered copy, in fresh storage.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {numberedExample,aggregate} from '../bin/import.js'
import {offlineDocument} from '../bin/offline.js'

const {chromium,webkit,expect}=createRequire(import.meta.url)('playwright/test')
const preview=new URL(process.env.ATLAS_URL)
assert.equal(preview.hostname,'127.0.0.1')
assert.deepEqual(await (await fetch(new URL('routes.json',preview))).json(),aggregate(readFileSync('examples/demo.csv')))
const root=mkdtempSync(join(tmpdir(),'heading-check-'))
console.log(root)
function put(name,content){
  const path=join(root,name+'.html')
  writeFileSync(path,content,{mode:0o600,flag:'wx'})
  return pathToFileURL(path).href
}
const {data,slots}=numberedExample()
const html=(await offlineDocument(data,slots)).toString()
const standalone=put('synthetic',html)
const damaged=put('damaged',html.replace('id="payload" hidden>','id="payload" hidden>AA'))
const blocked=put('blocked',html.replace(/script-src [^;]+;/,"script-src 'none';"))
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try{
    for(const offline of [false,true]) for(const width of [320,1360]){
      const page=await browser.newPage({offline,viewport:{width,height:900},hasTouch:true})
      page.setDefaultTimeout(4000)
      for(const lang of ['en','zh-CN']){
        const title=lang==='en'?'Distance by group':'分组里程'
        await page.goto((offline?standalone:preview.href)+'#'+lang)
        await page.locator('#list button').first().waitFor()
        const heading=page.getByRole('heading',{name:title,level:2,exact:true})
        const toggle=page.locator('#groups summary')
        for(const expanded of [false,true]){
          await heading.waitFor()
          assert.equal(await heading.count(),1)
          assert.equal(await page.getByRole('heading',{level:2}).count(),2)
          const count=await page.locator('#groupCount').innerText()
          assert.match(count,/^\d+ (groups|组)$/)
          const name=title+' '+count
          await expect(toggle).toHaveAccessibleName(name)
          if(engine===chromium){
            const cdp=await page.context().newCDPSession(page)
            const {nodes}=await cdp.send('Accessibility.getFullAXTree')
            const matches=nodes.filter(n=>n.role.value==='DisclosureTriangle' && n.name?.value===name)
            assert.equal(matches.length,1)
            assert.equal(matches[0].properties.find(p=>p.name==='expanded').value.value,expanded)
            await cdp.detach()
          }
          console.log(engine.name(),offline,width,lang,expanded,name)
          assert.equal(await page.locator('#groupOrder').isVisible(),expanded)
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
          const box=await heading.boundingBox(),row=await toggle.boundingBox()
          assert(box.y+box.height<=row.y+row.height+1)
          await page.locator('.mileage').screenshot({path:join(root,[engine.name(),offline?'file':'web',width,lang,expanded?'open':'closed'].join('-')+'.png')})
          await toggle.tap()
        }
      }
      if(offline) for(const url of [damaged,blocked]){
        await page.goto(url)
        await page.locator('#recoveryText').waitFor()
        assert.equal(await page.locator('#list button').count(),0)
        assert(!await page.locator('#groupTitle').isVisible())
      }
      await page.close()
    }
  } finally {await browser.close()}
}
