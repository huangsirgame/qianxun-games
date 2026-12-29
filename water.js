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

// Each triplet is the centreline, plus local half-width in the transverse
// direction. The two edges trade places at a fold in the fabric.
function silk(ctx,w,h,path,palette,weight,seed) {
    const grad=ctx.createLinearGradient(0,0,w,0)
    palette.forEach((color,i)=>grad.addColorStop(i/(palette.length-1),color))
    const u=Math.min(w/1500,h/870)
    const n=path.length
    const pts=new Float32Array(n*2)
    function strand(t,k) {
        ctx.beginPath()
        for (let j=0;j<n;j++) {
            const [x,y,dx,dy]=path[j]
            const v=t*(1+.1*Math.sin(k+j+seed))+.09*Math.sin(j*2.8+t*4+seed)
            pts[j*2]=(x+v*dx)*w
            pts[j*2+1]=(y+v*dy)*h
        }
        ctx.moveTo(pts[0],pts[1])
        for (let j=0;j<n*2-2;j+=2) {
            const a=j>0?j-2:0
            const b=Math.min(n*2-2,j+4)
            ctx.bezierCurveTo(pts[j]+(pts[j+2]-pts[a])*.17,pts[j+1]+(pts[j+3]-pts[a+1])*.17,
                pts[j+2]-(pts[b]-pts[j])*.17,pts[j+3]-(pts[b+1]-pts[j+1])*.17,pts[j+2],pts[j+3])
        }
    }
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.strokeStyle=grad
    for(let i=0;i<220;i++) {
        const t=(i/219)*2-1
        const thread=i%11===0
        const q=.03+Math.pow(Math.abs(t),4)*.033+.45*Math.exp(-18*Math.abs(t+.45))+.032*Math.sin(i*.1)**2
        ctx.lineWidth=thread?.7*Math.max(u,.75):Math.max(.9,2.6*u)
        ctx.globalAlpha=weight*(thread?.34:q)
        strand(t,i*.004)
        ctx.stroke()
    }
    for(let i=0;i<9;i++) {
        const t=(i%2===0 ? 1:-1)*(.43+.097*i)
        ctx.lineWidth=Math.max(.4,u*(i===1?1.34:.69))
        ctx.globalAlpha=weight*(i===1?.95:.51)
        strand(t,i*1.26)
        ctx.stroke()
    }
    ctx.restore()
}
function drawCurrent(planes,w,h,night) {
    const [sky,far,near]=planes.map(layer=>layer.getContext('2d'))
    skyPainter(sky,w,h,night)
    const cyan=night?['#4465e9','#5ca6ff','#e288cd','#ffc386','#655eff']:['#47a9c6','#62f2d6','#75cdcf','#ffe398','#4abdc3']
    const fine=night?['#5266cf','#6abaf5','#9c83fc','#fc94c7','#ffc875']:['#89e7f7','#43cab8','#b4e4c0','#3ad1cc','#83efee']
    const gold=night?['#956ae1','#f277bb','#ffffa7','#ffa876','#cdc9ff']:['#20aabc','#ffcf80','#ffebc7','#fff4ba','#5ad4d7']
    // A second, distant current passes through the same point as the swallow.
    silk(far,w,h,[[-.12,.21,0,.24],[.04,.34,.03,.166],[.15,.518,-.014,-.008],[.235,.674,-.025,-.082],[.398,.792,.09,-.11],[.54,.739,.012,-.06],[.74,.58,-.023,.047],[.907,.52,.05,.115],[1.2,.18,.02,-.06]],fine,.27,1)
    silk(far,w,h,[[-.1,.9,.1,.1],[.095,.65,0,.04],[.188,.62,-.013,-.014],[.352,.727,.038,.039],[.512,.737,0,.066],[.777,.49,-.075,-.052],[.92,.24,-.042,.136],[1.17,.07,-.11,-.13]],gold,.135,4)
    silk(near,w,h,[[-.1,.54,.08,.168],[.082,.585,-.025,.083],[.202,.728,-.019,-.039],[.39,.822,.014,-.081],[.586,.717,.064,.116],[.75,.65,-.006,-.022],[.87,.672,.06,-.083],[1.096,.82,.035,-.2]],cyan,.45,2)
    silk(near,w,h,[[-.13,1.1,.12,.048],[.146,.811,.016,-.038],[.38,.754,-.044,.054],[.563,.753,.03,.019],[.687,.817,.04,.086],[.86,.84,.015,-.038],[1.1,.558,0,-.136]],fine,.29,1.84)
    silk(near,w,h,[[-.18,.415,.02,.083],[.14,.69,.028,-.057],[.34,.813,-.027,.045],[.59,.704,.04,.005],[.74,.655,.0,-.028],[.92,.768,-.02,.036],[1.07,.93,-.02,.049]],gold,.12,5.7)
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
