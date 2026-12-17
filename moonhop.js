export const dusk = [
  '#181634','#302254','#513682','#8050a0','#b069ac','#e991b5',
  '#ff845e','#ffad74','#ffd296','#fff0bb','#fff8ee','#d7ceed',
  '#b1a3df','#8475cd','#5657ad','#303874','#264964','#238084',
  '#49b798','#adf08b','#f9e576','#ef5068','#c03862','#762451'
]

export function moonhop(ctx, frame) {
  const rect = (x,y,w,h,c) => {
    ctx.fillStyle = dusk[c]
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const disk = (x,y,r,c) => {
    for(let j=-r;j<=r;j++){
      const a=Math.round(Math.sqrt(r*r-j*j))
      rect(x-a,y+j,2*a+1,1,c)
    }
  }
  let seed=208
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const sky=ctx.createLinearGradient(0,0,0,82)
  ;['#29235f','#6541a0','#b365b0','#fa929e','#ffcc90'].forEach((c,i)=>sky.addColorStop(i/4,c))
  ctx.fillStyle=sky
  ctx.fillRect(0,0,160,112)
  for(let i=0;i<84;i++){
    const x=random()*160,y=random()*58
    rect(x,y,1,1,i%3?12:9)
    if((i+Math.round(frame))%17===0){
      rect(x-1,y,3,1,9)
      rect(x,y-2,1,5,9)
      rect(x,y,1,1,10)
    }
  }
  ctx.globalAlpha=.1
  disk(121,27,23,9)
  disk(121,27,19,9)
  ctx.globalAlpha=1
  disk(121,27,15,9)
  disk(115,22,3,8)
  disk(119,17,1,8)
  disk(129,31,2,8)
  for(const [x,y,w] of [[5,33,42],[95,44,39],[133,37,34],[-9,53,39],[39,59,32],[126,58,29]]){
    rect(x-5,y+2,w+12,1,5)
    for(let i=0;i<8;i++){
      const h=1+Math.floor(random()*6)
      rect(x+i*w/10,y-h,w/4,h+2,5)
      rect(x+i*w/10,y-h,w/4,1,8)
    }
    rect(x+4,y+5,w/2,1,7)
  }
  for(const [height,base,shade,peaks] of [
    [50,84,4,[19,53,100,145]],[64,94,2,[4,37,123,156]],[81,103,1,[14,59,109,149]]
  ]){
    for(const peak of peaks){
      const top=height+Math.floor(random()*12)
      for(let x=-40;x<41;x++){
        const y=top+Math.abs(x)*.69+random()*2
        if(y<base) rect(peak+x,y,1,base-y+1,x<0?shade-1:shade)
      }
    }
  }
  function pine(x,y,h,c){
    rect(x,y-h,1,h,c)
    for(let k=2;k<h-2;k++){
      const w=Math.floor(k*.23*(.65+(k%5)/9))
      rect(x-w,y-h+k,w*2+1,1,c)
    }
  }
  for(let x=0;x<160;x+=3) pine(x,95,7+random()*18,1)
  rect(0,94,160,18,0)
  for(const x of [0,9,19,29,140,146,155,160]) pine(x,102,29+random()*34,0)
  for(let x=0;x<160;x++){
    const y=91+Math.round(Math.sin(x/14)*2)
    rect(x,y,1,22,0)
    rect(x,y,1,random()*9+2,16)
    rect(x,y-1,1,random()*4+1,17)
    rect(x,y-random()*3,1,2,18)
    if(random()<.17) rect(x,y-3,1,2,19)
    if(random()<.1) disk(x,y-4,1,20)
  }
  for(let i=0;i<45;i++) rect(random()*160,101+random()*11,random()*6+1,1,1)

  // The ears, scarf, paws and body follow separate phases of the hop.
  const lift=Math.round(12.5*(1+Math.cos(frame*Math.PI/4)))
  const x=63, y=58-lift
  const pixel=(a,b,w,h,c)=>rect(x+a,y+b,w,h,c)
  const sprite=(rows,a,b)=>{
    const colors={o:0,w:10,s:11,p:5,r:21,d:22,h:7,b:23}
    rows.forEach((row,j)=>[...row].forEach((k,i)=>{
      if(k in colors) pixel(a+i,b+j,1,1,colors[k])
    }))
  }
  for(let j=0;j<27;j++){
    const wave=Math.round(2.4*Math.sin(j*.29+frame*Math.PI/4))
    pixel(13-j,18+wave,1,6,0)
    pixel(13-j,19+wave,1,4,j>21?22:21)
    pixel(13-j,19+wave,1,1,7)
  }
  disk(x+3,y+23,5,0)
  disk(x+3,y+23,4,11)
  disk(x+3,y+22,3,10)
  const leg=lift>8?0:4
  sprite(['.ooooooo','owwwwwwwo','owwwwssso','.osssssso','..oooooo'],leg,26)
  sprite(['....oooooooo','..oowwwwwwwwoo','.owwwwwwwwwwwwo','owwwwwwwwwwwwwwo','owwwwwwwwwwwwwwo','owwwwwwwwwwwwwwo','oswwwwwwwwwwwwso','.osssssssssssso','..oooooooooooo'],6,20)
  sprite(['.ooooooo','owwwwwwwo','osssssso','.oooooo'],lift>8?20:16,25)
  for(const offset of [0,8]){
    for(let j=0;j<15;j++){
      const a=12+offset-Math.round((14-j)*(lift>10?.65:.22))
      pixel(a,j,7,2,0)
      if(j) pixel(a+1,j,5,1,10)
      if(j>2) pixel(a+2,j,3,1,5)
    }
  }
  sprite([
    '....oooooooooooo....',
    '..oowwwwwwwwwwwwoo..',
    '.owwwwwwwwwwwwwwwwo.',
    'owwwwwwwwwwwwwwwwwo.',
    'owwwwwwwwwwwwwwwwwo.',
    'owwwwwwwwwwwoowwwwo.',
    'owwwwwwwwwwwoowwwwwo',
    'owwwwwwwwwwwoowwwwbo',
    'oswwwwwpppwwwwwwwwwo',
    'oswwwwwpppwwwwwwwwwo',
    '.oswwwwwwwwwwwwwwwo.',
    '..osssssssssssssso..',
    '..ooooooooooooooo...',
    '..ohrrrrrrrrrrro....',
    '..odddddddddddo.....',
    '...ooooooooooo......'
  ],10,9)
  sprite(['..ooooo','.owwwwwo','owwwwsso','ossssoo','.oooo'],19,23)
  for(let i=0;i<6;i++){
    const a=52-i*4,b=72-lift/2+i*3+(frame+i)%3
    rect(a,b,3,1,9)
    rect(a+1,b-1,1,3,9)
  }
}
