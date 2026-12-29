// The swallow is constructed on the 1200-unit grid of the studio mark.
// A sheet of fibres follows each tail tip out to the edges of the viewport.
function skyPainter(ctx,w,h,night) {
    const u=Math.min(w/1500,h/850)
    let seed=85377
    const random=()=>{
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        return seed/4294967296
    }
    const choice=(a,b)=>night?b:a
    function glow(x,y,rx,ry,color) {
        ctx.save()
        ctx.translate(x*w,y*h)
        ctx.scale(rx*w,ry*h)
        const grad=ctx.createRadialGradient(0,0,0,0,0,1)
        grad.addColorStop(0,color)
        grad.addColorStop(.64,color.slice(0,7)+'24')
        grad.addColorStop(1,color.slice(0,7)+'00')
        ctx.fillStyle=grad
        ctx.fillRect(-1,-1,2,2)
        ctx.restore()
    }
    const upright=w<=h
    const x=upright?.56:.76
    const y=upright?.26:.33
    glow(x,y,.43,.57,choice('#8ce1ce9b','#938af098'))
    glow(x+.15,y-.18,.38,.43,choice('#ffe2a474','#e3a69562'))
    glow(.19,.8,.54,.45,choice('#05759a85','#395ac696'))
    ctx.save()
    ctx.globalCompositeOperation='screen'
    const count=Math.min(960,Math.ceil(w*h/1100))
    for (let i=0;i<count;i++){
        const x=random()*w,y=random()*h
        const size=(.18+random()**5*1.24)*Math.max(.7,u)
        ctx.globalAlpha=(.06+.72*random()**3)*(night?1:.68)
        ctx.fillStyle=random()>.43?'#ffe2a0':'#b8fffa'
        ctx.beginPath()
        ctx.arc(x,y,size,0,6.29)
        ctx.fill()
    }
    ctx.restore()
}

// Travelling waves share a 24 s period. The small ripples run faster than
// their crests. Each ribbon rolls around its own centreline.
function drawCurrent(planes,w,h,night) {
    const [sky,far,near]=planes.map(layer=>layer.getContext('2d'))
    sky.clearRect(0,0,w,h)
    skyPainter(sky,w,h,night)
    const cyan=night?['#3e79fc','#39acfd','#9e93fc','#ffbab9','#8397ff']:['#0fc1c0','#83d2d4','#90f1d2','#ffe6a8','#8de3d8']
    const fine=night?['#849afc','#a98eff','#b79bff','#fea4a0','#ffc875']:['#bff2ff','#5cc3b5','#d2f0bc','#b1e4de','#86ecff']
    const gold=night?['#b3a6fd','#ffbfd7','#fff4af','#ffb78c','#f3a4d2']:['#92c7cd','#ffe194','#ffebc7','#fff4ba','#61e2de']
    const tau=Math.PI*2
    const scale=Math.max(.78,Math.min(w/1400,h/820))
    const tall=Math.min(1,w/h)
    const points=16
    const step=w/(points-3)
    const y=new Float32Array(points)
    const span=new Float32Array(points)
    const line=new Float32Array(points)
    function ribbon(ctx,palette,weight,seed,rate,waves,depth,bend,strands) {
        const ink=ctx.createLinearGradient(0,0,w,0)
        palette.forEach((color,i)=>ink.addColorStop(i/(palette.length-1),color))
        const edge=ctx.createLinearGradient(0,h*.36,0,h)
        edge.addColorStop(0,night?'#bb9dff':'#77f4dd')
        edge.addColorStop(1,'#0665be00')
        return phase=>{
            for(let j=0;j<points;j++){
                const x=(j-1)/(points-3)
                const wave=x*tau*waves*(.68+.32*tall)-rate*phase
                const shore=4*(x-.5)**2
                const ripple=Math.sin(wave*2-phase+seed)
                y[j]=h*(.792-bend*shore+(.5+.5*tall)*depth*(Math.sin(wave+seed)+.15*ripple))
                span[j]=h*(.063+.028*shore)*Math.sin(x*6.4-phase*2+seed+.34*ripple)
            }
            for(let i=0;i<=strands;i++){
                const d=i*2/strands-1
                for(let j=0;j<points;j++) line[j]=y[j]+span[j]*(d+.08*Math.sin(j*.67+d*3+seed-phase*2))
                ctx.beginPath()
                ctx.moveTo(0,line[1])
                for(let j=1;j<points-2;j++){
                    ctx.bezierCurveTo((j-2/3)*step,line[j]+(line[j+1]-line[j-1])/6,
                        (j-1/3)*step,line[j+1]-(line[j+2]-line[j])/6,j*step,line[j+1])
                }
                const core=i===strands/2
                ctx.strokeStyle=ink
                ctx.globalAlpha=weight*(core?.92:(i%5===0?.39:.096))
                ctx.lineWidth=scale*(core?1.38:.74)
                ctx.stroke()
                if (core) {
                    ctx.lineWidth=scale*6
                    ctx.globalAlpha=weight*.13
                    ctx.stroke()
                    ctx.lineWidth=scale*19
                    ctx.globalAlpha=weight*.034
                    ctx.stroke()
                    ctx.lineTo(w,h)
                    ctx.lineTo(0,h)
                    ctx.fillStyle=edge
                    ctx.globalAlpha=.29*weight
                    ctx.fill()
                }
            }
        }
    }
    const strands=w<820?10:16
    const streams=[
        ribbon(far,fine,.54,.75,1,.87,.125,.28,10),
        ribbon(far,gold,.42,2.46,1,.84,.114,.24,10),
        ribbon(near,cyan,.97,-1.4,2,.97,.084,.11,strands),
        ribbon(near,fine,.47,2.8,2,1.19,.094,.012,strands),
        ribbon(near,gold,.32,1.14,1,1.32,.062,.09,10)
    ]
    far.globalCompositeOperation=near.globalCompositeOperation='lighter'
    return time=>{
        far.clearRect(0,0,w,h)
        near.clearRect(0,0,w,h)
        const phase=tau*(time%24)/24
        for (const flow of streams) flow(phase)
    }
}
function fourPoint(ctx,x,y,r,light) {
    ctx.save()
    ctx.translate(x,y)
    const shine=ctx.createRadialGradient(0,0,0,0,0,r*4.5)
    shine.addColorStop(0,'#fffcdc')
    shine.addColorStop(.16,light+'8d')
    shine.addColorStop(.44,light+'30')
    shine.addColorStop(1,light+'00')
    ctx.fillStyle=shine
    ctx.fillRect(-r*5,-r*5,r*10,r*10)
    ctx.fillStyle='#ffffe3'
    ctx.beginPath()
    ctx.moveTo(0,-r*1.38)
    ctx.bezierCurveTo(r*.06,-r*.35,r*.23,-r*.17,r,0)
    ctx.bezierCurveTo(r*.23,r*.17,r*.06,r*.35,0,r*1.38)
    ctx.bezierCurveTo(-r*.06,r*.35,-r*.23,r*.17,-r,0)
    ctx.bezierCurveTo(-r*.23,-r*.17,-r*.06,-r*.35,0,-r*1.38)
    ctx.fill()
    ctx.restore()
}

// The upper wing reaches forward on the downstroke. The nearer wing banks
// towards the viewer. Their roots stay joined to the logo's forked tail.
function swallow(ctx,x,y,size,time,bank,night) {
    const swing=Math.cos(time*1.87)*(.43+.25*Math.sin(time*1.16))
    const wing=342+130*swing
    const tip=856-110*swing
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(bank)
    ctx.scale(size/704,size/704)
    ctx.translate(-721,-600)
    function shell(path,colors,x,y,u,v) {
        const g=ctx.createLinearGradient(x,y,u,v)
        colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
        ctx.fillStyle=g
        ctx.fill(new Path2D(path))
    }
    const milk='#fff9d9'
    const pearl='#ffffef'
    const jade=night?'#85b8ff':'#55dcd1'
    const honey='#ffcf79'
    const high='M505 '+wing+'C546 '+(wing+115)+' 701 489 756 503Q782 509 794 520L786 531Q809 521 825 501C854 466 893 448 929 459L961 455C912 480 919 516 876 571'
    const low='C958 580 1053 '+(tip-111)+' 1018 '+tip+'C1005 '+(tip-114)+' 865 686 779 685Q800 667 810 651'
    const tail='C687 739 474 752 367 813C448 755 551 745 646 677C569 707 424 681 314 760C435 649 612 704 724 599Q696 610 668 601Q683 596 694 587C580 574 490 '+(wing+96)+' 505 '+wing+'Z'
    ctx.shadowColor='#ffeda568'
    ctx.shadowBlur=Math.min(27,size*.15)
    shell(high+low+tail,[pearl,milk,pearl,'#f8fff8',jade],720,wing,678,tip)
    ctx.shadowBlur=0
    shell('M505 '+wing+'Q604 559 762 561C596 588 521 '+(wing+149)+' 505 '+wing+'Z',[honey,pearl,jade],540,wing,675,599)
    shell('M836 629C917 618 1021 '+(tip-138)+' 1018 '+tip+'Q965 '+(tip-141)+' 836 629Z',[jade,'#fff6d9',honey],861,620,1018,tip)
    ctx.restore()
}
