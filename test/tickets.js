// Exercise the real ticket renderer and number lifecycle using disposable fixtures only.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {openDemo,openOwner} from '../bin/numbers.js'
import {fixture,sandbox} from './synthetic.js'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME})
const cleanup=sandbox()
const long='Northern Pacific International Airways and Coastal Express'
let session
try {
  for(const owner of [false,true]) {
    if (owner) fixture(['Z0 0123A',''],{carrier:long,base:'/flights/'})
    session=owner?await openOwner([]):await openDemo()
    const p=await browser.newPage({hasTouch:true,viewport:{width:320,height:900}})
    const q=s=>p.locator(s)
    p.setDefaultTimeout(6000)
    await p.goto(session.url)
    await q('#year').waitFor()
    if (owner) {
      await q('#local input').fill(session.secret)
      await q('#local input').press('Enter')
    }
    const row=q('#list button').first(), badge=row.locator('.caption')
    const strip=row.locator('.carrierStrip'), pause=q('.ledger .pauseCarrier')
    const settle=()=>p.waitForTimeout(350)
    for (const width of [320,1440]) {
      await p.setViewportSize({width,height:900})
      for(const zh of [false,true]) {
        if ((await q('html').getAttribute('lang')==='zh-CN')!==zh) await q('#language').click()
        await row.scrollIntoViewIfNeeded()
        await badge.waitFor()
        await settle()
        const number=owner?'Z0 0123A':'NH 081A'
        const caption=(zh?'航班号 ':'Flight ')+number
        assert.equal(await badge.innerText(),number)
        const label=await row.getAttribute('aria-label')
        assert.equal(label.split(caption).length,2)
        assert((await row.ariaSnapshot()).includes(caption))
        assert.match(label,zh?/从 HND.*到 SIN.*航班号.*副本/:/From HND.*To SIN.*Flight .*Copy/)
        assert(!/From |To |从 |到 /.test(await row.innerText()))
        assert.equal(await row.locator('strong i').count(),2)
        const missing=q('#list button').nth(owner?1:3)
        assert.equal(await missing.locator('.caption').count(),0)
        assert.doesNotMatch(await missing.getAttribute('aria-label'),/航班号|Flight /)
        const over=await strip.evaluate(n=>n.firstChild.offsetWidth>n.clientWidth)
        if (owner) assert(over)
        if (!owner) assert.equal(await q('#list .carrierStrip').nth(4).evaluate(n=>n.getAnimations({subtree:true}).length),0)
        assert.equal(await strip.evaluate(n=>n.getAnimations({subtree:true}).length),Number(over))
        const before=await badge.boundingBox()
        const size=await row.boundingBox()
        assert(await row.evaluate(n=>{
          const box=n.lastChild.getBoundingClientRect()
          const badge=n.querySelector('.caption'), b=badge.getBoundingClientRect()
          const track=n.querySelector('.carrierStrip').getBoundingClientRect()
          return Math.abs(b.right-box.right)<1 && Math.abs(b.y-track.y)<1 &&
            b.left>track.right && badge.scrollWidth<=badge.clientWidth && n.scrollWidth<=n.clientWidth &&
            document.documentElement.scrollWidth<=innerWidth
        }))
        if (over) {
          await strip.evaluate(n=>{
            const a=n.getAnimations({subtree:true})[0]
            a.currentTime=a.effect.getTiming().duration
          })
          assert(await strip.evaluate(n=>Math.abs(n.firstChild.getBoundingClientRect().right-n.getBoundingClientRect().right)<1))
          assert.deepEqual(await badge.boundingBox(),before)
          assert.deepEqual(await row.boundingBox(),size)
          assert.equal(await row.getAttribute('aria-label'),label)
          await pause.press('Space')
          await settle()
          assert.equal(await strip.evaluate(n=>n.getAnimations({subtree:true})[0]?.playState),'paused')
          await pause.tap()
          await settle()
          assert.equal(await strip.evaluate(n=>n.getAnimations({subtree:true})[0]?.playState),'running')
        }
        await p.emulateMedia({reducedMotion:'reduce'})
        assert.equal(await strip.evaluate(n=>n.getAnimations({subtree:true}).length),0)
        if (zh) await row.tap()
        else await row.press('Enter')
        await q('#summary .caption').waitFor()
        assert.equal(await q('#summary .caption').innerText(),caption)
        assert((await q('#summary').innerText()).includes((owner?long:'All Nippon Airways')+' · '+(owner?2020:2022)))
        assert.equal(await row.getAttribute('aria-pressed'),'true')
        await q('#close').click()
        await p.emulateMedia({reducedMotion:'no-preference'})
        if (owner) {
          await q('#flat').click()
          const map=q('#map')
          const point=await map.evaluate(c=>{
            const w=c.clientWidth,h=c.clientHeight,small=w<550
            const k=Math.min((w-(small?28:48))/360,(h-(small?106:48))/180)
            return {x:w/2+103.99*k,y:h/2+(small?11:0)-1.36*k}
          })
          await map.tap({position:point})
          const choice=q('#picks button').first()
          await choice.locator('.caption').waitFor()
          assert.equal(await choice.locator('.caption').innerText(),caption)
          assert.equal(await choice.getAttribute('aria-label'),label)
          assert(await choice.evaluate(n=>n===document.activeElement))
          const toggle=q('#chooser .pauseCarrier')
          await toggle.tap()
          await settle()
          assert.equal(await choice.evaluate(n=>n.getAnimations({subtree:true})[0]?.playState),'paused')
          await toggle.press('Space')
          await choice.press('Enter')
          await q('#summary .caption').waitFor()
          assert.equal(await row.getAttribute('aria-pressed'),'true')
          await q('#close').tap()
        }
        console.log('PASS',owner?'long':'demo',width,zh?'zh':'en',over?'overflow':'fits')
      }
    }
    await p.close()
    session.revoke()
  }
} finally {session?.revoke();await browser.close();cleanup()}
