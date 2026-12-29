// Local to a scene so long pauses and off-screen sections cost no frames.
for (const canvas of document.querySelectorAll('canvas.weather')) {
    const ctx = canvas.getContext('2d')
    const snowing = !!canvas.closest('.snow-work,.snowball,.winter')
    const peach = !!canvas.closest('.spring')
    const lanterns = canvas.dataset.kind==='fire'
    const colors = peach ? ['#ffc2c1','#ff8a97','#fff1e8'] : ['#d75926','#fb7b2a','#f7ad54']
    const flakes = Array.from({length:100},(_,i)=>({
        u:(i*.61803)%1, v:(i*.2487)%1, k:.1+(i*.364)%1,
        speed:.019+.013*Math.cos(i*1.731), phase:i*1.412
    }))
    let w,h
    function draw(time,dt,dirty,still) {
        if (dirty && (w!==canvas.clientWidth || h!==canvas.clientHeight)) {
            w=canvas.clientWidth
            h=canvas.clientHeight
            const density = Math.min(devicePixelRatio,1.5,Math.sqrt(1800000/(w*h)))
            canvas.width=Math.round(w*density)
            canvas.height=Math.round(h*density)
            ctx.setTransform(density,0,0,density,0,0)
        }
        ctx.clearRect(0,0,w,h)
        if (still || !w || !h) return
        const total=Math.min(flakes.length,Math.ceil((w+h)/(snowing?21:50)))
        for(let i=0;i<total;i++){
            const flake=flakes[i]
            const spin=time*(.34+flake.k)+flake.phase
            const a=(flake.u+Math.sin(spin*.41)*.032+time*.006)%1
            const b=(flake.v+time*flake.speed)%1
            const x=a*w
            const y=(lanterns?1-b:b)*h
            const size=flake.k*(snowing?3:lanterns?2.3:8)
            ctx.globalAlpha=Math.sin(Math.PI*b)*(.43+.53*flake.k)*Math.min(1,Math.max(0,a*10))
            ctx.beginPath()
            if (snowing || lanterns) {
                ctx.fillStyle=lanterns?'#ffe690':'#fffaf2'
                ctx.arc(x,y,size+.26,0,Math.PI*2)
            } else {
                ctx.save()
                ctx.translate(x,y)
                ctx.rotate(spin)
                ctx.scale(size,size*Math.cos(spin*1.13))
                ctx.fillStyle=colors[i%3]
                ctx.moveTo(-1,0)
                ctx.quadraticCurveTo(.04,-.88,1,0)
                ctx.quadraticCurveTo(.2,.86,-1,0)
                ctx.fill()
                ctx.restore()
                continue
            }
            ctx.fill()
        }
    }
    site.scene(canvas,draw,true)
}
