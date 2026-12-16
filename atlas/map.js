import {routeColor,ink,ivory} from './palette.js'
import {frame,fragments,arrow,arrowRadius} from './paths.js'
import {geoOrthographic,geoEquirectangular,geoPath,geoGraticule10,geoCentroid,geoInterpolate} from 'd3-geo'
import {feature,mesh} from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

const land = feature(world,world.objects.land)
const borders = mesh(world,world.objects.countries,(a,b)=>a!==b)
const grid = geoGraticule10()
const sphere = {type:'Sphere'}

// One shared silhouette for the ticket stock, independent of canvas support.
export const silhouette=geoPath(geoEquirectangular().scale(29).translate([92,46])).digits(0)(land)

export function createMap(canvas,airports,pick,onFailure,slot,invalidate) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  let observer, failed=false
  // A broken drawing surface must not interrupt data controls or announcements.
  function safe(action) {
    return (...args)=>{
      if (failed) return
      try { return action(...args) }
      catch {
        failed=true
        observer?.disconnect()
        onFailure()
      }
    }
  }
  const centroid = geoCentroid({type:'MultiPoint',coordinates:Object.values(airports).map(p=>p.slice(0,2))})
  const initial = Number.isFinite(centroid[0]) ? centroid : [120,20]
  let flat=false, zoom=1, center=initial, routes=[], selected, hits=[], drag
  let scale=1, width, height
  let core=1.5, casing=true, repaint, pending
  function draw() {
    cancelAnimationFrame(pending)
    repaint=null
    width = canvas.clientWidth
    height = canvas.clientHeight
    hits=[]
    if (!width || !height) return
    const dpr = Math.min(devicePixelRatio,2)
    canvas.width = width*dpr
    canvas.height = height*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
    const projection = flat ? geoEquirectangular() : geoOrthographic()
    const pad = width<550 ? 14 : 24
    projection.fitExtent([[pad,width<550?64:pad],[width-pad,height-(width<550?42:pad)]],sphere)
    scale = projection.scale()*zoom
    projection.scale(scale)
    if (!flat) projection.rotate([-center[0],-center[1]])
    else projection.rotate([-center[0],0]).translate([width/2,height/2+center[1]+(width<550?11:0)])
    const path = geoPath(projection,ctx)
    function shape(obj,fill,line,size=1) {
      ctx.beginPath()
      path(obj)
      if (fill) { ctx.fillStyle=fill; ctx.fill() }
      if (line) { ctx.strokeStyle=line; ctx.lineWidth=size; ctx.stroke() }
    }
    const ocean = ctx.createRadialGradient(width*.39,height*.32,0,width*.5,height*.5,Math.max(1,scale*1.2))
    ocean.addColorStop(0,'#163e4c')
    ocean.addColorStop(1,'#0d3442')
    shape(sphere,ocean,'#659098')
    shape(grid,null,'#65909855',.75)
    shape(land,'#285355','#356061',.7)
    shape(borders,null,'#254d54',.65)
    projection.clipExtent([[0,0],[width,height]]).precision(0)
    const background=document.createElement('canvas')
    background.width=canvas.width
    background.height=canvas.height
    background.getContext('2d').drawImage(canvas,0,0)
    const ports = new Set(), frames=new Map()
    const [cx,cy]=projection.translate()
    const inside=(x,y,r=0)=>x>=r && y>=r && x<=width-r && y<=height-r &&
      (flat ? Math.abs(x-cx)<=Math.PI*scale-r && Math.abs(y-cy)<=Math.PI*scale/2-r :
        Math.hypot(x-cx,y-cy)<=scale-r)
    const rect=canvas.getBoundingClientRect()
    const boxes=[...canvas.parentNode.querySelectorAll('.tabs,.tools')].map(item=>{
      const b=item.getBoundingClientRect()
      return [b.left-rect.left,b.top-rect.top,b.right-rect.left,b.bottom-rect.top]
    })
    const blocked=(x,y,pad)=>boxes.some(([l,t,r,b])=>x>l-pad && x<r+pad && y>t-pad && y<b+pad)
    for (const g of routes) {
      const [a,b]=g.reverse?[g.to,g.from]:[g.from,g.to]
      ports.add(a).add(b)
      if (!frames.has(a+b)) frames.set(a+b,frame(airports[a],airports[b]))
      const sample=frames.get(a+b)
      for(let rank=0;rank<g.count;rank++) {
        const item=slot(g,rank)
        const runs=fragments(projection,sample(item,scale))
        if (!runs.length) continue
        const stroke=new Path2D()
        for(const run of runs) {
          stroke.moveTo(...run[0])
          for(let i=1;i<run.length;i++) stroke.lineTo(...run[i])
        }
        hits.push({item,stroke,runs,active:item.key===selected?.key})
      }
    }
    // A convex globe contains every segment between interior vertices. Leave
    // room for the widest halo, glyph and polygonal limb before skipping the
    // costly per-stroke antialiased circle mask. Boundary cases keep the clip.
    const margin=16+scale*.002
    for (const hit of hits) {
      hit.clip=flat || hit.runs.some(run=>run.some(([x,y])=>Math.hypot(x-cx,y-cy)>scale-margin))
    }
    const markers=[]
    ctx.font='600 12px system-ui'
    for (const code of ports) {
      const point=airports[code]
      if (!geoPath(projection)({type:'Point',coordinates:point})) continue
      const [x,y]=projection(point)
      boxes.push([x-5,y-5,x+5,y+5])
      const mark={x,y,code}
      markers.push(mark)
      for (const [dx,dy] of [[8,-8],[-38,-8],[8,19],[-38,19]]) {
        const a=x+dx,b=y+dy
        const w=ctx.measureText(code).width
        if (a<2 || a+w>width-2 || b<14 || b>height-4 ||
          boxes.some(([l,t,r,d])=>a<r+2 && a+w>l-2 && b>t-2 && b-13<d+2)) continue
        boxes.push([a-2,b-14,a+w+2,b+4])
        mark.label=[a,b]
        break
      }
    }
    const active=hits.find(h=>h.active)
    ctx.lineJoin='round'
    const arrows=[]
    function orient(hit) {
      const radius=arrowRadius(hit.active)
      const gap=radius+4
      for(const run of hit.runs) {
        const glyph=arrow(run,(x,y)=>inside(x,y,gap) && !blocked(x,y,gap))
        if (!glyph) continue
        const [x,y,angle]=glyph
        boxes.push([x-radius,y-radius,x+radius,y+radius])
        const triangle=new Path2D()
        triangle.moveTo(5,0); triangle.lineTo(-4,4); triangle.lineTo(-4,-4); triangle.closePath()
        hit.glyph=new Path2D()
        hit.glyph.addPath(triangle,new DOMMatrix().translate(x,y).rotate(angle*180/Math.PI))
        arrows.push(hit)
        break
      }
    }
    if (active) orient(active)
    // Bound secondary annotation work independently of path count.
    const annotated=new Set()
    for(const hit of hits) {
      const pair=hit.item.g.from+hit.item.g.to
      if (!hit.active && (!annotated.has(pair) || hits.length<64) && arrows.length<80) {
        orient(hit)
        annotated.add(pair)
      }
      delete hit.runs
    }
    const colors=new Map()
    // Keep the sphere as the current path. Explicit Path2D strokes and fills
    // leave it intact. Toggle the mask only at transitions in paint order.
    let clipped=false
    function paint(hit,glyph=false) {
      if (hit.clip!==clipped) {
        if (hit.clip) { ctx.save(); ctx.clip() }
        else ctx.restore()
        clipped=hit.clip
      }
      const code=hit.item.g.airline
      if (!colors.has(code)) colors.set(code,routeColor(code,!!selected))
      const hue=hit.active ? routeColor(code,false) : colors.get(code)
      const path=glyph?hit.glyph:hit.stroke
      const stroke=(width,color)=>{
        ctx.strokeStyle=color
        ctx.lineWidth=width
        ctx.stroke(path)
      }
      if (casing) stroke(glyph ? (hit.active?4:2) : core+(hit.active?7:1.5),ink)
      if (hit.active) stroke(glyph?2:core+4,ivory)
      if (glyph) {ctx.fillStyle=hue; ctx.fill(path)}
      else stroke(core+Number(hit.active),hue)
    }
    repaint=()=>{
      ctx.setTransform(1,0,0,1,0,0)
      ctx.drawImage(background,0,0)
      ctx.setTransform(dpr,0,0,dpr,0,0)
      ctx.save()
      clipped=false
      if (hits.some(hit=>hit.clip)) { ctx.beginPath(); path(sphere) }
      ctx.lineCap='round'
      ctx.lineJoin='round'
      for(const hit of hits) if (!hit.active) paint(hit)
      for(const hit of arrows) if (!hit.active) paint(hit,true)
      if (active) {
        paint(active)
        if (active.glyph) paint(active,true)
      }
      if (clipped) ctx.restore()
      ctx.restore()
      for(const {x,y,code,label} of markers) {
        ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2)
        ctx.fillStyle='#fff6d6'; ctx.fill(); ctx.strokeStyle='#153744'; ctx.lineWidth=1.5; ctx.stroke()
        if (label) {
          ctx.lineWidth=3; ctx.strokeText(code,...label)
          ctx.fillStyle='white'; ctx.fillText(code,...label)
        }
      }
    }
    repaint()
    visible=inside
  }
  let visible=()=>false
  // Suppress compatibility mouse focus after a touch has opened the chooser.
  canvas.onmousedown=e=>e.preventDefault()
  canvas.addEventListener("touchend",e=>e.preventDefault(),{passive:false})
  canvas.onpointerdown=safe(e=>{
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,start:center}
  })
  canvas.onpointermove=safe(e=>{
    if (!drag) return
    const x=e.clientX-drag.x, y=e.clientY-drag.y
    if (Math.hypot(x,y)<5 && !drag.moved) return
    invalidate()
    drag.moved=true
    const [lon,lat]=drag.start
    const clamp=(v,max)=>Math.max(-max,Math.min(max,v))
    if (flat) {
      // Rotate the seam with the map. Only the vertical offset is in pixels.
      const longitude=lon-x*180/(Math.PI*scale)
      center=[longitude-360*Math.floor((longitude+180)/360),clamp(lat+y,Math.PI*scale/2)]
    } else center=[lon-x*60/scale,clamp(lat+y*60/scale,89)]
    draw()
  })
  canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerup=safe(e=>{
    const click=drag && !drag.moved
    drag=null
    if (!click) return
    const r=canvas.getBoundingClientRect()
    ctx.setTransform(1,0,0,1,0,0)
    ctx.lineCap='round'
    ctx.lineWidth=16
    const x=e.clientX-r.left,y=e.clientY-r.top
    if (!visible(x,y)) return
    const items=hits.filter(h=>ctx.isPointInStroke(h.stroke,x,y) ||
      h.glyph && ctx.isPointInPath(h.glyph,x,y)).map(h=>h.item)
    if (items.length) pick(items)
  })
  observer=new ResizeObserver(safe(()=>{invalidate();draw()}))
  observer.observe(canvas)
  function home() { invalidate(); zoom=1; center=flat?[0,0]:initial; draw() }
  function range(factor) { invalidate(); zoom=Math.min(6,Math.max(.75,zoom*factor)); draw() }
  document.getElementById('plus').onclick=safe(()=>range(1.3))
  document.getElementById('minus').onclick=safe(()=>range(1/1.3))
  document.getElementById('home').onclick=safe(home)
  return {
    thickness:safe((value,outlined)=>{
      core=value
      casing=outlined
      cancelAnimationFrame(pending)
      pending=requestAnimationFrame(safe(()=>repaint?.()))
    }),
    projection:safe(value=>{
      flat=value
      home()
      const route=selected?.g
      if (route && !flat) {
        center=geoInterpolate(airports[route.from],airports[route.to])(.5)
        draw()
      }
    }),
    update:safe((next,key)=>{
      routes=next
      const route=key?.g
      if (route && key.key!==selected?.key && !flat) center=geoInterpolate(airports[route.from],airports[route.to])(.5)
      selected=key
      draw()
    })
  }
}
