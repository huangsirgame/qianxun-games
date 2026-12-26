// In the demonstration the actor's shoulders are near (200,150), feet near (200,252).
// A burst lasts less than one attack, and never draws over the development capture.
const strikes = (() => {
    const ctx = document.querySelector('canvas.strike').getContext('2d')
    let request
    function clear() {
        cancelAnimationFrame(request)
        if (ctx) ctx.clearRect(0,0,800,600)
    }
    function line(path,width,color) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(new Path2D(path))
    }
    function glow(x,y,size,color) {
        const light = ctx.createRadialGradient(x,y,0,x,y,size)
        light.addColorStop(0,'#fffde0')
        light.addColorStop(.22,color)
        light.addColorStop(1,color+'00')
        ctx.fillStyle = light
        ctx.fillRect(x-size,y-size,2*size,2*size)
    }
    function ring(x,y,r,tilt,width) {
        ctx.beginPath()
        ctx.ellipse(x,y,r*.54,r,tilt,0,2*Math.PI)
        ctx.lineWidth = width
        ctx.strokeStyle = '#fffadd'
        ctx.stroke()
    }
    function arrows(move,beat,t) {
        const high = move===2
        const fan = high ? 5 : beat===2 ? 3 : 1
        const reach = 40+88*t
        ctx.translate(257,high ? 149 : beat===0 ? 156:159)
        if (high) ctx.rotate(.41)
        for (let i=0;i<fan;i++) {
            ctx.save()
            ctx.rotate((i-(fan-1)/2)*.26)
            const shaft = ctx.createLinearGradient(-12,0,reach,0)
            shaft.addColorStop(0,'#ff7e3800')
            shaft.addColorStop(.5,'#ffb647')
            shaft.addColorStop(1,'#fffde2')
            ctx.fillStyle = shaft
            ctx.beginPath()
            ctx.moveTo(-12,0)
            ctx.lineTo(reach-18,move===1 ? -4 : -1.6)
            ctx.lineTo(reach-22,-6)
            ctx.lineTo(reach,0)
            ctx.lineTo(reach-22,6)
            ctx.lineTo(reach-18,move===1 ? 4 : 1.6)
            ctx.fill()
            ctx.restore()
        }
        if (move===1) ring(10+34*t,0,13+25*t,0,2)
    }
    function thunder(move,beat,t) {
        const storm = move===2 || beat===2
        const x = storm ? 320 : (move===1 ? 268:beat===0 ? 294:270)+57*t
        const y = storm ? 221 : move===1 ? 144 : beat===0 ? 176:208-38*t
        const r = move===1 ? 28 : 16
        if (storm) {
            ctx.save()
            ctx.translate(x,y)
            ctx.scale(1,.74+.26*t)
            line('M12 -196L-17 -116L7 -125L-25 -54L-4 -65L0 0',7,'#44dcff')
            line('M12 -196L-17 -116L7 -125L-25 -54L-4 -65L0 0',2.6,'#ffffff')
            line('M-3 -153L22 -121L15 -116L54 -68M-12 -83L-59 -59L-50 -44L-85 -12',1.8,'#cfffff')
            ctx.restore()
        }
        glow(x,y,r*1.75,'#53deff')
        ctx.translate(x,y)
        ctx.rotate(t*3)
        for (let i=0;i<3;i++) {
            ctx.rotate(2.094)
            ctx.beginPath()
            ctx.moveTo(-r*.8,-r*.7)
            ctx.lineTo(0,-r*1.3)
            ctx.lineTo(-r*.18,-r)
            ctx.lineTo(r*.9,-r*.52)
            ctx.strokeStyle='#e3ffff'
            ctx.lineWidth=1.7
            ctx.stroke()
        }
    }
    function blade(move,beat,t) {
        ctx.translate(216,174)
        if (move===0 && beat===2) {
            ctx.scale(.68+.32*t,1)
            line('M65 0Q102 -5 180 0Q105 6 65 0',4.5,'#ff9430')
            line('M65 0L180 0',2,'#fff9bd')
            return
        }
        const rising = move===2
        const chop = move===1 || beat===1
        ctx.rotate((1-t)*(rising ? .51:-.36))
        ctx.scale(.78+t*.22,.78+t*.22)
        const arc = rising ? 'M-12 71Q139 92 115 -132Q115 70 -12 71' :
            chop ? 'M-35 -122C69 -157 183 -77 142 75C152 -61 78 -137 -35 -122' :
            'M-10 45C68 64 210 -12 126 -75C234 -14 86 84 -10 45'
        ctx.fillStyle='#ff932f'
        ctx.fill(new Path2D(arc))
        line(arc,1.6,'#fffad6')
    }
    function fist(move,beat,t) {
        const heavy = move===2
        const y = move===1 ? 143 : [165,150,149][beat]
        ctx.translate(heavy ? 191:(beat===2 ? 245:263)+25*t,heavy ? 245:y)
        if (heavy) {
            ctx.rotate(Math.PI/2)
            ctx.scale(.38,1.4)
        }
        const r = (move===0 ? 31:52)*t+14
        ring(0,0,r,0,3)
        ring(0,0,r*1.33,0,1.2)
        glow(0,0,32,'#70cfff')
        for (let i=0;i<8;i++) {
            ctx.rotate(Math.PI/4)
            ctx.fillStyle = '#b8f4ff'
            ctx.fill(new Path2D('M24 0L55 -3L82 0L55 1.5Z'))
        }
    }
    const moves = [arrows,thunder,blade,fist]
    const hues = ['#ffc257','#4dccff','#ff7e29','#73cfff']
    function play(school,move,beat) {
        if (!ctx || site.isStill()) return
        clear()
        const start = performance.now()
        function paint(now) {
            ctx.clearRect(0,0,800,600)
            const elapsed = Math.max(0,now-start)/425
            if (elapsed>=1 || site.isStill() || document.hidden) return
            const t = 1-(1-elapsed)**2
            ctx.save()
            ctx.scale(2,2)
            ctx.globalAlpha = Math.min(1,(1-elapsed)*1.4)
            ctx.globalCompositeOperation = 'lighter'
            ctx.shadowColor = hues[school]
            ctx.shadowBlur = 14
            ctx.save()
            moves[school](move,beat,t)
            ctx.restore()
            const floor = school===3 && move===2
            const storm = school===1 && (move===2 || beat===2)
            const cx = floor ? 191 : storm ? 320 : 276
            const cy = floor ? 245 : storm ? 221 : school===2 ? 174:157
            ctx.shadowBlur = 6
            for (let i=0;i<16;i++) {
                const angle = floor ? -i*.21 : i*2.4
                const travel = 12+(38+i%5*11)*t
                const x = cx+Math.cos(angle)*travel
                const y = cy+Math.sin(angle)*travel+elapsed*elapsed*26
                ctx.fillStyle = i%3===1 ? '#fff8d5':hues[school]
                ctx.fillRect(x,y,(1-t)*5+1,i%2+1)
            }
            ctx.restore()
            request = requestAnimationFrame(paint)
        }
        paint(start)
    }
    return {play,clear}
})()
