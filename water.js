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
    glow(.64,.28,.54,.72,choice('#5ebeb9ac','#957fd990'))
    glow(.85,.02,.35,.72,choice('#f5d29550','#fa87814b'))
    glow(.12,.86,.46,.46,choice('#035d798a','#385bb090'))
    ctx.save()
    ctx.globalCompositeOperation='screen'
    for (let i=0;i<1400;i++){
        const x=random()*w,y=random()*h
        const size=(.18+random()**5*1.24)*Math.max(.7,u)
        ctx.globalAlpha=(.04+.62*random()**3)*(night?1:.8)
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
    skyPainter(sky,w,h,night)
    const cyan=night?['#4465e9','#5ca6ff','#e288cd','#ffc386','#655eff']:['#47a9c6','#62f2d6','#75cdcf','#ffe398','#4abdc3']
    const fine=night?['#5266cf','#6abaf5','#9c83fc','#fc94c7','#ffc875']:['#89e7f7','#43cab8','#b4e4c0','#3ad1cc','#83efee']
    const gold=night?['#956ae1','#f277bb','#ffffa7','#ffa876','#cdc9ff']:['#20aabc','#ffcf80','#ffebc7','#fff4ba','#5ad4d7']
    const tau=Math.PI*2
    const scale=Math.max(.78,Math.min(w/1400,h/820))
    const tall=Math.min(1,w/h)
    const points=18
    const step=w/(points-3)
    const y=new Float32Array(points)
    const span=new Float32Array(points)
    const line=new Float32Array(points)
    function ribbon(ctx,palette,weight,seed,rate,waves,depth,bend) {
        const ink=ctx.createLinearGradient(0,0,w,0)
        palette.forEach((color,i)=>ink.addColorStop(i/(palette.length-1),color))
        return phase=>{
            ctx.strokeStyle=ink
            const turn=rate*phase-seed
            for(let j=0;j<points;j++){
                const x=(j-1)/(points-3)
                const wave=x*tau*waves*(.55+.45*tall)-turn
                const coast=(x-.5)**2*4
                const warp=Math.sin(wave*1.85-.15*turn-phase+seed)
                const lift=.749-bend*coast*(1.09-.14*tall)
                y[j]=h*(lift+(.33+.67*tall)*depth*(.83*Math.sin(wave)+.3*warp+.17*Math.cos(x*7.7-phase+seed)))
                span[j]=h*(.62+.38*tall)*(.069+.036*coast)*Math.sin(x*15-3*phase+seed+.33*warp)
            }
            for(let i=0;i<41;i++) {
                const d=(i-20)/20
                const filament=i%8===0
                for(let j=0;j<points;j++){
                    line[j]=y[j]+span[j]*(d+.12*Math.sin(j*.67+d*3+seed-phase*2))
                }
                ctx.beginPath()
                ctx.moveTo(0,line[1])
                for(let j=1;j<points-2;j++){
                    ctx.bezierCurveTo((j-2/3)*step,line[j]+(line[j+1]-line[j-1])/6,
                        (j-1/3)*step,line[j+1]-(line[j+2]-line[j])/6,j*step,line[j+1])
                }
                const hot=Math.exp(-14*Math.abs(d+.42))
                ctx.globalAlpha=weight*(filament?.42:.043+hot*.52+Math.abs(d)*.009)
                ctx.lineWidth=scale*(filament?.91:3.3+hot*.85)
                ctx.stroke()
            }
        }
    }
    const streams=[
        ribbon(far,fine,.57,.25,2,1.18,.112,.48),
        ribbon(far,gold,.29,2.46,1,.90,.115,.29),
        ribbon(near,cyan,.98,-1.4,3,1.33,.078,.084),
        ribbon(near,fine,.66,2.8,2,1.28,.109,.02),
        ribbon(near,gold,.28,1.17,2,1.49,.068,.07)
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
    const swing=Math.cos(time*2.35)*(.47+.38*Math.sin(time*1.8))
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
    const jade=night?'#b7c6fc':'#87e4da'
    const honey='#ffe1a4'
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
