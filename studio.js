const vista=document.querySelector('.panorama')
const planes=[...vista.querySelectorAll('canvas:not(#flight)')]
const flight=document.querySelector('#flight')
const signature=document.querySelector('.signature')
const about=document.querySelector('.statement')
const cue=document.querySelector('.descend')
let w,h,night,flow,light
function sizeView() {
    const width=vista.clientWidth,height=vista.clientHeight
    const dark=document.documentElement.classList.contains('night')
    const resized=width!==w||height!==h||light!==site.isStill()
    if (!resized&&night===dark) return
    light=site.isStill()
    w=width
    h=height
    night=dark
    if (resized) for (const layer of [...planes,flight]) {
        const sharp=layer===flight
        const density=Math.min(sharp?2:1.35,devicePixelRatio,Math.sqrt((sharp?2300000:light?630000:1260000)/(w*h)))
        layer.width=Math.round(w*density)
        layer.height=Math.round(h*density)
        layer.getContext('2d').setTransform(density,0,0,density,0,0)
    }
    lastFlow=-1
    flow=drawCurrent(planes,w,h,night)
    refreshView()
}

const ctx=flight.getContext('2d')
const portrait=matchMedia('(max-aspect-ratio:1/1), (max-width:720px) and (min-height:551px)')
const pointer={x:0,y:0}
let aimX=0,aimY=0
let scroll=0
const motes=Array.from({length:84},(_,i)=>({u:(i*.6180339)%1,v:Math.sin(i*1.9),phase:i*.71,rate:.027+.017*Math.sin(i)}))
const crescent=new Path2D('M271 881C113 741 134 521 292 361C417 234 617 163 802 242C626 188 425 284 326 424C235 553 230 716 320 800C268 820 257 847 271 881Z')
const orbit=new Path2D('M208 831C-1 520 409 47 780 191M113 482C181 247 481 98 673 147')
let lastFlow=-1
function camera(time,dt,dirty,still) {
    if (dirty) scroll=site.clamp(scrollY/document.getElementById('home').offsetHeight)
    const t=scroll*scroll*(3-2*scroll)
    const ease=1-Math.exp(-dt*4)
    const small=portrait.matches
    const unit=Math.min(w,h*1.6)
    const a=time
    if (time!==lastFlow) {
        flow(a)
        lastFlow=time
    }
    pointer.x=still?0:pointer.x+(aimX-pointer.x)*ease
    pointer.y=still?0:pointer.y+(aimY-pointer.y)*ease
    planes.forEach((canvas,i)=>{
        const dx=pointer.x*(i*8+4)
        const dy=pointer.y*(i*6+3)
        canvas.style.transform='translate3d('+dx.toFixed(2)+'px,'+(dy+(still?0:i*-.06*h*t)).toFixed(2)+'px,0) scale('+(1.07+(still?0:(.05+.19*i)*t)).toFixed(4)+')'
    })
    if (dirty) {
        vista.style.setProperty('--deep',site.clamp((t-.17)*1.32))
        signature.style.opacity=site.clamp(1-scroll*2.4)
        signature.style.transform='translate(-50%,-50%) translateY('+(still?0:-t*70)+'px)'
        cue.style.opacity=site.clamp(1-scroll*4)
        about.style.opacity=site.clamp((scroll-.29)*2)
    }
    ctx.clearRect(0,0,w,h)
    ctx.save()
    const size=(small?Math.min(w*.72,h*.319):Math.min(w*.411,h*.653))*(1-t*.71)
    const scale=size/940
    const cx=w*(.5+(small?0:.178)*(1-t))+pointer.x*unit*.013
    const cy=h*((small?.287:.411)*(1-t)+.196*t)+pointer.y*unit*.009
    const bird=scale*704
    const bx=cx+scale*116+Math.sin(a*.58)*size*.024
    const by=cy-scale*7+Math.cos(a*.89)*size*.022
    const bank=-.092+Math.sin(a*.56)*.081-.32*Math.sin(t*Math.PI)
    const starX=cx+scale*312+pointer.x*6
    const starY=cy-scale*302+Math.sin(a*.77)*size*.01
    const joinX=bx+bird*(-.50284*Math.cos(bank)-.30256*Math.sin(bank))
    const joinY=by+bird*(-.50284*Math.sin(bank)+.30256*Math.cos(bank))

    ctx.save()
    ctx.translate(cx-scale*610,cy-scale*610)
    ctx.scale(scale,scale)
    const arc=ctx.createLinearGradient(263,205,432,866)
    arc.addColorStop(0,'#fff8dc')
    arc.addColorStop(.48,night?'#d9d3ff':'#d2fff5')
    arc.addColorStop(1,night?'#9b93ff52':'#7bfce96b')
    ctx.globalAlpha=(1-t)*.94
    ctx.fillStyle=arc
    ctx.fill(crescent)
    ctx.strokeStyle=arc
    ctx.globalAlpha*=.7
    ctx.lineWidth=1.2/scale
    ctx.setLineDash([.55/scale,7/scale])
    ctx.lineCap='round'
    ctx.lineDashOffset=-(a*3%7.55)/scale
    ctx.stroke(orbit)
    const mark=a*.34
    fourPoint(ctx,288+22*Math.sin(mark),240-16*Math.sin(mark),12,'#ffd684')
    ctx.restore()

    const bend=joinY+.115*size
    const outX=cx+size*.014
    const outY=bend+size*(small?.13:.199)
    const trail=ctx.createLinearGradient(joinX,joinY,joinX,Math.max(h*.89,outY))
    trail.addColorStop(0,'#fffce5')
    trail.addColorStop(.28,night?'#e4c5ff':'#b3ffec')
    trail.addColorStop(.64,night?'#819cff99':'#6ad8f493')
    trail.addColorStop(1,'#93f9ff00')
    const current=1-site.clamp(t*1.16)
    for(let i=0;current>0 && i<17;i++){
        const d=(i-8)/8
        const flex=size*(.017*Math.sin(a*.72+i*.15)+d*.024)
        ctx.strokeStyle=trail
        ctx.lineWidth=i===7?1.6:i%4===1?1:.68
        ctx.globalAlpha=(i===7?.95:i%4===1?.59:.27)*current
        ctx.beginPath()
        ctx.moveTo(joinX,joinY)
        ctx.bezierCurveTo(joinX-size*.33,bend+flex,cx-size*.12,bend+flex,outX,bend+flex)
        ctx.bezierCurveTo(outX+size*.5,bend+flex,outX-size*.24,outY+flex,outX+size*.16,outY+flex)
        if(small) ctx.bezierCurveTo(cx+size*.55,outY+flex,w*(.96+.06*d),h*(.6+.096*d),w*1.12,h*.73)
        else ctx.bezierCurveTo(cx+size*(.63+.06*d),outY+flex,w*(.72+.18*d),h*(.82+.084*d),-size*.08,h*.869)
        ctx.stroke()
        if(i===7) {
            ctx.lineCap='round'
            const dash=size*.71
            ctx.setLineDash([.5,dash])
            ctx.lineDashOffset=-(a*.235%1)*(dash+.5)
            ctx.strokeStyle='#fffadd'
            ctx.lineWidth=3.4
            ctx.stroke()
            ctx.setLineDash([])
        }
    }
    ctx.globalAlpha=h<460?1-t:1
    swallow(ctx,bx,by,bird,a,bank,night)
    fourPoint(ctx,starX,starY,Math.max(7,size*(.052+.005*Math.sin(a*2))),'#ffca64')
    for(const m of motes) {
        const s=(m.u+a*m.rate)%1
        const x=w*s
        const y=h*(.764+.079*Math.sin(7*s-.92+a*.17)+m.v*.101+.04*Math.cos(m.phase+a*.52)-.15*t)
        const e=(.5+.5*Math.cos(a+m.phase))*Math.sin(Math.PI*s)
        ctx.globalAlpha=e*(1-t*.82)
        if (m.phase%6<.42) fourPoint(ctx,x,y,2+3*e,'#ffd47b')
        else{
            ctx.fillStyle=m.phase%2>1?'#b3fffa':'#ffefa2'
            ctx.beginPath()
            ctx.arc(x,y,.58+.98*e,0,6.3)
            ctx.fill()
        }
    }
    ctx.restore()
}
document.addEventListener('pointermove',e=>{
    if (e.pointerType==='touch') return
    aimX=e.clientX/w*2-1
    aimY=e.clientY/h*2-1
},{passive:true})
document.addEventListener('pointerleave',()=>{aimX=aimY=0})
const refreshView=site.scene(vista,camera,true)
sizeView()
new ResizeObserver(sizeView).observe(vista)
document.addEventListener('lightchange',sizeView)
document.addEventListener('motionchange',sizeView)
camera(0,0,true,site.isStill())

for (const work of document.querySelectorAll('.work')) {
    site.scene(work,(time,dt,dirty,still)=>{
        const bounds=work.getBoundingClientRect()
        const distance=(bounds.top*2+bounds.height-innerHeight)/(innerHeight+bounds.height)
        work.style.setProperty('--travel',still?0:distance.toFixed(4))
    })
}
