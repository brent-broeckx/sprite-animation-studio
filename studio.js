import '@fontsource-variable/dm-sans/index.css'
import '@phosphor-icons/web/regular'
import './style.css'
import { dusk } from './moonhop.js'
import { brand, cegekaFrames, hasLogo } from './cegeka.js'
import { surface, frame, example, path, render, interpolate, flood, encode } from './frames.js'

const $ = id => document.getElementById(id)
const screen = $('screen'), ctx = screen.getContext('2d')
const icon = name => `<i class="ph ph-${name}"></i>`
const pad = n => String(n).padStart(2,'0')
const current = () => frames[index]
const blank = () => frame(surface(screen.width,screen.height).canvas)
const exampleFrames = () => Array.from({length:8},(_,i)=>example(i))
let frames=exampleFrames(), index=0, name='Moonhop', zoom=1
let tool='pencil', gesture, timer, notice, loop=true
const past=[], future=[]

function tell(text){
  clearTimeout(notice)
  $('message').textContent=text
  $('message').hidden=false
  notice=setTimeout(()=>$('message').hidden=true,4000)
}

function paint(f=current()){
  ctx.clearRect(0,0,screen.width,screen.height)
  ctx.drawImage(render(f),0,0)
  if(!timer && $('onion').checked && frames.length>1){
    ctx.globalAlpha=$('ghost').value/100
    ctx.drawImage(render(frames.at(index-1)),0,0)
    ctx.globalAlpha=1
  }
  $('mesh').hidden=!!timer || $('grid').ariaPressed!=='true'
}

function resize(){
  const view=$('viewport')
  const scale=Math.min((view.clientWidth-6)/screen.width,(view.clientHeight-6)/screen.height)*zoom
  $('paper').style.width=`${screen.width*scale}px`
  $('paper').style.height=`${screen.height*scale}px`
  $('mesh').style.backgroundSize=`${100/screen.width}% ${100/screen.height}%`
  $('zoom').textContent=`${Math.round(scale*100)}%`
  view.scrollLeft=(view.scrollWidth-view.clientWidth)/2
  view.scrollTop=(view.scrollHeight-view.clientHeight)/2
}
new ResizeObserver(resize).observe($('viewport'))
$('minus').onclick=()=>{zoom=Math.max(.25,zoom/1.25);resize()}
$('plus').onclick=()=>{zoom=Math.min(12,zoom*1.25);resize()}
$('fit').onclick=$('zoom').onclick=()=>{zoom=1;resize()}
$('grid').onclick=()=>{$('grid').ariaPressed=String($('grid').ariaPressed!=='true');paint()}
$('skins').onclick=()=>$('onion').click()
$('onion').onchange=()=>{
  $('skins').ariaPressed=String($('onion').checked)
  $('ghost').disabled=!$('onion').checked
  paint()
}

function stop(){
  cancelAnimationFrame(timer)
  timer=null
  $('play').innerHTML=icon('play')
  $('play').title='Play (Space)'
  paint()
}
function select(i,playing=false){
  if(!playing) stop()
  const tiles=$('strip').children
  $('strip').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
  index=(i+frames.length)%frames.length
  tiles[index].ariaPressed='true'
  const strip=$('strip')
  const left=tiles[index].getBoundingClientRect().left-strip.getBoundingClientRect().left
  if(left<0 || left+tiles[index].offsetWidth>strip.clientWidth)
    strip.scrollLeft+=left-5
  $('frame').textContent=`Frame ${pad(index+1)} / ${pad(frames.length)}`
  paint()
}
function play(){
  if(timer) return stop()
  if(!loop && index===frames.length-1) select(0)
  $('play').innerHTML=icon('pause')
  $('play').title='Pause (Space)'
  const first=index, fps=+$('fps').value
  let start
  function tick(now){
    start ??= now
    // Absorb sub-millisecond display timestamp jitter at frame boundaries.
    const target=first+Math.floor((now-start+1)*fps/1000)
    if(!loop && target>=frames.length){
      select(frames.length-1)
      return
    }
    if(target%frames.length!==index) select(target,true)
    timer=requestAnimationFrame(tick)
  }
  timer=requestAnimationFrame(tick)
  paint()
}
for(const n of [1,2,4,6,8,10,12,15,20,24,30]) $('fps').add(new Option(`${n} FPS`,n,false,n===8))
$('fps').onchange=()=>{if(timer){stop();play()}}
$('play').onclick=play
$('prev').onclick=()=>select(index-1)
$('next').onclick=()=>select(index+1)
$('loop').onclick=()=>{$('loop').ariaPressed=String(loop=!loop)}

function refresh(){
  const {width,height}=current().image
  if(screen.width!==width || screen.height!==height){
    screen.width=width
    screen.height=height
    zoom=1
    resize()
  }
  $('dimensions').textContent=`${width} × ${height} px`
  $('project').innerHTML=name+icon('caret-down')
  screen.style.imageRendering=name==='Cegeka Flow'?'auto':'pixelated'
  $('count').textContent=`${frames.length} frame${frames.length===1?'':'s'}`
  $('delete').disabled=$('tween').disabled=frames.length===1
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  const strip=$('strip'), offset=strip.scrollLeft
  strip.replaceChildren()
  frames.forEach((f,i)=>{
    const tile=document.createElement('button')
    tile.className='tile'
    tile.title=`Frame ${i+1} · Drag to reorder`
    tile.draggable=true
    const thumb=surface(180,126)
    const scale=Math.min(180/width,126/height)
    thumb.imageSmoothingEnabled=false
    thumb.drawImage(render(f),(180-width*scale)/2,(126-height*scale)/2,width*scale,height*scale)
    tile.append(thumb.canvas,pad(i+1))
    tile.onclick=()=>select(i)
    tile.ondragstart=e=>{stop();e.dataTransfer.setData('application/x-frame',String(i))}
    tile.ondragover=e=>e.preventDefault()
    tile.ondrop=e=>{
      e.preventDefault()
      const from=e.dataTransfer.getData('application/x-frame')
      if(!from || +from===i) return
      const ordered=frames.slice()
      ordered.splice(i,0,...ordered.splice(+from,1))
      change(ordered,i)
    }
    strip.append(tile)
  })
  const add=document.createElement('button')
  add.id='add'
  add.title='Add blank frame (N)'
  add.innerHTML=icon('plus')
  add.onclick=()=>insert([blank()])
  strip.append(add)
  strip.scrollLeft=offset
  select(index)
}

// Frames are immutable after commit, so history shares unchanged canvases.
const snapshot=()=>({frames,index,name,fps:$('fps').value,preset:$('preset').value,color:$('ink').value})
function change(next,i,project=name,settings){
  past.push(snapshot())
  if(past.length>40) past.shift()
  future.length=0
  frames=next
  index=i
  name=project
  if(settings) applySettings(settings)
  refresh()
}
function restore(from,to){
  if(!from.length) return
  to.push(snapshot())
  const previous=from.pop()
  if(previous.name!==name) applySettings(previous)
  ;({frames,index,name}=previous)
  refresh()
}
function insert(items){
  change([...frames.slice(0,index+1),...items,...frames.slice(index+1)],index+1)
}
function replace(f){
  change(frames.map((old,i)=>i===index?f:old),index)
}
$('undo').onclick=()=>restore(past,future)
$('redo').onclick=()=>restore(future,past)
$('duplicate').onclick=()=>insert([current()])
$('delete').onclick=()=>change(frames.filter((_,i)=>i!==index),Math.min(index,frames.length-2))

const presets={
  'Twilight':dusk,
  'Cegeka':brand,
  'Orchard':'182c25 27523b 40734a 63954c a5be57 e9e585 522533 993945 d45541 ec8144 f3b65a ffe5ad 3c273a 7f4050 ae6460 d69b7c f3cab1 fff7da 1a3040 305367 428485 78b49a b6dcb4 ecf6cf'.split(' ').map(c=>'#'+c),
  'Arcade':'100b2b 312362 6155d4 988aff cbadff fffaff 360c56 871c93 e136ac ff71ce ffaddb ffe5f4 002b59 0957ae 0099fc 00e1fa 68ffd0 adff80 7e1539 c32038 ff503a ff9b27 ffdd26 fff985'.split(' ').map(c=>'#'+c),
  'Grayscale':Array.from({length:24},(_,i)=>'#'+Math.round(i*255/23).toString(16).padStart(2,'0').repeat(3))
}
function ink(color){
  $('ink').value=color
  $('hex').textContent=color.toUpperCase()
  for(const b of $('colors').children) b.ariaPressed=String(b.title===color)
}
for(const key of Object.keys(presets)) $('preset').add(new Option(key,key))
$('preset').onchange=()=>{
  $('colors').replaceChildren()
  for(const c of presets[$('preset').value]){
    const b=document.createElement('button')
    b.title=c
    b.style.background=c
    b.onclick=()=>ink(c)
    $('colors').append(b)
  }
  ink($('ink').value)
}
$('ink').oninput=e=>ink(e.target.value)
function applySettings({fps,preset,color}){
  $('fps').value=fps
  $('preset').value=preset
  $('preset').onchange()
  ink(color)
}
for(const id of ['size','alpha','ghost']){
  const input=$(id)
  input.oninput=()=>{
    $(id+'Label').value=input.value+(id==='size'?' px':'%')
    input.style.setProperty('--amount',`${100*(input.value-input.min)/(input.max-input.min)}%`)
    if(id==='ghost') paint()
  }
  input.oninput()
}

const tools=[
  ['pencil','pencil-simple','Pencil','B'],['eraser','eraser','Eraser','E'],
  ['fill','paint-bucket','Flood fill','F'],['pick','eyedropper','Eyedropper','I'],
  ['line','line-segment','Vector line','L'],['rectangle','rectangle','Vector rectangle','R'],
  ['ellipse','circle','Vector ellipse','C'],['move','arrows-out-cardinal','Move shape or image','V'],
  ['clear','broom','Clear frame','Delete']
]
function choose(id){
  if(id==='clear') return replace(blank())
  tool=id
  for(const [key,,label] of tools){
    $(key).ariaPressed=String(key===id)
    if(key===id) $('settings').textContent=label
  }
  screen.style.cursor=tool==='move'?'move':'crosshair'
  $('size').disabled=['fill','pick','move'].includes(id)
  $('alpha').disabled=['pick','move'].includes(id)
}
for(const [id,symbol,label,key] of tools){
  if(['line','move','clear'].includes(id)) $('tools').append(document.createElement('hr'))
  const b=document.createElement('button')
  b.title=`${label} (${key})`
  b.id=id
  b.innerHTML=icon(symbol)
  b.onclick=()=>choose(id)
  $('tools').append(b)
}

function point(e){
  const box=screen.getBoundingClientRect()
  return [Math.floor((e.clientX-box.left)*screen.width/box.width),Math.floor((e.clientY-box.top)*screen.height/box.height)]
}
screen.onpointerdown=e=>{
  if(e.button!==0 || gesture) return
  stop()
  const [x,y]=point(e)
  const f=current(),color=$('ink').value,size=+$('size').value,opacity=$('alpha').value/100
  const base=render(f)
  if(tool==='pick'){
    const pixel=base.getContext('2d').getImageData(x,y,1,1).data
    if(!pixel[3]) return tell('This pixel is transparent.')
    ink('#'+Array.from(pixel.slice(0,3),v=>v.toString(16).padStart(2,'0')).join(''))
    return choose('pencil')
  }
  const buffer=surface(screen.width,screen.height)
  if(tool==='fill'){
    buffer.drawImage(base,0,0)
    flood(buffer,x,y,color,opacity)
    return replace(frame(buffer.canvas))
  }
  screen.setPointerCapture(e.pointerId)
  if(tool==='move'){
    const hit=f.shapes.findLastIndex(s=>{
      ctx.lineWidth=Math.max(5,s.size)
      const p=path(s)
      return ctx.isPointInStroke(p,x,y) || ctx.isPointInPath(p,x,y)
    })
    gesture={update(u,v){
      const dx=u-x,dy=v-y
      if(hit<0) return {...f,x:f.x+dx,y:f.y+dy,phase:undefined}
      const shapes=f.shapes.map((s,i)=>i===hit?{...s,x:s.x+dx,y:s.y+dy,u:s.u+dx,v:s.v+dy}:s)
      return {...f,shapes}
    }}
  }else if(tool==='pencil'||tool==='eraser'){
    const mask=surface(screen.width,screen.height)
    mask.fillStyle=color
    const erase=tool==='eraser'
    let px=x,py=y
    gesture={update(u,v){
      const steps=Math.max(1,Math.abs(u-px),Math.abs(v-py))
      for(let i=0;i<=steps;i++){
        const a=Math.round(px+(u-px)*i/steps),b=Math.round(py+(v-py)*i/steps)
        mask.fillRect(a-Math.floor(size/2),b-Math.floor(size/2),size,size)
      }
      px=u;py=v
      buffer.clearRect(0,0,screen.width,screen.height)
      buffer.drawImage(base,0,0)
      buffer.save()
      buffer.globalAlpha=opacity
      if(erase) buffer.globalCompositeOperation='destination-out'
      buffer.drawImage(mask.canvas,0,0)
      buffer.restore()
      return frame(buffer.canvas)
    }}
  }else{
    const type=tool
    gesture={update(u,v){
      return {...f,phase:undefined,shapes:[...f.shapes,{type,x,y,u,v,color,size,opacity}]}
    }}
  }
  paint(gesture.update(x,y))
}
screen.onpointermove=e=>{
  const [x,y]=point(e)
  $('position').textContent=`X: ${x}   Y: ${y}`
  if(gesture && screen.hasPointerCapture(e.pointerId)) paint(gesture.update(x,y))
}
screen.onpointerup=e=>{
  if(!gesture || !screen.hasPointerCapture(e.pointerId)) return
  const result=gesture.update(...point(e))
  gesture=null
  replace(result)
}
screen.onpointercancel=()=>{gesture=null;paint()}

function modal(title,fields,action,submit){
  stop()
  $('title').textContent=title
  $('error').hidden=true
  $('fields').innerHTML=fields
  $('confirm').textContent=action
  $('form').onsubmit=async e=>{
    e.preventDefault()
    $('close').disabled=$('confirm').disabled=true
    try{
      await submit()
      $('dialog').close()
    } catch(error){
      $('error').hidden=false
      $('error').textContent=error.message
    }
    finally{$('close').disabled=$('confirm').disabled=false}
  }
  $('dialog').showModal()
}
$('dialog').oncancel=e=>{if($('confirm').disabled) e.preventDefault()}
$('close').onclick=()=>$('dialog').close()
$('project').onclick=()=>{
  modal('Start a project',`
    <label>Project<select id="kind"><option>Blank canvas</option><option>Moonhop</option>${hasLogo?'<option>Cegeka Flow</option>':''}</select></label>
    <label>Width (px)<input type="number" required id="width" value="${screen.width}" min="1" max="1024"></label>
    <label>Height (px)<input type="number" required id="height" value="${screen.height}" min="1" max="1024"></label>
    <p>Replaces the timeline. Undo to recover it. Work stays in this tab until you reload.</p>`,
    'Start project',async()=>{
      if($('kind').value==='Cegeka Flow') change(await cegekaFrames(),0,'Cegeka Flow',{fps:30,preset:'Cegeka',color:brand[4]})
      else if($('kind').value==='Moonhop') change(exampleFrames(),0,'Moonhop',{fps:8,preset:'Twilight',color:dusk[6]})
      else change([frame(surface(+$('width').value,+$('height').value).canvas)],0,'Untitled')
    })
  $('kind').onchange=()=>{
    const kind=$('kind').selectedIndex
    $('width').disabled=$('height').disabled=!!kind
    $('width').value=[screen.width,160,640][kind]
    $('height').value=[screen.height,112,360][kind]
  }
}
$('tween').onclick=()=>{
  const next=(index+1)%frames.length
  modal('Auto-tween',`<p>Insert frames between ${pad(index+1)} and ${pad(next+1)}. Duplicate a frame and move its artwork for motion tweening. Different images dissolve into each other.</p>
    <label>In-betweens<input id="steps" type="number" value="3" min="1" max="24" required></label>`,
    'Insert frames',()=>{
      const n=+$('steps').value
      insert(Array.from({length:n},(_,i)=>interpolate(current(),frames[next],(i+1)/(n+1))))
    })
}
$('import').onclick=()=>{stop();$('files').click()}
$('files').onchange=e=>{
  const files=Array.from(e.target.files)
  e.target.value=''
  if(!files.length) return
  modal('Import frames',`<p>${files.length} image(s) in selection order. New projects fit the first photo within 1024 × 1024. Remaining images fit without cropping.</p>
    <label>Timeline<select id="mode"><option>Replace</option><option>Insert after ${pad(index+1)}</option></select></label>`,
    'Import frames',async()=>{
      const append=$('mode').selectedIndex
      let w=screen.width,h=screen.height
      const items=[]
      for(const file of files){
        const image=await createImageBitmap(file)
        try{
          if(!items.length && !append){
            const ratio=Math.min(1,1024/Math.max(image.width,image.height))
            w=Math.max(1,Math.round(image.width*ratio))
            h=Math.max(1,Math.round(image.height*ratio))
          }
          if(w*h*(files.length+(append?frames.length:0))>64000000) throw Error('Import fewer or smaller images.')
          const buffer=surface(w,h), scale=Math.min(w/image.width,h/image.height)
          const dw=image.width*scale,dh=image.height*scale
          buffer.imageSmoothingEnabled=scale<1
          buffer.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh)
          items.push(frame(buffer.canvas))
        }finally{image.close()}
      }
      if(append) insert(items)
      else change(items,0,'Stop motion')
    })
}
$('export').onclick=()=>{
  modal('Export animation',`
    <label>Format<select id="format"><option>Animated GIF</option><option>PNG sprite sheet</option></select></label>
    <label>Scale<select id="scale">${[1,2,4,8].map(n=>`<option value="${n}">${n}×</option>`).join('')}</select></label>
    <label>Columns<input id="cols" type="number" min="1" max="${frames.length}" value="${Math.min(4,frames.length)}" required></label>
    <p id="summary"></p>`,
    'Download',async()=>{
      const cols=$('format').selectedIndex?+$('cols').value:0
      const blob=await encode(frames,+$('scale').value,cols,+$('fps').value,loop,name==='Cegeka Flow'?brand:[])
      const a=document.createElement('a')
      a.download=`${name}.${cols?'png':'gif'}`
      a.href=URL.createObjectURL(blob)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })
  const update=()=>{
    const sheet=$('format').selectedIndex, scale=+$('scale').value, cols=+$('cols').value||1
    $('cols').disabled=!sheet
    $('cols').parentElement.style.display=sheet?'grid':'none'
    const w=screen.width*scale*(sheet?cols:1), h=screen.height*scale*(sheet?Math.ceil(frames.length/cols):1)
    $('summary').textContent=`${w} × ${h} px · ${frames.length} frames · ${sheet?'Row by row':$('fps').value+' FPS'}`
  }
  $('format').onchange=$('scale').onchange=$('cols').oninput=update
  update()
}
document.onkeydown=e=>{
  if(gesture || $('dialog').open || e.target.matches('input,select')) return
  const key=e.key.toLowerCase()
  if(e.ctrlKey || e.metaKey){
    if(key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
    return
  }
  const action={' ':'play',arrowleft:'prev',arrowright:'next',d:'duplicate',n:'add',o:'skins'}[key]
    || tools.find(t=>t[3].toLowerCase()===key)?.[0]
  if(action){e.preventDefault();$(action).click()}
}
$('preset').onchange()
choose('pencil')
refresh()
$('onion').onchange()
