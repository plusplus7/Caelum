// Uses only self-created isolated authorities, never an existing preview.
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fixture,sandbox} from './synthetic.js'
import {openOwner,openDemo} from '../bin/numbers.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME})
const cleanup=sandbox()
const sessions=[],previews=[]
const rows=Array.from({length:36},(_,i)=>i===1?'':'NH'+(7000+i)+'Z')
const secretPattern=/NH7[0-9]{3}Z/
const safe=async page=>{
  assert(!(await page.content()).match(secretPattern),'stale number in DOM')
  assert(!(await page.locator('body').ariaSnapshot()).match(secretPattern),'stale accessible name')
  assert(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length))
}
try {
  for (const [base,lang,width] of [['/','',1360],['/flights/','#zh-CN',320]]) {
    const demo=await openDemo(base)
    sessions.push(demo)
    const page=await browser.newPage({viewport:{width,height:900},hasTouch:true})
    page.setDefaultTimeout(6000)
    const q=s=>page.locator(s)
    const badge=q('.ticket small strong').first()
    await page.goto(demo.url+lang)
    await badge.waitFor()
    assert.match(await q('#local').innerText(),lang?/模拟演示/:/Synthetic demo/)
    assert.equal(await q('.ticket small strong').count(),7)
    const first=q('.ticket').first()
    assert.match(await first.getAttribute('aria-label'),/HND.*SIN.*All Nippon Airways.*2022.*NH 081A.*(Copy|副本)/)
    await q('.ticket strong i').evaluateAll(nodes=>nodes.forEach(n=>n.hidden=true))
    assert.match(await first.innerText(),/HND.*SIN/s)
    assert.equal(await first.locator('span>strong').count(),2)
    await q('#width').press('End')
    await q('#flat').click()
    await q('#language').click()
    assert.equal(await q('#width').inputValue(),'4')
    assert.equal(await q('#width').getAttribute('aria-valuetext'),lang?'4 px':'4 像素')
    await q('#language').click()
    await q('#airline').selectOption('NZ')
    assert.equal(await q('.ticket small strong').count(),0)
    await q('#reset').click()
    await badge.waitFor()
    assert.equal(await q('#width').inputValue(),'4')
    assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))
    await q('.ticket').first().tap()
    await q('#summary').getByText(/NH 081A/).waitFor()
    assert.doesNotMatch(await q('#summary').innerText(),/km|公里/)
    await page.close()
    demo.revoke()
    for (const action of ['select','page','locale','chooser','idle','timeout','resume','delayed','expire']) {
      fixture(rows,{base,mapped:!!lang})
      const session=await openOwner([])
      sessions.push(session)
      const p=await browser.newPage({viewport:{width,height:900},hasTouch:true})
      p.setDefaultTimeout(5500)
      const get=s=>p.locator(s)
      let hang=false,release,held=false
      const gate=new Promise(resolve=>{release=resolve})
      await p.route('**/*',async route=>{
        assert.equal(new URL(route.request().url()).origin,new URL(session.url).origin)
        if (hang && route.request().url().endsWith('/view')) {
          const response=await route.fetch()
          held=true
          await gate
          await route.fulfill({response}).catch(()=>{})
        } else await route.continue()
      })
      const start=session.deadline-900000
      await p.clock.install({time:new Date(start+840000)})
      await p.goto(session.url+lang)
      await get('#year').waitFor()
      const signIn=async()=>{
        await get('#local input').fill(session.secret)
        await get('#local button').click()
        await get('#list button').first().scrollIntoViewIfNeeded()
        await get('#list .ticket small strong').first().waitFor()
      }
      await safe(p)
      await signIn()
      assert.match(await get('#local').innerText(),lang?/所有者/:/Owner/)
      assert.match(await get('#local').innerText(),/0:5\d|1:00/)
      const ticket=get('#list button').first()
      await ticket.press('Enter')
      await get('#summary').getByText(secretPattern).waitFor()
      if (action==='idle') {
        const child=spawn(process.execPath,['bin/cli.js','owner-preview','--generation',session.generation,'--port','0'])
        previews.push(child)
        let output=''
        for await (const part of child.stdout) {
          output+=part
          if (output.includes('http://')) break
        }
        const fallback=output.match(/http:\/\/\S+/)[0]
        await p.evaluate(()=>{
          window.mutations=0
          new MutationObserver(r=>window.mutations+=r.length).observe(document.querySelector('#list'),{subtree:true,attributes:true,childList:true})
        })
        await p.waitForTimeout(4300)
        assert.equal(await p.evaluate(()=>window.mutations),0)
        fs.unlinkSync('.private/numbers.json')
        await p.waitForTimeout(5100)
        await safe(p)
        for(const f of ['','routes.json','atlas.js','atlas.css','locale.js','notices.txt']) {
          const response=await fetch(fallback+f)
          assert(response.ok)
          assert.doesNotMatch(await response.text(),secretPattern)
        }
        assert.equal((await fetch(fallback+'view')).status,404)
        const ordinary=await browser.newPage()
        await ordinary.goto(fallback+lang)
        await ordinary.locator('.ticket').first().waitFor()
        await safe(ordinary)
        await ordinary.close()
        child.kill()
      } else if(action==='timeout'||action==='delayed') {
        hang=true
        await get('#language').click()
        await p.waitForTimeout(180)
        assert(held)
        if(action==='delayed') fs.unlinkSync('.private/numbers.json')
        else await p.clock.runFor(5100)
        hang=false
        release()
        await p.waitForTimeout(300)
        await safe(p)
        if(action==='timeout') await signIn()
      } else if(action==='expire') {
        await p.clock.fastForward(120000)
        await safe(p)
        assert.match(await get('#local').innerText(),/new reviewed|重新审核/)
      } else {
        if(action==='resume') {
          await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
          await safe(p)
          await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
          await get('#summary strong').first().waitFor()
          await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
        }
        if(action==='chooser') {
          await get('#flat').click()
          await get('#summary strong').first().waitFor()
        }
        fs.unlinkSync('.private/numbers.json')
        if(action==='select') await get('#list button').nth(3).press('Enter')
        if(action==='page') await get('#flightPages button').last().press('Enter')
        if(action==='locale') await get('#language').click()
        if(action==='resume') await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
        if(action==='chooser') {
          const pos=await get('#map').evaluate(c=>{
            const w=c.clientWidth,h=c.clientHeight,n=w<550
            const scale=Math.min((w-(n?28:48))/360,(h-(n?106:48))/180)
            return {x:w/2+103.99*scale,y:h/2+(n?11:0)-1.36*scale}
          })
          await get('#map').tap({position:pos})
          await get('#chooser').waitFor()
        }
        await p.waitForTimeout(200)
        await safe(p)
      }
      await p.close()
      session.revoke()
      assert.equal(await fetch(session.url).then(r=>r.ok,()=>false),false)
      console.log(base,action,'pass')
    }
  }
} finally {
  for(const session of sessions) session.revoke()
  for(const child of previews) if(!child.killed) child.kill()
  await browser.close()
  cleanup()
}
