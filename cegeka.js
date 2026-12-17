import { frame, surface } from './frames.js'

const logos = import.meta.glob('./cegeka-logo-colour.svg', { eager:true, query:'?url', import:'default' })
const logoUrl = logos['./cegeka-logo-colour.svg']
export const hasLogo = Boolean(logoUrl)

export const brand = [
  '#e5f9fe','#bff1fd','#80e3fc','#40d5fb','#00c7f9','#0095bb',
  '#00647d','#00323e','#001e25','#ffffff','#f1f1f1','#dcdcdc',
  '#efe9ef','#d8c7d8','#b18fb1','#8a588b','#632064','#321032',
  '#fdeded','#f7a5a5','#f47879','#f04b4c','#b43839','#782626'
]
const tau = Math.PI * 2
const {sin, cos} = Math
const [mist, ice, sky, cyan, blue, sea] = brand

// Project one edge of a twisting ribbon; each strand has a different depth.
function wave(x, t, depth) {
  const u = x / 640
  const bend = tau * u + t
  const edge = (2*u-1)**4
  return 30 + 32*sin(bend) + 13*sin(2*bend-t) + 68*edge
    + depth*(31*cos(bend-t*2) + 19*sin(t+u*4) + 30*edge)
}

function current(ctx, t) {
  for(let i=0;i<28;i++) {
    const depth = i/13.5-1
    ctx.beginPath()
    for(let x=-4;x<=644;x+=4) ctx.lineTo(x,wave(x,t,depth))
    ctx.strokeStyle = [mist,ice,sky,cyan,blue,sea,blue,cyan,sky,ice][Math.floor(i/3)]
    ctx.lineWidth = i===14 ? 6 : 1.1 + .65*cos(i*.47+t)
    ctx.stroke()
  }
  for(let i=0;i<58;i++) {
    const p = (i*.618034 + t/tau*(1+i%2))%1
    const x = 680*p-20
    const y = wave(x,t,sin(i*31)) + 13*sin(i*47+t)
    const r = 1 + (i%9===0 ? 5 : 1.6)*(1+cos(i+t))*.5
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fillStyle = [blue,sea,sky,'#fff'][i%4]
    ctx.fill()
  }
}

function draw(ctx, logo, t) {
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,640,360)
  for(let i=0;i<2;i++) {
    ctx.save()
    if(i) {
      ctx.translate(640,360)
      ctx.rotate(Math.PI)
    }
    current(ctx,t+i*Math.PI/2)
    ctx.restore()
  }
  ctx.translate(320,180)
  for(let i=0;i<3;i++) {
    ctx.save()
    ctx.rotate(.12*sin(t+i*2))
    const w = 255 + i*22, h = 109 + 10*i + 5*cos(t+i)
    const direction = i===1 ? -1 : 1
    const angle = t*direction + i*tau/3
    ctx.lineWidth = 1
    ctx.strokeStyle = ice
    ctx.beginPath()
    ctx.ellipse(0,0,w,h,0,0,tau)
    ctx.stroke()
    for(let j=0;j<16;j++) {
      const a = angle-j*.036*direction
      ctx.beginPath()
      ctx.arc(w*cos(a),h*sin(a), (1-j/16)*(7-i),0,tau)
      ctx.fillStyle = [sea,blue,cyan,sky][Math.floor(j/4)]
      ctx.fill()
    }
    ctx.restore()
  }
  const width = 350 + 12*cos(t)
  const height = width * logo.naturalHeight / logo.naturalWidth
  ctx.drawImage(logo,-width/2,-height/2+5*sin(t),width,height)
}

export async function cegekaFrames() {
  const logo = new Image()
  logo.src = logoUrl
  await logo.decode()
  const frames = []
  for(let i=0;i<120;i++) {
    const ctx = surface(640,360)
    draw(ctx,logo,tau*i/120)
    frames.push(frame(ctx.canvas))
  }
  return frames
}
