import {geoStream,geoInterpolate} from 'd3-geo'

const rad=Math.PI/180
const unit=([x,y])=>[Math.cos(x*rad)*Math.cos(y*rad),Math.sin(x*rad)*Math.cos(y*rad),Math.sin(y*rad)]
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]

// Sample once per airport pair in a fixed frame. Reciprocal slots walk it backwards.
export function frame(a,b) {
  const interpolate=geoInterpolate(a,b)
  const u=unit(a)
  let normal=cross(u,unit(b))
  if (Math.hypot(...normal)<1e-10) normal=cross(u,Math.abs(u[2])<.9?[0,0,1]:[1,0,0])
  const length=Math.hypot(...normal)
  const n=normal.map(x=>x/length), tangent=cross(n,u)
  const distance=interpolate.distance
  const steps=Math.max(8,Math.ceil(distance*12))
  const base=Array.from({length:steps+1},(_,i)=>{
    const angle=distance*i/steps
    return [...u.map((x,k)=>x*Math.cos(angle)+tangent[k]*Math.sin(angle)),Math.sin(Math.PI*i/steps)]
  })
  return (item,scale)=>{
    const {g,rank}=item, [out,back]=g.sizes
    const count=g.reverse?back:out
    const index=g.offset+rank
    const lane=out && back ? (g.reverse?-1:1)*(index+.5) : index-(count-1)/2
    const spread=Math.min(.18,distance*.28,42/scale)
    const offset=lane*Math.min(9/scale,spread/Math.max(1,out && back?Math.max(out,back)-.5:(count-1)/2))
    const points=base.map(([x,y,z,t])=>{
      const k=Math.tan(t*offset)
      x+=n[0]*k; y+=n[1]*k; z+=n[2]*k
      return [Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad]
    })
    points[0]=a; points[steps]=b
    return g.reverse?points.reverse():points
  }
}

export function fragments(projection,coordinates) {
  const runs=[]
  let run
  geoStream({type:'LineString',coordinates},projection.stream({
    lineStart(){ run=[] }, point(x,y){run.push([x,y])}, lineEnd(){if(run.length>1)runs.push(run)}
  }))
  return runs
}

// The furthest vertex is (-4, ±4). Add half the rounded outer stroke.
export const arrowRadius=active=>Math.ceil(Math.hypot(4,4))+(active?2:1)
// The caller checks that envelope
// against the frame, limb, overlays, labels, points and earlier arrows.
export function arrow(run,clear) {
  const lengths=[0]
  for(let i=1;i<run.length;i++) lengths.push(lengths[i-1]+Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]))
  const total=lengths.at(-1)
  if (total<24) return
  function candidate(d) {
    let i=1
    while(lengths[i]<d) i++
    const [a,b]=run[i-1], dx=run[i][0]-a, dy=run[i][1]-b
    const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
    const x=a+t*dx,y=b+t*dy
    if (clear(x,y)) return [x,y,Math.atan2(dy,dx)]
  }
  for(let step=0; step<=Math.ceil(total/2-12); step++) {
    const delta=Math.min(step,total/2-12)
    const found=candidate(total/2+delta) || (delta && candidate(total/2-delta))
    if (found) return found
  }
}
