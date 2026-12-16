import {checkSlots} from './slots.js'
import { validate, hundredths, maxGroup } from './schema.js'
import { carrierColor } from './palette.js'
import { createMap, silhouette } from './map.js'

const el = id=>document.getElementById(id)
let chinese, refreshLanguage, refusal
const t=(en,zh)=>chinese?zh:en
const fmt=n=>n.toLocaleString(t('en-US','zh-CN'),{maximumFractionDigits:2})
const km=n=>fmt(n/100n)+'.'+String(n%100n).padStart(2,'0')+t(' km',' 公里')
const estimate=()=>t('Including estimates','含估算值')

// Capture fallback labels once, before translating the page.
const translations=Array.from(document.querySelectorAll('[data-zh],[data-zh-label]'),item=>{
  if (item.dataset.zh) {
    const original=item.textContent
    return ()=>{item.textContent=t(original,item.dataset.zh)}
  }
  const original=item.getAttribute('aria-label')
  return ()=>item.setAttribute('aria-label',t(original,item.dataset.zhLabel))
})
function translate() {
  document.documentElement.lang=t('en','zh-CN')
  document.title='Caelum · '+t('Flight atlas','飞行地图')
  el('language').textContent=t('简体中文','English')
  el('language').lang=t('zh-CN','en')
  for (const update of translations) update()
  if (refusal) el('recovery').textContent=refusal()
}
function syncLanguage() {
  const next=__OFFLINE__ ? location.hash!=='#en' : location.hash==='#zh-CN'
  if (next===chinese) return
  chinese=next
  translate()
  if (!el('app').hidden) refreshLanguage()
  // History traversal can restore an older scroll offset after popstate.
  const focused=document.activeElement
  if (focused && focused!==document.body) requestAnimationFrame(()=>{
    if (focused===document.activeElement) focused.scrollIntoView({block:'nearest'})
  })
}
document.querySelector('header').classList.remove('pending')
syncLanguage()
window.addEventListener('hashchange',syncLanguage)
window.addEventListener('popstate',syncLanguage)
el('language').onclick=()=>{
  if (__OFFLINE__) location.hash=chinese?'en':'zh-CN'
  else history.pushState(null,'',location.pathname+(chinese?'':'#zh-CN'))
  syncLanguage()
}

function node(tag,text) {
  const item=document.createElement(tag)
  item.textContent=text
  return item
}
// Only allocate controls for the visible page. Keep nodes mounted on translation.
function pages(id,listId,title,paint,pageSize=32) {
  const nav=el(id), list=el(listId), range=node('span','')
  const buttons=['«','‹','›','»'].map(v=>node('button',v))
  nav.append(buttons[0],buttons[1],range,buttons[2],buttons[3])
  let start=0, size=0, restoreName
  function show(length=size,index=start) {
    restoreName?.()
    size=length
    const last=Math.max(0,Math.floor((size-1)/pageSize)*pageSize)
    start=Math.min(last,Math.max(0,Math.floor(index/pageSize)*pageSize))
    const end=Math.min(size,start+pageSize)
    nav.hidden=!size
    nav.classList.toggle('compact',size<=pageSize)
    nav.setAttribute('aria-label',title())
    range.textContent=(start+1)+'–'+end+' / '+size
    const names=t(['First','Previous','Next','Last'],['首页','上一页','下一页','末页'])
    buttons.forEach((button,i)=>{
      button.hidden=size<=pageSize
      const target=[0,start-pageSize,start+pageSize,last][i]
      button.setAttribute('aria-label',title()+' · '+names[i])
      button.disabled=i<2?start===0:start===last
      button.onclick=()=>{
        const end=Math.min(size,target+pageSize)
        show(size,target)
        list.scrollTop=0
        // A competing live-region update can be interrupted by native focus.
        // Put the range and first entry in one utterance for this page turn.
        const entry=list.querySelector('button,li[tabindex]')
        const label=entry.getAttribute('aria-label')
        const page=t(title()+' '+(start+1)+' to '+end+' of '+size+'. ',
          title()+'第 '+(start+1)+' 至 '+end+' 项，共 '+size+' 项。')
        entry.setAttribute('aria-label',page+label)
        // Restore before the row is revisited or recycled on the next render.
        restoreName=()=>{
          entry.removeEventListener('blur',restoreName)
          entry.setAttribute('aria-label',label)
          restoreName=undefined
        }
        entry.addEventListener('blur',restoreName)
        entry.focus()
      }
    })
    while (list.children.length>end-start) list.lastChild.remove()
    for(let i=start;i<end;i++) {
      const li=list.children[i-start] ?? node('li','')
      paint(li,i)
      if (!li.parentNode) list.append(li)
    }
  }
  return {show,list}
}

function atlas({groups,airports,carriers},slots) {
  const designator=({g,rank})=>__OFFLINE__ && slots[g.index][rank].number
  const places=__PLACES__
  const svg='http://www.w3.org/2000/svg'
  const symbol=document.createElementNS(svg,'svg')
  symbol.setAttribute('class','sr')
  symbol.setAttribute('aria-hidden','true')
  const coast=document.createElementNS(svg,'path')
  coast.id='coast'
  coast.setAttribute('d',silhouette)
  symbol.append(coast)
  document.body.append(symbol)
  // Keep motion local to the current page. Each viewport watches its own
  // text as well as the space left after a number appears or is withdrawn.
  function carrierStrip(text) {
    const viewport=node('span',''), line=node('span',text)
    viewport.className='carrierStrip'
    viewport.append(line)
    if (typeof ResizeObserver==='function') {
      const observer=new ResizeObserver(()=>{
        if (!viewport.isConnected) return observer.disconnect()
        const distance=line.offsetWidth-viewport.clientWidth
        const move=viewport.clientWidth>0 && distance>0
        viewport.classList.toggle('overflowing',move)
        if (move) {
          line.style.setProperty('--travel',-distance+'px')
          line.style.setProperty('--duration',Math.max(4,distance/32+2)+'s')
        }
      })
      observer.observe(viewport)
      observer.observe(line)
    }
    return viewport
  }
  for (const toggle of document.querySelectorAll('.pauseCarrier')) {
    toggle.onclick=()=>toggle.setAttribute('aria-pressed',toggle.getAttribute('aria-pressed')!=='true')
  }
  function ticket({g,rank}) {
    const mark=document.createElementNS(svg,'svg')
    mark.setAttribute('viewBox','0 0 184 92')
    mark.setAttribute('aria-hidden','true')
    const use=document.createElementNS(svg,'use')
    use.setAttribute('href','#coast')
    mark.append(use)
    const endpoint=(code,role)=>{
      const column=node('span','')
      const flag=node('i',String.fromCodePoint(...Array.from(airports[code][2],c=>127397+c.charCodeAt(0))))
      flag.setAttribute('aria-hidden','true')
      const heading=node('strong',code)
      heading.append(flag)
      const label=node('small',role)
      label.hidden=true
      column.append(label,heading,node('span',place(code)))
      return column
    }
    const direction=node('b','› ✈︎ ›')
    direction.setAttribute('aria-hidden','true')
    const meta=node('small','')
    meta.append(swatch(g.airline),carrierStrip(carrierName(g.airline)+' · '+g.year))
    if (g.count>1) meta.append(node('em',(rank+1)+'/'+g.count))
    return [mark,endpoint(g.from,t('From','从')),direction,endpoint(g.to,t('To','到')),meta]
  }
  function place(code) {
    const [local,zh]=places[code] ?? []
    if (local) return t(local,zh || local)
    const region=airports[code][2]
    return typeof Intl.DisplayNames==='function'
      ? new Intl.DisplayNames([t('en','zh-CN')],{type:'region'}).of(region) : region
  }
  function placePair({from,to}) {
    return [t('From ','从 ')+from+' · '+place(from),t('To ','到 ')+to+' · '+place(to)]
  }
  const filters=['year','airline','airport'].map(el)
  const [year,airline,airport]=filters
  let selected,trigger,map,pendingSpeech,pendingLoss=false,totals='',matches=[],candidates=[]
  const carrierName=code=>code==='-'?t('Unspecified','未指定'):carriers[code]
  const info=g=>g.year+' · '+carrierName(g.airline)
  function swatch(code) {
    const dot=node('i','')
    dot.className='swatch'
    dot.setAttribute('aria-hidden','true')
    dot.style.backgroundColor=carrierColor(code)
    return dot
  }
  function showKey() {
    const codes=[...new Set(matches.map(g=>g.airline))].sort()
    const key=el('carrierKey'), single=el('oneCarrier')
    el('mapKey').hidden=!map || !codes.length
    key.hidden=codes.length<2
    if (key.hidden) key.open=false
    single.hidden=codes.length!==1
    const label=code=>code==='-' ? carrierName(code) : code+' · '+carrierName(code)
    single.replaceChildren()
    if (!single.hidden) single.append(swatch(codes[0]),node('span',label(codes[0])))
    el('keyTitle').textContent=t('Airlines','航空公司')+' ('+codes.length+')'
    el('samples').replaceChildren(...codes.slice(0,4).map(swatch))
    el('keyItems').replaceChildren(...(key.hidden?[]:codes).map(code=>{
      const item=node('li','')
      item.append(swatch(code),node('span',label(code)))
      return item
    }))
  }
  const family=new Map()
  // Stable ranks and lanes are derived from complete public counts, before filters.
  const ranges=groups.map(({from,to,year,airline,count},index)=>{
    const reverse=from>to, pair=reverse?to+from:from+to
    if (!family.has(pair)) family.set(pair,[0,0])
    const sizes=family.get(pair), offset=sizes[+reverse]
    sizes[+reverse]+=count
    return {from,to,year,airline,count,index,sizes,offset,reverse}
  })
  function slot(g,rank) {
    return {g,rank,key:g.index*maxGroup+rank}
  }
  function at(index) {
    const g=matches.find(g=>index<g.start+g.count)
    return slot(g,index-g.start)
  }
  function fields({g,rank}) {
    const marker=g.count>1?t(' · Copy '+(rank+1)+' of '+g.count,' · 副本 '+(rank+1)+' / '+g.count):''
    const number=designator({g,rank})
    const caption=__OFFLINE__ && number?' · '+t('Flight ','航班号 ')+number:''
    return [...placePair(g),carrierName(g.airline)+' · '+g.year+caption+marker]
  }
  function paint(li,item,picking) {
    const button=li.firstChild ?? node('button','')
    const parts=fields(item)
    button.className='ticket'
    button.replaceChildren(...ticket(item))
    if (__OFFLINE__) {
      const number=designator(item)
      if (number) {
        const badge=node('strong',(picking?t('Flight ','航班号 '):'')+number)
        badge.className='caption'
        button.lastElementChild.append(badge)
      }
    }
    if (__LOCAL__) button.dataset.slot=item.key
    button.setAttribute('aria-label',parts.join(t('. ','。')))
    if (!picking) button.setAttribute('aria-pressed',selected?.key===item.key)
    button.onclick=()=>{
      if (picking && !candidates.includes(item)) return
      choose(item,picking?el('map'):button)
    }
    if (!button.parentNode) li.append(button)
  }
  const flights=pages('flightPages','list',()=>el('routes').firstElementChild.textContent,(li,i)=>paint(li,at(i),false))
  const picks=pages('pickPages','picks',()=>el('choices').textContent,(li,i)=>paint(li,candidates[i],true))
  const disclosure=el('groups'), order=el('groupOrder'), groupSize=8
  let ordered=[], sortSpeech
  function clearSortSpeech() {
    clearTimeout(sortSpeech)
    el('sortStatus').textContent=''
  }
  const sums=pages('groupPages','sums',()=>el('groupTitle').textContent,(li,i)=>{
    const g=groups[ordered[i].index]
    li.tabIndex=i%groupSize===0 ? 0 : -1
    li.replaceChildren(node('strong',g.from+' → '+g.to),node('b',km(hundredths(g.km))),
      node('span',info(g)+' · '+fmt(g.count)+t(g.count===1?' flight':' flights',' 班')),
      node('small',g.anyEstimated?estimate():t('No estimates','不含估算值')))
    li.setAttribute('aria-label',Array.from(li.children,n=>n.textContent).join(' · '))
  },groupSize)
  function orderGroups(keepPage=false) {
    const [field,direction]=order.value.split('-')
    // Validated public groups already have canonical year/carrier/from/to order.
    ordered=matches.slice().sort((a,b)=>(a[field]-b[field])*(direction==='asc'?1:-1) || a.index-b.index)
    clearSortSpeech()
    el('groupCount').textContent=t(ordered.length+(ordered.length===1?' group':' groups'),ordered.length+' 组')
    sums.show(ordered.length,keepPage?undefined:0)
  }
  order.onchange=()=>{
    orderGroups()
    const end=Math.min(ordered.length,groupSize)
    // Let the native select finish announcing its newly committed option.
    sortSpeech=setTimeout(()=>{
      if (disclosure.open && document.activeElement===order)
        el('sortStatus').textContent=t('1 to '+end+' of '+ordered.length+' groups','第 1 至 '+end+' 组，共 '+ordered.length+' 组')
    },700)
  }
  const fold=disclosure.querySelector('summary')
  fold.onclick=()=>{
    if (disclosure.open && disclosure.contains(document.activeElement)) fold.focus()
  }
  disclosure.ontoggle=()=>{
    clearSortSpeech()
    if (!disclosure.open && disclosure.contains(document.activeElement)) fold.focus()
  }
  function dismiss(restore=false) {
    if (!candidates.length) return
    const inside=el('chooser').contains(document.activeElement)
    candidates=[]
    el('chooser').hidden=true
    picks.show(0)
    if (restore || inside) (map?el('map'):year).focus()
  }
  function pick(items) {
    if (!items.length) return
    if (items.length===1) return choose(items[0],el('map'))
    candidates=items
    el('chooser').hidden=false
    picks.show(items.length,0)
    picks.list.querySelector('button').focus()
  }
  el('cancel').onclick=()=>dismiss(true)
  document.addEventListener('keydown',e=>{
    if (!candidates.length) return
    if (e.key==='Escape') dismiss(true)
    if (e.key==='Tab') {
      const first=el('cancel'), last=picks.list.lastChild.firstChild
      if (e.shiftKey && e.target===first || !e.shiftKey && e.target===last) {
        e.preventDefault()
        const target=e.shiftKey?last:first
        target.focus()
      }
    }
  })
  function unavailable() {
    const focused=document.activeElement
    const moveFocus=el('chart').contains(focused) || el('mapKey').contains(focused)
    map=undefined
    dismiss()
    if (moveFocus) year.focus()
    el('mapKey').hidden=true
    el('chart').hidden=true
    el('mapNotice').hidden=false
  }
  try { map=createMap(el('map'),airports,pick,unavailable,slot,()=>dismiss()) }
  catch { unavailable() }
  function options(control,label,values,name=v=>v) {
    control.add(new Option(label,''))
    for (const v of values) control.add(new Option(name(v),v))
    control.onchange=render
  }
  options(year,'All years',[...new Set(groups.map(g=>g.year))].sort().reverse())
  options(airline,'All airlines',Object.keys(carriers).sort(),carrierName)
  options(airport,'All airports',Object.keys(airports).sort(),v=>v+' · '+airports[v][2])
  const width=el('width'), casing=el('casing')
  function describeWidth() {
    const label=width.value+t(' px',' 像素')
    el('measure').textContent=label
    width.setAttribute('aria-valuetext',label)
    el('mapKey').style.setProperty('--core',width.value+'px')
    el('mapKey').classList.toggle('cased',casing.checked)
  }
  width.oninput=casing.onchange=()=>{describeWidth(); map?.thickness(width.valueAsNumber,casing.checked)}
  el('normal').onclick=()=>{width.value=width.defaultValue; width.oninput()}
  function translateFilters() {
    describeWidth()
    year.options[0].text=t('All years','全部年份')
    airline.options[0].text=t('All airlines','全部航空公司')
    airport.options[0].text=t('All airports','全部机场')
    for (const option of airline.options) if (option.value) option.text=carrierName(option.value)
  }
  translateFilters()
  refreshLanguage=()=>{
    translateFilters()
    render({type:'language'})
  }
  for (const id of ['globe','flat']) {
    el(id).onclick=()=>{
      dismiss()
      map?.projection(id==='flat')
      if (!map) return
      el('globe').setAttribute('aria-pressed',id==='globe')
      el('flat').setAttribute('aria-pressed',id==='flat')
      announce(el(id).textContent+t('.','。'))
    }
  }
  el('reset').onclick=event=>{
    for (const filter of filters) filter.value=''
    render(event)
  }
  el('close').onclick=()=>{
    if (selected && trigger!==el('map')) {
      flights.show(undefined,selected.g.start+selected.rank)
      trigger=flights.list.querySelector('[aria-pressed=true]')
    }
    selected=undefined
    sync()
    const target=trigger
    const focus=target?.isConnected && !target.closest('[hidden]') ? target : year
    focus.focus()
    focus.scrollIntoView({block:'nearest'})
  }
  function announce(prefix='') {
    clearTimeout(pendingSpeech)
    el('announce').textContent=''
    pendingSpeech=setTimeout(()=>{
      const loss=pendingLoss?t('Selection removed.','已取消航班选择。'):''
      pendingLoss=false
      el('announce').textContent=[loss,prefix,el('empty').textContent,totals].filter(Boolean).join(' ')
    },350)
  }
  function choose(item,source) {
    trigger=source
    selected=item
    const move=innerWidth<=900 || source===el('map')
    dismiss()
    sync(true)
    if (move) {
      el('close').focus({preventScroll:true})
      el('detail').scrollIntoView({block:'nearest'})
    } else el('selectionStatus').textContent=fields(item).join(t('. ','。'))
  }
  function sync(reveal=false,length) {
    el('mapKey').style.setProperty('--highlight',selected?carrierColor(selected.g.airline):'var(--sun)')
    el('selectionStatus').textContent=''
    el('detail').hidden=!selected
    if (__LOCAL__) el('detail').dataset.slot=selected?.key??''
    el('summary').replaceChildren()
    flights.show(length,reveal && selected ? selected.g.start+selected.rank : length===undefined?undefined:0)
    if (selected) {
      const parts=fields(selected)
      el('close').setAttribute('aria-label',t('Close flight details. Selected ','关闭航班详情。已选择 ')+parts.join(t('. ','。')))
      el('summary').append(...parts.map((v,i)=>node(i===0?'strong':'p',v)))
      const row=flights.list.querySelector('[aria-pressed=true]')
      if (reveal && length===undefined && row && innerWidth>900) row.scrollIntoView({block:'nearest'})
    } else el('close').removeAttribute('aria-label')
    map?.update(matches,selected)
  }
  function render(event) {
    const translating=event?.type==='language'
    if (!translating) dismiss()
    const ports=new Set(), routes=new Set()
    let count=0, amount=0n, estimated=false
    matches=ranges.filter(g=>{
      if (year.value && +year.value!==g.year || airline.value && airline.value!==g.airline ||
          airport.value && g.from!==airport.value && g.to!==airport.value) return false
      g.start=count
      count+=g.count
      routes.add(g.from+g.to)
      ports.add(g.from).add(g.to)
      amount+=hundredths(groups[g.index].km)
      estimated ||= groups[g.index].anyEstimated
      return true
    })
    if (selected && !matches.includes(selected.g)) {
      selected=undefined
      pendingLoss=true
    }
    const unique=i=>new Set([...ports].map(k=>airports[k][i])).size
    const stats=[[t('Flights','航班数'),fmt(count)],[t('Distance','飞行距离'),km(amount)],
      [t('Directed routes','有向航线'),routes.size],[t('Airports','机场数'),ports.size],
      [t('Countries / regions','国家和地区'),unique(2)],[t('Continents','大洲数'),unique(3)]]
    totals=stats.map(([label,value],i)=>label+' '+value+(i===1 && estimated?' '+estimate():'')).join(t('. ','。'))
    el('totals').replaceChildren(...stats.map(([label,value],i)=>{
      const item=node('div',''), dd=node('dd',value)
      if (i===1 && estimated) dd.append(node('small',estimate()))
      item.append(node('dt',label),dd)
      return item
    }))
    el('number').textContent=count
    el('empty').hidden=!!count
    el('empty').textContent=count?'':groups.length?t('No matching flights. Reset filters to see all flights.','没有符合条件的航班。请重置筛选查看全部航班。'):t('No published flights.','暂无已发布的航班。')
    if (!count && disclosure.contains(document.activeElement)) year.focus()
    disclosure.hidden=!count
    showKey()
    if (translating) picks.show()
    orderGroups(translating)
    sync(!translating,translating?undefined:count)
    if (!translating) {
      const row=flights.list.querySelector('[aria-pressed=true]')
      flights.list.scrollTop=row?row.offsetTop-flights.list.offsetTop:0
    }
    if (event) announce(translating?t('English.','已切换至简体中文。'):'')
    if (pendingLoss && document.activeElement===document.body) year.focus()
  }
  render()
}

async function load() {
  const retry=!el('problem').hidden
  el('problem').hidden=true
  el('loading').hidden=false
  try {
    const response=await fetch('routes.json',{cache:'no-store'})
    if (!response.ok) throw new Error()
    const data=validate(await response.json(),__PORTS__,__CARRIERS__)
    el('app').hidden=false
    atlas(data)
    if (retry) el('year').focus()
  } catch (error) {
    const limit=error.message==='GROUP_LIMIT' ? t=>t('A group exceeds 512 flights.', '单个分组超过 512 班。') :
      error.message==='TOTAL_LIMIT' ? t=>t('The collection exceeds 4,096 flights.', '航班总数超过 4096 班。') : null
    refusal=limit && (()=>limit(t)+t(' Review your local source and rebuild a smaller complete collection.',
      '请核对本地原始数据，缩小范围后重新构建完整数据集。'))
    translate()
    el('app').hidden=true
    el('problem').hidden=false
    el('retry').focus()
  } finally { el('loading').hidden=true }
}
async function openFile() {
  const encoded=el('payload')
  try {
    const bytes=Uint8Array.from(atob(encoded.textContent),c=>c.charCodeAt(0))
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
    if (btoa(String.fromCharCode(...hash))!==__PAYLOAD_HASH__) return
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
    if (Object.keys(value).sort().join()!=='data,slots') return
    const data=validate(value.data,__PORTS__,__CARRIERS__)
    checkSlots(data,value.slots)
    atlas(data,value.slots)
    el('loading').hidden=true
    el('app').hidden=false
    el('recoveryText').hidden=true
    el('privateView').hidden=false
  } catch {
    // The static bilingual recovery notice is usable even without JavaScript.
    el('privateView').remove()
  } finally { encoded.remove() }
}
if (__OFFLINE__) openFile()
else {
  el('retry').onclick=load
  load()
}
