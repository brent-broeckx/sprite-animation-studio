import { moonhop } from './moonhop.js'
import { GIFEncoder, applyPalette, quantize, snapColorsToPalette } from 'gifenc'

export function surface(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', {willReadFrequently:true})
}

export function frame(image, phase) {
  return {image, phase, shapes:[], x:0, y:0}
}

export function example(phase) {
  const ctx = surface(160,112)
  moonhop(ctx, phase)
  return frame(ctx.canvas,phase)
}

export function path(s) {
  const p = new Path2D()
  const {x,y,u,v} = s
  if(s.type === 'line') {
    p.moveTo(x,y)
    p.lineTo(u,v)
  } else if(s.type === 'rectangle') p.rect(x,y,u-x,v-y)
  else p.ellipse((x+u)/2,(y+v)/2,Math.abs(u-x)/2,Math.abs(v-y)/2,0,0,2*Math.PI)
  return p
}

export function render(f) {
  if(!f.shapes.length && !f.x && !f.y) return f.image
  const ctx = surface(f.image.width,f.image.height)
  ctx.drawImage(f.image,f.x,f.y)
  for(const s of f.shapes) {
    ctx.strokeStyle = s.color
    ctx.lineWidth = s.size
    ctx.globalAlpha = s.opacity
    ctx.stroke(path(s))
  }
  return ctx.canvas
}

export function interpolate(a,b,t) {
  const mix = (x,y) => x+(y-x)*t
  if(a.image === b.image && a.shapes.length === b.shapes.length &&
      a.shapes.every((s,i)=>s.type === b.shapes[i].type)) {
    const shapes = a.shapes.map((s,i)=>{
      const result = {...s}
      for(const k of ['x','y','u','v','size','opacity']) result[k]=mix(s[k],b.shapes[i][k])
      return result
    })
    return {...a,shapes,x:Math.round(mix(a.x,b.x)),y:Math.round(mix(a.y,b.y))}
  }
  if(a.phase != null && b.phase != null) {
    const delta = (b.phase-a.phase+12)%8-4
    return example((a.phase+delta*t+8)%8)
  }
  const ctx=surface(a.image.width,a.image.height)
  ctx.globalAlpha=1-t
  ctx.drawImage(render(a),0,0)
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=t
  ctx.drawImage(render(b),0,0)
  return frame(ctx.canvas)
}

export function flood(ctx,x,y,color,opacity) {
  const {width:w,height:h}=ctx.canvas
  const data=ctx.getImageData(0,0,w,h)
  const pixels=new Uint32Array(data.data.buffer)
  const start=y*w+x, original=pixels[start]
  ctx.globalAlpha=opacity
  ctx.fillStyle=color
  ctx.fillRect(x,y,1,1)
  const fill=new Uint32Array(ctx.getImageData(x,y,1,1).data.buffer)[0]
  if(fill===original) return
  const pending=[start]
  while(pending.length){
    const i=pending.pop()
    if(pixels[i]!==original) continue
    pixels[i]=fill
    if(i%w) pending.push(i-1)
    if(i%w<w-1) pending.push(i+1)
    if(i>=w) pending.push(i-w)
    if(i+w<pixels.length) pending.push(i+w)
  }
  ctx.putImageData(data,0,0)
}

export async function encode(frames,scale,cols,fps,loop,colors=[]) {
  const width=frames[0].image.width*scale, height=frames[0].image.height*scale
  const w=width*(cols||1), h=height*(cols?Math.ceil(frames.length/cols):1)
  if(Math.max(w,h)>16384 || w*h>32000000 || (!cols && w*h*frames.length>64000000))
    throw Error('Output too large. Reduce scale or change the sheet columns.')
  const ctx=surface(w,h)
  ctx.imageSmoothingEnabled=false
  if(cols){
    frames.forEach((f,i)=>ctx.drawImage(render(f),i%cols*width,Math.floor(i/cols)*height,width,height))
    const png=await new Promise(resolve=>ctx.canvas.toBlob(resolve))
    if(!png) throw Error('PNG encoding failed. Try a smaller sheet.')
    return png
  }
  const gif=GIFEncoder()
  const exact=colors.map(hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16)))
  for(const [i,f] of frames.entries()){
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(render(f),0,0,w,h)
    const {data}=ctx.getImageData(0,0,w,h)
    const palette=quantize(data,256,{format:'rgba4444',oneBitAlpha:true,clearAlphaThreshold:127})
    snapColorsToPalette(palette,exact,10)
    const transparentIndex=palette.findIndex(c=>!c[3])
    const indices=applyPalette(data,palette,'rgba4444')
    // GIF durations are whole centiseconds. Carry rounding across frames.
    const delay=10*(Math.round((i+1)*100/fps)-Math.round(i*100/fps))
    gif.writeFrame(indices,w,h,{palette,delay,repeat:loop?0:-1,
      transparent:transparentIndex>=0,transparentIndex:Math.max(0,transparentIndex),dispose:2})
  }
  gif.finish()
  return new Blob([gif.bytes()],{type:'image/gif'})
}
