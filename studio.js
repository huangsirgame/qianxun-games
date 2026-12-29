const vista=document.querySelector('.panorama')
const planes=[...vista.querySelectorAll('canvas:not(#flight)')]
const flight=document.querySelector('#flight')
const signature=document.querySelector('.signature')
const about=document.querySelector('.statement')
const cue=document.querySelector('.descend')
let w,h,night,flow
function sizeView() {
    const width=vista.clientWidth,height=vista.clientHeight
    const dark=document.documentElement.classList.contains('night')
    if (width===w&&height===h&&night===dark) return
    w=width
    h=height
    night=dark
    const density=Math.min(2,devicePixelRatio,Math.sqrt(2450000/(w*h)))
    for (const layer of [...planes,flight]) {
        layer.width=Math.round(w*density)
        layer.height=Math.round(h*density)
        layer.getContext('2d').setTransform(density,0,0,density,0,0)
    }
    flow=drawCurrent(planes,w,h,night)
    refreshView()
}

const ctx=flight.getContext('2d')
const portrait=matchMedia('(max-aspect-ratio:1/1)')
const pointer={x:0,y:0}
let aimX=0,aimY=0
let scroll=0
const motes=Array.from({length:130},(_,i)=>({u:(i*.6180339)%1,v:Math.sin(i*1.9),phase:i*.71,rate:.027+.017*Math.sin(i)}))
function camera(time,dt,dirty,still) {
    if (dirty) scroll=site.clamp(scrollY/document.getElementById('home').offsetHeight)
    const t=scroll*scroll*(3-2*scroll)
    const ease=1-Math.exp(-dt*4)
    const small=portrait.matches
    const unit=Math.min(w,h*1.58)
    const a=time
    flow(a)
    pointer.x=still?0:pointer.x+(aimX-pointer.x)*ease
    pointer.y=still?0:pointer.y+(aimY-pointer.y)*ease
    planes.forEach((canvas,i)=>{
        const dx=pointer.x*(i*10+5)
        const dy=pointer.y*(i*7+3)
        canvas.style.transform='translate3d('+dx+'px,'+(dy+(still?0:i*-.13*h*t))+'px,0) scale('+(1.1+(still?0:(.06+.38*i)*t))+')'
    })
    vista.style.setProperty('--deep',site.clamp((t-.17)*1.41))
    signature.style.opacity=site.clamp(1-scroll*2.18)
    signature.style.transform='translate(-50%,-50%) scale('+(1+(still?0:t*.63))+')'
    cue.style.opacity=site.clamp(1-scroll*4)
    about.style.opacity=site.clamp((scroll-.31)*2.1)
    ctx.clearRect(0,0,w,h)
    ctx.save()
    const bird=(small?Math.min(w*.348,h*.248):unit*.189)*(1-t*.58)
    const bx=w*(.5+(small?.126:.244)*(1-t))+pointer.x*Math.min(18,.012*w)+Math.sin(a*.58)*unit*.009
    const by=h*((small?.223:.303)*(1-t)+.219*t)+pointer.y*Math.min(12,.012*h)+Math.cos(a*.92)*unit*.008
    const starX=bx+bird*.366+pointer.x*9
    const starY=by-bird*.385+Math.sin(a*.8)*5
    const bank=-.11+Math.sin(a*.56)*.089-.58*Math.sin(t*Math.PI)
    const joinX=bx+bird*(-.486*Math.cos(bank)-.294*Math.sin(bank))
    const joinY=by+bird*(-.486*Math.sin(bank)+.294*Math.cos(bank))
    const cx=w*.5,cy=h*(small?.45:.44)
    const radius=Math.min(h*.329,w*.29)
    const f=1-site.clamp(t*1.8)
    ctx.globalAlpha=f
    const arc=ctx.createLinearGradient(cx-radius,cy-radius,cx,cy+radius)
    arc.addColorStop(0,'#fff8d4cc')
    arc.addColorStop(.5,'#dfffe888')
    arc.addColorStop(1,'#69dce000')
    ctx.save()
    ctx.translate(cx,cy)
    ctx.rotate(-.41)
    ctx.beginPath()
    ctx.ellipse(0,0,radius*1.12,radius,0,2.87,5.69)
    ctx.ellipse(radius*.012,radius*.015,radius*1.116,radius*.992,0,5.685,2.88,true)
    ctx.closePath()
    ctx.restore()
    ctx.fillStyle=arc
    ctx.globalAlpha=f*.56
    ctx.fill()
    ctx.globalAlpha=f
    ctx.strokeStyle=arc
    ctx.lineWidth=.86
    ctx.beginPath()
    ctx.ellipse(cx,cy,radius*1.12,radius,-.41,2.87,5.69)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(cx,cy,radius*1.149,radius*1.039,-.42,3.33,5.29)
    ctx.setLineDash([1,7])
    ctx.stroke()
    ctx.setLineDash([])
    // A comet glides along the inner crescent.
    const phase=(a*.07)%1
    const angle=2.41+phase*2.29
    ctx.save()
    ctx.translate(cx,cy)
    ctx.rotate(-.41)
    ctx.globalAlpha*=Math.sin(phase*Math.PI)
    fourPoint(ctx,Math.cos(angle+.45)*radius*1.12,Math.sin(angle+.45)*radius,4.7,'#ffcf7f')
    ctx.restore()
    ctx.globalAlpha=1
    const length=unit*(small?.48:.234)
    const inlet=small?w*.116:w*.686
    const away=small?w*.084:w*.76
    const mid=joinY+h*(small?.121:.118)
    const trail=ctx.createLinearGradient(joinX,joinY,joinX,joinY+h*.44)
    trail.addColorStop(0,'#ffffe3')
    trail.addColorStop(.23,'#ffedbd83')
    trail.addColorStop(.59,'#78fffc65')
    trail.addColorStop(1,'#71fdff00')
    const current=1-site.clamp(t*1.26)
    for(let i=0;current>0 && i<14;i++){
        const d=(i-7)/7
        ctx.strokeStyle=trail
        ctx.lineWidth=i===5?1.5:.51
        ctx.globalAlpha=(i===5?.9:.28)*current
        ctx.beginPath()
        ctx.moveTo(joinX,joinY)
        const flex=.01*Math.sin(a*.65+i*.21)
        const bend=w*(d*.024+flex)
        ctx.bezierCurveTo(joinX-length*.21,joinY+bird*.081,inlet+bend,mid-h*(small?.056:.048),away+bend,mid)
        ctx.bezierCurveTo(away+(small?-.056:.14)*w+bend,mid+h*(small?.098:.09),w*(small?.074:.53),mid+h*(.186+d*.094+flex),w*(small?.31:.26),mid+h*.226)
        ctx.stroke()
        // The sparks follow the same two curves that leave the lower tail.
        if(i===5) {
            const dash=unit*(small?.91:.79)
            ctx.lineCap='round'
            ctx.setLineDash([.5,dash])
            ctx.lineDashOffset=-(a*.24%1)*dash
            ctx.globalAlpha=current*.84
            ctx.strokeStyle='#fffadd'
            ctx.shadowBlur=12
            ctx.shadowColor='#ffb543'
            ctx.lineWidth=3
            ctx.stroke()
            ctx.shadowBlur=0
            ctx.setLineDash([])
        }
    }
    ctx.globalAlpha=1
    swallow(ctx,bx,by,bird,a,bank,night)
    fourPoint(ctx,starX,starY,Math.max(9,bird*(.065+.011*Math.sin(a*2))),'#ffca64')
    for(const m of motes) {
        const s=(m.u+a*m.rate)%1
        const x=w*s
        const y=h*(.699+.092*Math.sin(7*s-.92+a*.17)+m.v*.101+.04*Math.cos(m.phase+a*.52)-.15*t)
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
camera(0,0,true,site.isStill())

for (const work of document.querySelectorAll('.work')) {
    site.scene(work,(time,dt,dirty,still)=>{
        const bounds=work.getBoundingClientRect()
        const distance=(bounds.top*2+bounds.height-innerHeight)/(innerHeight+bounds.height)
        work.style.setProperty('--travel',still?0:distance.toFixed(4))
    })
}
