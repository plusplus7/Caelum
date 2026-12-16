// Run against a loopback preview of examples/demo.csv only.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { aggregate } from '../bin/import.js'
import { render } from '../bin/release.js'
const {chromium} = createRequire(import.meta.url)('playwright')
const url=new URL(process.env.ATLAS_URL || 'http://127.0.0.1:4173/')
assert.equal(url.hostname,'127.0.0.1')
const demo=aggregate(readFileSync('examples/demo.csv'))
const pair=(year,airline,count,km,estimated=false)=>({year,airline,count,km:km.toFixed(2),anyEstimated:estimated,from:'HND',to:'SIN'})
const fixture={version:2,
  groups:[pair(2022,'NH',2,200,true),{...pair(2022,'NH',1,300),from:'SIN',to:'SYD'},
    pair(2022,'SQ',1,110),pair(2023,'NH',1,100)],
  airports:Object.fromEntries(['HND','SIN','SYD'].map(k=>[k,demo.airports[k]])),
  carriers:{NH:demo.carriers.NH,SQ:demo.carriers.SQ}
}
const browser=await chromium.launch({executablePath:process.env.CHROME})
const errors=[]
try {
  assert((await (await fetch(new URL('routes.json',url))).text())===JSON.stringify(demo),'synthetic demo required')
  const page=await browser.newPage({viewport:{width:1360,height:900},hasTouch:true})
  page.setDefaultTimeout(4500)
  const get=id=>page.locator('#'+id)
  const text=id=>get(id).innerText()
  const row=get('list').getByRole('button',{name:/HND.*SIN/}).first()
  const active=()=>page.evaluate(()=>document.activeElement.id)
  async function spokenUpdate(pattern) {
    await get('announce').filter({hasText:pattern}).waitFor({state:'attached'})
    assert.match(await text('announce'),pattern)
  }
  page.on('pageerror',()=>errors.push('page error'))
  let mode='real', routeRequests=0
  await page.route('**/*',route=>{
    const u=new URL(route.request().url())
    if(u.origin!==url.origin) { errors.push('external request'); return route.abort() }
    if(u.pathname.endsWith('routes.json')) routeRequests++
    if(!u.pathname.endsWith('routes.json') || mode==='real') return route.continue()
    if(mode==='offline') return route.abort()
    const json=mode==='bad'?{private:'do-not-show'}:mode==='empty'?{version:2,groups:[],airports:{},carriers:{}}:fixture
    return route.fulfill({json})
  })
  async function visit(next) {
    mode=next
    await page.goto(url.href)
    await get(['bad','offline'].includes(next)?'problem':'app').waitFor({state:'visible'})
  }
  async function stats(expected) {
    const values=await page.locator('#totals dd').allInnerTexts()
    assert.deepEqual(values,expected.map(String))
  }
  const full=[5,'710.00 km\nIncluding estimates',2,3,3,2]
  await visit('real')
  assert.equal(await page.locator('#list li').count(),13)
  await get('flat').click()
  await get('airline').selectOption('NZ')
  // AKL–SFO crosses the seam. No gold stroke may run through the middle.
  const bands=(selected=false)=>get('map').evaluate((c,selected)=>{
    const {width:w,height:h}=c
    const pixels=c.getContext('2d').getImageData(0,0,w,h).data
    const totals=[0,0,0]
    for(let i=0;i<pixels.length;i+=4) {
      if(selected ? pixels[i]===255 && pixels[i+1]===253 && pixels[i+2]===240 :
        pixels[i]>225 && pixels[i+1]>165 && pixels[i+1]<215 && pixels[i+2]<135) {
        totals[Math.floor(3*((i/4)%w)/w)]++
      }
    }
    return totals
  },selected)
  const seam=await bands()
  assert(seam[0] && !seam[1] && seam[2])
  const canvas=get('map')
  const session=await page.context().newCDPSession(page)
  async function drag(dx,touch) {
    const box=await canvas.boundingBox()
    const x=Math.round(box.x+(box.width-dx)/2), y=Math.round(box.y+box.height/2)
    if (touch) {
      const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      await send('touchStart',[{x,y}])
      await send('touchMove',[{x:x+dx/2,y}])
      await send('touchMove',[{x:x+dx,y}])
      await send('touchEnd',[])
    } else {
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+dx,y,{steps:3})
      await page.mouse.up()
    }
  }
  // In this desktop viewport the fitted world spans the canvas minus two 24px pads.
  const world=await canvas.evaluate(c=>c.width-48)
  for (const touch of [false,true]) for (const zoom of [1,1.3]) for (const sign of [1,-1]) {
    await get('home').click()
    if (zoom>1) await get('plus').click()
    for (let step=1;step<=6;step++) {
      await drag(sign*Math.round(world*zoom/4),touch)
      const covered=await canvas.evaluate(c=>{
        const row=c.getContext('2d').getImageData(26,Math.floor(c.height/2),c.width-52,1).data
        return row.every((v,i)=>i%4!==3 || v===255)
      })
      assert(covered,`blank strip after quarter turn ${step}, touch=${touch}, zoom=${zoom}, sign=${sign}`)
      assert(await get('detail').isHidden())
      const [left,middle,right]=await bands()
      if (step===1 || step===5) assert(sign>0 ? left && !right : right && !left)
      if (step===2 || step===6) assert(middle && !left)
      if (step===4 && zoom===1) assert(left && !middle && right)
    }
  }
  await get('home').click()
  assert.deepEqual((await bands()).map(Boolean),[true,false,true])
  // Move the cut through AKL–SFO and release a 5px drag directly on the shifted stroke.
  await drag(-48,false)
  const fragments=()=>canvas.evaluate(c=>{
    const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    const sides=[[],[]]
    for (let i=0;i<p.length;i+=4) {
      const x=i/4%c.width
      if (p[i]>225 && p[i+1]>165 && p[i+1]<215 && p[i+2]<135)
        sides[Number(x>c.width/2)].push({x,y:Math.floor(i/4/c.width)})
    }
    return sides.map(side=>side[Math.floor(side.length/2)])
  })
  const [,start]=await fragments()
  const box=await canvas.boundingBox()
  await page.mouse.move(box.x+start.x,box.y+start.y)
  await page.mouse.down()
  await page.mouse.move(box.x+start.x-5,box.y+start.y)
  await page.mouse.up()
  assert(await get('detail').isHidden())
  const seamPoints=await fragments()
  const weight=get('width')
  for (const [key,label] of [['Home','1 px'],['End','4 px'],['ArrowLeft','3.75 px']]) {
    await weight.press(key)
    assert.equal(await weight.getAttribute('aria-valuetext'),label)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    assert.equal(await active(),'width')
    for (const position of seamPoints) {
      assert(position)
      await canvas.click({position})
      assert.match(await text('summary'),/AKL.*SFO/s)
      assert.deepEqual((await bands(true)).map(Boolean),[true,false,true])
      await get('close').click()
    }
  }
  await weight.tap({position:{x:6,y:21}})
  assert.equal(await weight.inputValue(),'1')
  await get('normal').tap()
  assert.equal(await weight.inputValue(),'1.5')
  await get('list').getByRole('button',{name:/AKL.*SFO/}).click()
  await drag(Math.round(world/2),true)
  assert((await bands(true))[1])
  await get('plus').click()
  await get('home').click()
  assert.deepEqual((await bands(true)).map(Boolean),[true,false,true])
  assert.equal(await get('airline').inputValue(),'NZ')
  await get('close').click()
  await get('home').click()
  await canvas.hover()
  await page.evaluate(()=>scrollTo(0,0))
  await page.mouse.wheel(0,100)
  await page.waitForFunction(()=>scrollY>0)
  assert.deepEqual((await bands()).map(Boolean),[true,false,true])
  await get('globe').click()
  const globe=await canvas.evaluate(c=>c.toDataURL())
  await drag(110,false)
  assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),globe)
  await get('home').click()
  assert(await canvas.evaluate(c=>c.toDataURL())===globe)
  await get('airline').selectOption('BA')
  await get('year').selectOption('2024')
  await get('airport').selectOption('JFK')
  // Both JFK and LHR lie on the far side of this Pacific-centered globe.
  assert.deepEqual(await bands(),[0,0,0])
  assert.equal(await canvas.evaluate(c=>{
    const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    for(let i=0;i<a.length;i+=4) if(a[i]===201 && a[i+1]===180 && a[i+2]===255) return true
    return false
  }),false)
  await get('reset').click()
  await get('flat').click()
  await get('plus').click()
  await get('home').click()
  await get('globe').click()
  await visit('fixture')
  await stats(full)
  await row.focus()
  await page.keyboard.press('Enter')
  assert.match(await text('summary'),/From HND.*To SIN/s)
  assert.equal(await row.getAttribute('aria-pressed'),'true')
  await stats(full)
  await get('close').click()
  assert(await row.evaluate(n=>document.activeElement===n))
  for(const projection of ['globe','flat']) {
    await get(projection).click()
    await page.waitForTimeout(100)
    // Pick an actual rendered stroke, using the northern route in this fixture.
    const hit=await get('map').evaluate(c=>{
      const {width:w,height:h}=c
      const pixels=c.getContext('2d').getImageData(0,0,w,h).data
      const hits=[]
      for(let i=0;i<pixels.length;i+=4) {
        if((pixels[i]===118 && pixels[i+1]===203 && pixels[i+2]===255) ||
          (pixels[i]===255 && pixels[i+1]===157 && pixels[i+2]===134)) {
          hits.push({x:(i/4)%w,y:Math.floor(i/4/w)})
        }
      }
      return hits[Math.floor(hits.length*.21)]
    })
    assert(hit)
    await get('map').click({position:hit})
    if(await get('chooser').isVisible()) await get('picks').locator('button').first().click()
    assert.equal(await page.locator('#list [aria-pressed=true]').count(),1)
    await stats(full)
    await get(projection==='flat'?'globe':'flat').click()
    assert.equal(await page.locator('#list [aria-pressed=true]').count(),1)
    await get('close').click()
  }
  await page.setViewportSize({width:375,height:812})
  await row.focus()
  await page.keyboard.press('Space')
  assert.equal(await active(),'close')
  await page.keyboard.press('Enter')
  assert(await row.evaluate(n=>n===document.activeElement))
  await page.keyboard.press('Enter')
  await get('flat').focus()
  await page.keyboard.press('Enter')
  assert.equal(await active(),'flat')
  assert.doesNotMatch(await page.locator('body').ariaSnapshot(),/200.00 km/)
  await get('groups').locator('summary').click()
  const tree=await page.locator('body').ariaSnapshot()
  assert.match(tree,/HND.*SIN.*pressed/)
  assert.match(tree,/200.00 km/)
  assert.match(tree,/710.00 km/)
  const select=async(id,value)=>{
    await get(id).focus()
    await get(id).selectOption(value)
    assert.equal(await active(),id)
  }
  await select('year','2022')
  await stats([4,'610.00 km\nIncluding estimates',2,3,3,2])
  assert.match(await text('summary'),/From HND.*To SIN/s)
  await select('airline','NH')
  await select('airport','SIN')
  await stats([3,'500.00 km\nIncluding estimates',2,3,3,2])
  await spokenUpdate(/Flights 3.*500.00 km/)
  await select('airport','HND')
  await stats([2,'200.00 km\nIncluding estimates',1,2,2,1])
  await select('airport','SYD')
  await stats([1,'300.00 km',1,2,2,2])
  assert(await get('detail').isHidden())
  await spokenUpdate(/Selection removed/)
  await select('year','2023')
  await spokenUpdate(/No matching flights/)
  await get('reset').click()
  await stats(full)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await visit('empty')
  assert.equal(await text('empty'),'No published flights.')
  await stats([0,'0.00 km',0,0,0,0])
  for(const failure of ['bad','offline']) {
    await visit(failure)
    assert.equal(await active(),'retry')
    assert.match(await get('retry').ariaSnapshot(),/Try again Atlas unavailable Check your connection or verify the v2 build/)
    assert(!/do-not-show|0 km|routes.json/.test(await page.locator('body').innerText()))
    mode='fixture'
    await page.keyboard.press('Enter')
    await get('app').waitFor({state:'visible'})
    assert.equal(await active(),'year')
    await stats(full)
  }
  // The real demo exercises the keyboard reset across multiple airline buckets.
  await visit('real')
  await get('year').focus()
  await page.keyboard.type('2022')
  assert.equal(await get('year').inputValue(),'2022')
  await row.press('Enter')
  assert.match(await text('summary'),/From HND.*To SIN/s)
  await get('reset').press('Enter')
  assert.equal(await active(),'reset')
  for (const control of ['year','airline','airport']) assert.equal(await get(control).inputValue(),'')
  await stats([13,'76,890.10 km\nIncluding estimates',11,8,7,4])
  assert.equal(await row.getAttribute('aria-pressed'),'true')
  assert.match(await text('summary'),/From HND.*To SIN/s)
  await spokenUpdate(/Flights 13\. Distance 76,890\.10 km Including estimates/)
  await select('year','2022')
  await row.press('Enter')
  assert.equal(await active(),'close')
  assert.match(await get('close').ariaSnapshot(),/Selected From HND.*To SIN.*2022/)
  await select('airport','SYD')
  await spokenUpdate(/Selection removed.*Flights 1.*Distance 6,300.00 km.*Airports 2.*Countries \/ regions 2.*Continents 2/)
  assert.equal(await active(),'airport')
  await select('airline','UA')
  await spokenUpdate(/No matching flights. Reset filters to see all flights/)
  assert(await get('mapKey').isHidden())
  assert.equal(await active(),'airline')
  await get('reset').press('Enter')
  await row.press('Enter')
  const highlight=()=>get('map').evaluate(canvas=>{
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    let count=0
    for(let i=0;i<pixels.length;i+=4) {
      if(pixels[i]===255 && pixels[i+1]===253 && pixels[i+2]===240) count++
    }
    return count
  })
  assert(await highlight()>10)
  await get('close').press('Enter')
  assert.equal(await highlight(),0)
  assert(await row.evaluate(n=>n===document.activeElement))

  // A second committed filter must preserve the pending loss, not stale totals.
  for (const [port,airline,km] of [['JFK','BA','5,550'],['SYD','NH','6,300']]) {
    await get('reset').press('Enter')
    await row.press('Enter')
    await get('airport').focus()
    await page.evaluate(()=>{
      const region=document.getElementById('announce')
      window.updates=[]
      window.commits=[]
      new MutationObserver(()=>{
        if (region.textContent) window.updates.push(region.textContent)
      }).observe(region,{childList:true,subtree:true,characterData:true})
      document.addEventListener('change',event=>{
        window.commits.push([event.target.id,performance.now()])
      })
    })
    await get('airport').selectOption(port)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await active(),'airline')
    await get('airline').selectOption(airline)
    await page.waitForTimeout(750)
    const {updates,commits}=await page.evaluate(()=>({updates:window.updates,commits:window.commits}))
    assert.deepEqual(commits.map(([id])=>id),['airport','airline'])
    const gap=commits[1][1]-commits[0][1]
    assert(gap<350)
    assert.deepEqual(updates,[
      'Selection removed. Flights 1. Distance '+km+'.00 km. Directed routes 1. Airports 2. Countries / regions 2. Continents 2'
    ])
    assert.equal(await active(),'airline')
    console.log('Rapid filters',port,airline,gap.toFixed(1)+'ms',updates[0])
    await get('airline').selectOption('')
    await spokenUpdate(/Flights/)
    assert.doesNotMatch(await text('announce'),/Selection removed/)
    await visit('real')
  }

  // A percent-encoded fragment may match CSS :target but is not a locale.
  for (const [hash,lang] of [['#%7Ah-CN','en'],['#zh-CN','zh-CN'],['','en'],['#other','en']]) {
    await page.goto('about:blank')
    let resume
    const gate=new Promise(resolve=>{resume=resolve})
    const delay=async route=>{await gate; await route.continue()}
    await page.route('**/atlas.js',delay)
    try {
      await page.goto(url.href+hash,{waitUntil:'domcontentloaded'})
      const status=get('loading').getByRole('status')
      await status.filter({hasText:lang==='zh-CN'?'正在加载飞行地图…':'Loading atlas…'}).waitFor()
      assert.equal(await status.count(),1)
      assert.equal(await status.getAttribute('lang'),lang)
      assert.equal(await page.locator('html').getAttribute('lang'),lang)
      assert(await get('app').isHidden())
    } finally {
      resume()
      await page.unroute('**/atlas.js',delay)
    }
    await get('app').waitFor({state:'visible'})
    assert.equal(await page.locator('html').getAttribute('lang'),lang)
    assert.equal(await page.title(),lang==='zh-CN'?'Caelum · 飞行地图':'Caelum · Flight atlas')
  }

  // The same canvas and camera must survive translation, including a wrapped seam.
  for (const width of [1360,375]) {
    await page.setViewportSize({width,height:850})
    await visit('real')
    await get('flat').click()
    await get('airline').selectOption('NZ')
    await get('list').getByRole('button').first().click()
    await get('plus').click()
    await canvas.scrollIntoViewIfNeeded()
    for(let n=0;n<5;n++) await drag(Math.round((await canvas.boundingBox()).width*.55),width<900)
    const pixels=()=>canvas.evaluate(c=>c.toDataURL())
    const before=await pixels()
    for (const lang of ['zh-CN','en']) {
      await get('language').press('Enter')
      assert.equal(await active(),'language')
      assert.equal(await page.locator('html').getAttribute('lang'),lang)
      assert.equal(await get('airline').inputValue(),'NZ')
      assert.equal(await get('flat').getAttribute('aria-pressed'),'true')
      assert((await get('summary').locator('strong').innerText()).includes('AKL'))
      assert(await get('detail').evaluate(n=>n.scrollHeight<=n.clientHeight))
      assert.equal(await pixels()===before,true)
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await spokenUpdate(lang==='zh-CN'?/航班数.*公里/:/Flights.*km/)
    }
    const initialRequests=routeRequests
    async function checkLanguage(lang) {
      await page.locator('html[lang="'+lang+'"]').waitFor()
      const zh=lang==='zh-CN'
      assert.equal(await page.title(),zh?'Caelum · 飞行地图':'Caelum · Flight atlas')
      assert.equal(await text('reset'),zh?'重置筛选':'Reset filters')
      assert.equal(await get('airline').inputValue(),'NZ')
      assert.equal(await get('flat').getAttribute('aria-pressed'),'true')
      assert((await get('summary').locator('strong').innerText()).includes('AKL'))
      assert.match(await text('summary'),zh?/从 AKL.*到 SFO/s:/From AKL.*To SFO/s)
      assert.equal(await pixels()===before,true)
      assert.equal(routeRequests,initialRequests)
    }
    await page.goto(url.href+'#zh-CN')
    await checkLanguage('zh-CN')
    await page.goto(url.href+'#%7Ah-CN')
    await checkLanguage('en')
    const focused=get('list').locator('button[aria-pressed="true"]')
    await focused.focus()
    await focused.scrollIntoViewIfNeeded()
    for (const lang of ['zh-CN','en']) {
      if (lang==='zh-CN') await page.goBack()
      else await page.goForward()
      await checkLanguage(lang)
      await page.evaluate(()=>new Promise(requestAnimationFrame))
      assert(await focused.evaluate(n=>{
        const r=n.getBoundingClientRect()
        return document.activeElement===n && r.top>=0 && r.bottom<=innerHeight
      }))
      const names=lang==='zh-CN'?'奥克兰':'Auckland'
      assert((await focused.innerText()).includes(names))
      assert((await text('summary')).includes(names))
      assert((await get('close').ariaSnapshot()).includes(names))
    }
    const link=page.locator('footer a')
    await link.focus()
    await page.goto(url.href+'#zh-CN')
    await checkLanguage('zh-CN')
    assert(await link.evaluate(n=>document.activeElement===n))
    await page.goto(url.href+'#other')
    await checkLanguage('en')
    mode='fixture'
    await page.goto('about:blank')
    await page.goto(url.href+'#zh-CN')
    await get('app').waitFor({state:'visible'})
    assert.equal(await page.title(),'Caelum · 飞行地图')
    assert.match(await page.locator('footer').innerText(),/版本对比可能暴露近期行程/)
    await stats([5,'710.00 公里\n含估算值',2,3,3,2])
    await row.press('Enter')
    assert.match(await row.ariaSnapshot(),/从 HND.*东京.*到 SIN.*新加坡/)
    assert.match(await text('summary'),/东京.*新加坡/s)
    assert.match(await get('close').ariaSnapshot(),/关闭航班详情.*东京.*新加坡.*副本/)
    await get('flat').click()
    await spokenUpdate(/2D 地图.*含估算值/)
    await get('airport').selectOption('SYD')
    await spokenUpdate(/已取消航班选择.*航班数 1/)
    await get('year').selectOption('2023')
    await spokenUpdate(/没有符合条件的航班.*重置筛选/)
    await get('reset').click()
    await stats([5,'710.00 公里\n含估算值',2,3,3,2])
    mode='bad'
    await page.reload()
    await get('retry').waitFor({state:'visible'})
    assert.match(await get('retry').ariaSnapshot(),/重试.*暂时无法加载/)
    mode='empty'
    await get('retry').click()
    await get('empty').waitFor({state:'visible'})
    assert.equal(await text('empty'),'暂无已发布的航班。')
    await get('language').click()
    await visit('real')
  }

  await session.detach()
  // Simulate both initialization failures and an already visible map failing later.
  await page.addInitScript(()=>{
    const canvas=HTMLCanvasElement.prototype
    if (sessionStorage.failure==='missing') delete canvas.getContext
    if (sessionStorage.failure==='null') canvas.getContext=()=>null
    if (sessionStorage.failure==='draw') {
      CanvasRenderingContext2D.prototype.stroke=()=>{throw Error('drawing failed')}
    }
  })
  for (const failure of ['missing','null','draw','late']) {
    await page.evaluate(f=>{sessionStorage.failure=f},failure)
    await visit('fixture')
    if (failure==='late') {
      await page.evaluate(()=>{
        CanvasRenderingContext2D.prototype.stroke=()=>{throw Error('drawing failed')}
      })
      await page.setViewportSize({width:376,height:812})
    }
    await get('mapNotice').waitFor({state:'visible'})
    assert(await get('chart').isHidden())
    assert(await get('mapKey').isHidden())
    await get('language').click()
    assert.match(await text('mapNotice'),/地图暂不可用/)
    await get('language').click()
    assert(await get('problem').isHidden())
    await stats(full)
    await get('year').pressSequentially('2022')
    await get('airline').pressSequentially('All Nippon')
    await get('airport').press('h')
    await stats([2,'200.00 km\nIncluding estimates',1,2,2,1])
    await spokenUpdate(/Flights 2/)
    await row.press('Enter')
    assert.equal(await page.locator('#list [aria-pressed=true]').count(),1)
    assert.match(await text('summary'),/From HND.*To SIN/s)
    assert.match(await get('close').ariaSnapshot(),/Selected From HND.*SIN.*Copy 1/)
    await get('close').press('Enter')
    assert(await row.evaluate(n=>n===document.activeElement))
    assert(await get('detail').isHidden())
    await visit('bad')
    assert(await get('app').isHidden())
    assert.equal(await active(),'retry')
    assert.match(await get('retry').ariaSnapshot(),/Try again Atlas unavailable Check your connection or verify the v2 build/)
  }
  // Independent synthetic-only build for shared cities, long names and region fallback.
  const sample=aggregate(Buffer.from([
    'departure_date,departure_airport,arrival_airport,status',
    ...['LGW,LHR','LHR,LGW','PDX,PWM','PWM,PDX','MLA,GUM','GUM,MLA'].map(pair=>'2021-02-01,'+pair+',flown'),'2021-02-02,RNS,ZKG,flown','2021-02-03,AMY,LHR,flown'
  ].join('\n')))
  const assets=await render(sample,url.pathname)
  const narrow=await browser.newPage({viewport:{width:320,height:720}})
  await narrow.route('**/*',route=>{
    const u=new URL(route.request().url())
    if(u.origin!==url.origin) { errors.push('external request'); return route.abort() }
    const file=u.pathname.split('/').pop()
    if(file==='atlas.js'||file==='routes.json') return route.fulfill({
      body:assets[file],contentType:file==='atlas.js'?'text/javascript':'application/json'
    })
    return route.continue()
  })
  await narrow.goto(url.href)
  for(const zh of [false,true]) {
    if (zh) await narrow.locator('#language').click()
    for(const [a,b] of [['LGW','LHR'],['PDX','PWM'],['MLA','GUM']]) for(const [from,to] of [[a,b],[b,a]]) {
      const places={MLA:'Valletta',GUM:'Hagåtña',PDX:zh?'波特兰':'Portland',PWM:'Portland',
        LGW:zh?'伦敦':'London',LHR:zh?'伦敦':'London'}
      const label=k=>places[k]
      const pattern=new RegExp((zh?'从 ':'From ')+from+' · '+label(from)+'.*'+(zh?'到 ':'To ')+to+' · '+label(to),'s')
      const button=narrow.locator('#list').getByRole('button',{name:pattern})
      await button.click()
      assert.deepEqual(await button.locator(':scope > span').evaluateAll(nodes=>nodes.map(n=>[n.firstChild.textContent,n.querySelector('strong').firstChild.textContent,n.lastChild.textContent])),[[zh?'从':'From',from,label(from)],[zh?'到':'To',to,label(to)]])
      for(const value of [await button.ariaSnapshot(),await narrow.locator('#summary').innerText(),await narrow.locator('#close').ariaSnapshot()]) assert.match(value,pattern)
    }
  }
  assert.match(await narrow.locator('#list').innerText(),/马达加斯加.*伦敦/s)
  await narrow.locator('#list').getByRole('button',{name:/RNS.*ZKG/}).click()
  for(const selector of ['#list button[aria-pressed=true]','#summary']){
    const item=narrow.locator(selector)
    assert.match(await item.innerText(),/Saint-Jacques-de-la-Lande.*Côte-Nord-du-Golfe-du-Saint-Laurent/s)
    assert(await item.evaluate(n=>n.scrollWidth<=n.clientWidth))
  }
  assert(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await narrow.close()
  await lateMapFocus(browser,url)
  await colorKey(browser,url)
  await boundaries(browser,url)
  assert.deepEqual(errors,[])
  console.log('PASS English and Simplified Chinese, desktop and mobile, mouse and touch wrap, seam picks, scrolling, 3D/2D picks, filters, keyboard, accessibility tree, failures and retry, no external requests')
} finally { await browser.close() }

// Only public-shaped fixtures enter these checks. Instrument the canvas in the
// test realm so the production viewer needs no debugging API or slot attributes.
async function boundaries(browser,url) {
  const page=await browser.newPage({viewport:{width:320,height:780},hasTouch:true,deviceScaleFactor:2})
  page.setDefaultTimeout(7000)
  const cdp=await page.context().newCDPSession(page)
  const q=s=>page.locator(s)
  const row=q('#list button'), first=row.first()
  let payload
  await page.route('**/*',route=>{
    const u=new URL(route.request().url())
    assert.equal(u.origin,url.origin)
    return u.pathname.endsWith('routes.json')?route.fulfill({json:payload}):route.continue()
  })
  await page.addInitScript(()=>{
    window.instrument={paths:0,marks:[],peak:0}
    // Record only painted selected fragments in CSS coordinates.
    const traces=new WeakMap()
    for(const op of ['moveTo','lineTo']) {
      const original=Path2D.prototype[op]
      Path2D.prototype[op]=function(x,y) {
        if (!traces.has(this)) traces.set(this,[])
        const trace=traces.get(this)
        if(op==='moveTo') trace.push([])
        trace.at(-1)?.push({x,y})
        return original.call(this,x,y)
      }
    }
    const p=CanvasRenderingContext2D.prototype
    for(const name of ['stroke','arc','setTransform','fill']) {
      const original=p[name]
      p[name]=function(...args) {
        const stats=window.instrument
        if(name==='setTransform' && args[0]===2) {stats.paths=0;stats.marks=[];stats.selection=[];stats.arrow=false}
        if(name==='stroke' && args[0] instanceof Path2D) {
          // Count each occurrence's core once. Any paint still fails a refusal test.
          if(traces.has(args[0]) && [1.5,2.5].includes(this.lineWidth)) stats.paths++
          stats.peak=Math.max(stats.peak,stats.paths,1)
        }
        if(name==='stroke' && this.strokeStyle==='#fffdf0' && traces.has(args[0])) stats.selection=traces.get(args[0])
        if(name==='stroke' && this.strokeStyle==='#fffdf0' && args[0] && !traces.has(args[0])) stats.arrow=true
        if(name==='arc' && args[2]===4) stats.marks.push({x:args[0],y:args[1]})
        return original.apply(this,args)
      }
    }
    if(sessionStorage.fallback) HTMLCanvasElement.prototype.getContext=()=>null
  })
  function data(groups) {
    return {version:2,groups,
      airports:Object.fromEntries([...new Set(groups.flatMap(g=>[g.from,g.to]))].sort().map(k=>[k,demo.airports[k]])),
      carriers:Object.fromEntries([...new Set(groups.map(g=>g.airline))].sort().map(k=>[k,demo.carriers[k]]))}
  }
  const visit=async(groups,bad=false)=>{
    payload=data(groups)
    await page.goto('about:blank')
    await page.goto(url.href+hash)
    await q(bad?'#retry':'#list button:first-child').first().waitFor()
  }
  const tapMarker=async()=>{
    const pos=await page.evaluate(()=>window.instrument.marks.at(-1))
    assert(pos)
    await q('#map').tap({position:pos})
    await q('#chooser').waitFor()
    assert(await q('#picks button').first().evaluate(n=>n===document.activeElement))
  }
  const walk=async(id,nav,expected)=>{
    if(id==='sums') await q('#groups summary').click()
    const result=await page.evaluate(({id,nav})=>{
      const sizeLimit=id==='sums'?8:32
      const list=document.getElementById(id)
      const buttons=document.getElementById(nav).querySelectorAll('button')
      const labels=new Set()
      buttons[0].click()
      let pages=0
      do {
        if (++pages>4096/sizeLimit || list.children.length>sizeLimit) throw Error('page budget')
        for(const li of list.children) {
          const item=li.querySelector('button')
          const label=item?item.getAttribute('aria-label'):li.textContent
          if(!label || item && /km|estimate|公里|估算/i.test(label)) throw Error('unsafe slot')
          labels.add(label)
        }
        if(buttons[2].disabled) break
        buttons[2].click()
        if(!list.contains(document.activeElement)) throw Error('missing focus')
        const start=pages*sizeLimit+1, end=start+list.children.length-1
        const size=Number(document.getElementById(nav).querySelector('span').textContent.split('/').at(-1))
        const range=document.documentElement.lang==='zh-CN'?
          '第 '+start+' 至 '+end+' 项，共 '+size+' 项。':start+' to '+end+' of '+size+'. '
        const name=document.activeElement.getAttribute('aria-label')
        if (name.split(range).length!==2) throw Error('range missing or repeated')
      } while(true)
      return labels.size
    },{id,nav})
    assert.equal(result,expected)
  }
  const five=[{...pair(2022,'NZ',3,31500),from:'AKL',to:'SFO'},
    {...pair(2022,'NZ',2,21020),from:'SFO',to:'AKL'}]
  const dense=n=>Array.from({length:Math.ceil(n/512)},(_,i)=>pair(2000+i,'NH',Math.min(n-512*i,512),1))
  const many=Array.from({length:4096},(_,i)=>pair(1000+i,'NH',1,1))
  const big={...pair(2022,'NH',2,1),km:'90071992547409.90'}
  const extra=pair(2023,'NH',1,.01,true)
  let hash=''
  for(hash of ['','#zh-CN']) {
    await visit(many.slice(0,99))
    await q('#flat').click()
    await first.press('Enter')
    const state=()=>q('#summary, #totals').allTextContents()
    const before=await state()
    for(const [nav,id] of [['flightPages','list'],['groupPages','sums'],['pickPages','picks']]) {
      if(id==='picks') await tapMarker()
      const entry=q('#'+id+' button, #'+id+' li[tabindex]').first()
      const visibleFocus=()=>entry.evaluate(n=>{
        const box=n.getBoundingClientRect()
        return n===document.activeElement && box.top>=0 && box.bottom<=innerHeight
      })
      if(id==='sums') await q('#groups summary').click()
      for(const start of id==='sums'?[9,17,25]:[33,65,97]) {
        await q('#'+nav+' button').nth(2).press('Enter')
        const end=Math.min(99,start+(id==='sums'?7:31))
        const prefix=hash?'第 '+start+' 至 '+end+' 项，共 99 项。':start+' to '+end+' of 99. '
        const parts=(await entry.getAttribute('aria-label')).split(prefix)
        assert.equal(parts.length,2)
        assert(parts[1].includes(String(id==='sums'?1099-start:999+start)))
        assert(await visibleFocus(),id+' landing')
        await page.keyboard.press('Tab')
        assert(!await entry.evaluate(n=>n===document.activeElement))
        await page.keyboard.press('Shift+Tab')
        assert(await visibleFocus(),id+' return')
        assert.equal(await entry.getAttribute('aria-label'),parts[1])
        assert.equal(await q('#'+nav+' span').innerText(),start+'–'+end+' / 99')
        assert.deepEqual(await state(),before)
      }
    }
    await page.keyboard.press('Escape')
    await visit(five)
    await q('#flat').click()
    const stats=q('#totals dd')
    assert.deepEqual((await stats.allTextContents()).map(s=>s.split(' ')[0]),['5','52,520.00','2','2','2','2'])
    for(let i=0;i<5;i++) {
      await row.nth(i).press('Enter')
      assert.equal(await q('#list [aria-pressed=true]').count(),1)
      assert.doesNotMatch(await q('#close').ariaSnapshot(),/km|estimate|公里|估算/i)
      assert.equal(await q('#sums li').count(),2)
      const fragments=await page.evaluate(()=>window.instrument.selection)
      assert.equal(fragments.length,2)
      for (const run of fragments) {
        const position=run[Math.floor(run.length/2)]
        await q('#map').tap({position})
        if(await q('#chooser').isVisible()) {
          const name=await row.nth(i).getAttribute('aria-label')
          await q('#picks').getByRole('button',{name,exact:true}).tap()
        }
        assert.equal(await row.nth(i).getAttribute('aria-pressed'),'true')
      }
    }
    // Move both endpoints away from the seam and test a focused copy through history.
    const rect=await q('#map').boundingBox()
    await page.mouse.move(rect.x+225,rect.y+184)
    await page.mouse.down()
    await page.mouse.move(rect.x+90,rect.y+184,{steps:4})
    await page.mouse.up()
    await q('#plus').click()
    assert(await page.evaluate(()=>window.instrument.arrow))
    await q('#language').press('Enter')
    await row.last().focus()
    for(const op of ['goBack','goForward']) {
      await page[op]()
      await page.evaluate(()=>new Promise(requestAnimationFrame))
      assert(await row.last().evaluate(n=>document.activeElement===n && n.getAttribute('aria-pressed')==='true'))
    }
    await visit([...five,{...five[0],year:2023,count:1,km:'2.00',anyEstimated:true}])
    assert.match(await q('#totals').innerText(),/52,522.00/)
    await row.last().press('Enter')
    await q('#year').selectOption('2022')
    assert(await q('#detail').isHidden())
    assert.doesNotMatch(await q('#totals').innerText(),/estimate|估算/i)
    await visit([big,extra])
    await q('#groups summary').click()
    assert.match(await q('#sums').ariaSnapshot(),/90,071,992,547,409.90/)
    assert.match(await q('#sums').ariaSnapshot(),/0.01/)
    for(const year of ['','2022','']) {
      if(year) await q('#year').selectOption(year)
      else await q('#reset').click()
      await first.press('Enter')
      const value='90,071,992,547,409.'+(year?'90':'91')
      assert((await q('#totals').ariaSnapshot()).includes(value))
      assert((await q('#totals').innerText()).includes(value))
      assert.doesNotMatch(await q('#detail').innerText(),/km|estimate|公里|估算/i)
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    for(const invalid of [dense(4097),[big,{...extra,km:'0.02'}],...[0,-1,.1,513,Number.MAX_SAFE_INTEGER].map(count=>[{...big,count}]),
      ...[1,'1.000','90071992547409.92'].map(km=>[{...big,km}])]) {
      await visit(invalid,true)
      const reason=await q('#retry').ariaSnapshot()
      if(invalid.length===9 || invalid[0].count>512) {
        assert.match(reason,invalid.length===9 ? /4,?096/ : /512/)
        assert.doesNotMatch(reason,invalid.length===9 ? /512/ : /4,?096/)
        assert.match(reason,hash?/核对本地原始数据.*重新构建/:/Review your local source.*rebuild/)
      } else assert.doesNotMatch(reason,/512|4,?096/)
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.equal(await q('#list li,#totals dd,#picks li').count(),0)
      assert.equal(await page.evaluate(()=>window.instrument.peak),0)
      if (invalid.length===9 || invalid[0].count===513) {
        await q('#language').click()
        assert.match(await q('#retry').ariaSnapshot(),hash?/Review your local source/:/核对本地原始数据/)
        await q('#language').click()
        payload=data(five)
        await q('#retry').press('Enter')
        await first.waitFor()
        assert.equal(await page.evaluate(()=>document.activeElement.id),'year')
      }
    }
    payload=data(five)
    await q('#retry').press('Enter')
    await first.waitFor()
    assert.equal(await page.evaluate(()=>document.activeElement.id),'year')
    for(const projection of ['flat','globe']) {
      await visit([pair(2020,'NH',2,45),{...pair(2020,'NH',1,10),from:'SIN',to:'HND'},pair(2021,'NH',1,3)])
      await q('#'+projection).click()
      await tapMarker()
      await walk('picks','pickPages',4)
      assert(await q('#detail').isHidden())
      await page.keyboard.press('Tab')
      await page.keyboard.press('Escape')
      assert(await q('#map').evaluate(n=>document.activeElement===n))
      await tapMarker()
      await page.keyboard.press('Enter')
      assert(await q('#close').evaluate(n=>document.activeElement===n))
      await tapMarker()
      await q('#cancel').tap()
      assert.equal(await q('#list [aria-pressed=true]').count(),1)
      await tapMarker()
      await page.evaluate(()=>document.getElementById('year').dispatchEvent(new Event('change')))
      assert(await q('#chooser').isHidden())
      await tapMarker()
      await page.evaluate(id=>document.getElementById(id).click(),projection==='flat'?'globe':'flat')
      assert(await q('#chooser').isHidden())
      for(const groups of [dense(511),dense(512),dense(4095),dense(4096),many]) {
        const total=groups.reduce((s,g)=>s+g.count,0)
        await visit(groups)
        await q('#'+projection).tap()
        const before=await q('#totals').innerText()
        await walk('list','flightPages',total)
        await walk('sums','groupPages',groups.length)
        await q('#flightPages button').first().press('Enter')
        await row.nth(31).press('Space')
        await q('#flightPages button').last().tap()
        await q('#close').press('Enter')
        assert(await row.nth(31).evaluate(n=>n===document.activeElement))
        await tapMarker()
        await walk('picks','pickPages',total)
        await q('#picks button').last().tap()
        assert.equal(await row.last().getAttribute('aria-pressed'),'true')
        assert.equal(await q('#totals').innerText(),before)
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        assert.equal(await page.evaluate(()=>window.instrument.paths),total)
        if(total===4096) {
          const elapsed=await page.evaluate(()=>{
            const times=[]
            for(const id of ['plus','minus','home']) {
              const t=performance.now()
              document.getElementById(id).click()
              times.push(Math.round(performance.now()-t))
            }
            return times
          })
          await cdp.send('HeapProfiler.collectGarbage')
          const heap=await cdp.send('Runtime.getHeapUsage')
          console.log(hash||'en',projection,groups.length,'groups, redraw ms',elapsed,'heap MiB',Math.ceil(heap.usedSize/1048576))
        }
      }
    }
    await page.evaluate(()=>{sessionStorage.fallback='1'})
    for(const groups of [dense(512),dense(4096),many]) {
      await visit(groups)
      await q('#mapNotice').waitFor()
      await walk('list','flightPages',groups.reduce((n,g)=>n+g.count,0))
      await walk('sums','groupPages',groups.length)
      await row.last().tap()
      assert.equal(await row.last().getAttribute('aria-pressed'),'true')
    }
    await page.evaluate(()=>sessionStorage.removeItem('fallback'))
  }
  await page.close()
}

async function colorKey(browser,url) {
  const expected={BA:'#c9b4ff',CX:'#f3a7d3',NH:'#76cbff',NZ:'#ffca69',QF:'#83e5c4',SQ:'#ff9d86',UA:'#dceb82'}
  for(const width of [320,1360]) for(const scale of [1,2]) {
    const page=await browser.newPage({viewport:{width,height:860},deviceScaleFactor:scale,hasTouch:true})
    const q=s=>page.locator(s)
    let requests=0
    await page.route('**/*',r=>{
      const u=new URL(r.request().url())
      assert.equal(u.origin,url.origin)
      if(u.pathname.endsWith('/routes.json')) requests++
      return r.continue()
    })
    await page.goto(url.href)
    const toggle=q('#carrierKey summary')
    await toggle.press('Enter')
    assert.equal(await q('#keyItems li').count(),7)
    assert(await toggle.evaluate(n=>n===document.activeElement && n.matches(':focus-visible')))
    const colors=()=>q('#keyItems li').evaluateAll(items=>Object.fromEntries(items.map(n=>[
      n.textContent.slice(0,2),'#'+getComputedStyle(n.firstChild).backgroundColor.match(/\d+/g)
        .map(c=>Number(c).toString(16).padStart(2,'0')).join('')
    ])))
    assert.deepEqual(await colors(),expected)
    for(const [code,name] of Object.entries(demo.carriers)) {
      assert((await q('#keyItems').innerText()).includes(code+' · '+name))
    }
    assert.equal(await q('#mapKey i:not([aria-hidden])').count(),0)
    const safe=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      document.querySelector('#mapKey').getBoundingClientRect().bottom<=document.querySelector('#map').getBoundingClientRect().top)
    assert(await safe())
    await q('#language').press('Enter')
    assert.match(await toggle.ariaSnapshot(),/航空公司/)
    await toggle.focus()
    for(const op of ['goBack','goForward']) {
      await page[op]()
      await page.evaluate(()=>new Promise(requestAnimationFrame))
      assert(await toggle.evaluate(n=>n===document.activeElement && n.parentElement.open))
      assert.deepEqual(await colors(),expected)
      assert(await safe())
    }
    await toggle.press('Space')
    assert(!await q('#keyItems').isVisible())
    await q('#airline').selectOption('NH')
    assert(await toggle.isHidden())
    assert.match(await q('#oneCarrier').innerText(),/^NH · All Nippon Airways$/)
    assert(await safe())
    const blue=()=>q('#map').evaluate(c=>{
      const light=Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4)
      const luminance=(p,i=0)=>.05+.2126*light[p[i]]+.7152*light[p[i+1]]+.0722*light[p[i+2]]
      const style=getComputedStyle(document.getElementById('mapKey'))
      const rgb=s=>s.match(/\d+/g).map(Number)
      if(luminance(rgb(style.color))/luminance(rgb(style.backgroundColor))<4.5) throw Error('key contrast')
      const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      const count=[0,0,0]
      for(let i=0;i<p.length;i+=4) {
        if(p[i]===118 && p[i+1]===203 && p[i+2]===255) count[0]++
        if(p[i]===255 && p[i+1]===253 && p[i+2]===240) count[1]++
        if(p[i]===10 && p[i+1]===37 && p[i+2]===48) count[2]++
      }
      // Sample the opaque core, or the outer ivory edge when selected.
      const ratios=[]
      const [r,g,b]=count[1]?[255,253,240]:[118,203,255]
      for(let i=0;i<p.length;i+=4) {
        if(p[i]!==r || p[i+1]!==g || p[i+2]!==b) continue
        const x=i/4%c.width, y=Math.floor(i/4/c.width)
        let darkest=1.05
        for(let d=1;d<=3*devicePixelRatio;d++) for(const [a,h] of [[x-d,y],[x+d,y],[x,y-d],[x,y+d]]) {
          if(a<0 || a>=c.width || h<0 || h>=c.height) continue
          const j=(a+c.width*h)*4
          if(p[j+3]===255) darkest=Math.min(darkest,luminance(p,j))
        }
        ratios.push(luminance(p,i)/darkest)
      }
      if(!(ratios.sort((a,b)=>a-b)[Math.floor(ratios.length/2)]>=3)) throw Error('route contrast')
      return count
    })
    for(const mode of ['flat','globe']) {
      await q('#'+mode).tap()
      const [core,halo]=await blue()
      assert(core>0 && halo===0)
      const before=await q('#totals').innerText()
      await q('#list button').first().tap()
      const samples=await blue()
      assert(samples.every(n=>n>0),JSON.stringify({mode,width,scale,samples}))
      for (const outlined of [false,true]) {
        await q('#casing').setChecked(outlined)
        for (const key of ['Home','End']) {
          await q('#width').press(key)
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
          const [hue,ivory,ink]=await blue()
          assert(hue>0 && ivory>0 && !!ink===outlined,JSON.stringify({mode,width,scale,key,outlined,hue,ivory,ink}))
        }
      }
      await q('#normal').click()
      assert.equal(await q('#totals').innerText(),before)
      await q('#close').press('Enter')
    }
    await q('#reset').tap()
    await toggle.tap()
    assert.deepEqual(await colors(),expected)
    assert.equal(requests,1)
    await page.close()
  }
}

async function lateMapFocus(browser,url) {
  const page=await browser.newPage({viewport:{width:320,height:740}})
  page.setDefaultTimeout(5000)
  await page.route('**/*',r=>{
    assert.equal(new URL(r.request().url()).origin,url.origin)
    return r.continue()
  })
  const q=s=>page.locator(s)
  const rows=q('#list button')
  const visibleFocus=selector=>q(selector).evaluate(n=>{
    const r=n.getBoundingClientRect()
    return document.activeElement===n && n.matches(':focus-visible') &&
      r.width>0 && r.height>0 && r.top>=0 && r.bottom<=innerHeight &&
      r.left>=0 && r.right<=innerWidth
  })
  for(const hash of ['','#zh-CN']) for(const target of ['#carrierKey summary','#globe','#reset','#width','#normal','#casing']) {
    await page.setViewportSize({width:320,height:740})
    await page.goto('about:blank')
    await page.goto(url.href+hash)
    await rows.first().press('Enter')
    const detail=await q('#summary').innerText(), totals=await q('#totals').innerText()
    await q('#reset').press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    assert.equal(await q('#width').inputValue(),'1.5')
    assert(await visibleFocus('#normal'))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    assert(await q('#carrierKey').evaluate(n=>n.open))
    if(target==='#globe') await page.keyboard.press('Tab')
    for(let n=0;n<({'#reset':4,'#width':3,'#normal':2,'#casing':1}[target]??0);n++) await page.keyboard.press('Shift+Tab')
    assert(await visibleFocus(target),target+' before resize')
    await page.evaluate(()=>{
      CanvasRenderingContext2D.prototype.stroke=()=>{throw Error('late drawing failure')}
    })
    await page.setViewportSize({width:330,height:740})
    await q('#mapNotice').waitFor()
    assert.match(await q('#mapNotice').innerText(),hash?/地图暂不可用/:/Map unavailable/)
    assert(await q('#chart').isHidden() && await q('#mapKey').isHidden())
    assert(await visibleFocus(target==='#reset'?'#reset':'#year'),target+' after resize')
    assert.equal(await rows.first().getAttribute('aria-pressed'),'true')
    assert.equal(await q('#summary').innerText(),detail)
    await rows.nth(1).press('Enter')
    assert.equal(await q('#list [aria-pressed=true]').count(),1)
    assert.equal(await rows.nth(1).getAttribute('aria-pressed'),'true')
    assert.notEqual(await q('#summary').innerText(),detail)
    assert.equal(await q('#totals').innerText(),totals)
  }
  await page.close()
}
