// Particle positions are in viewport units. Only draw the sections currently in view.
;(() => {
    const intro = document.getElementById('intro')
    const landscape = intro.querySelector('.landscape')
    const scroll = document.getElementById('seasons')
    const view = document.getElementById('painting')
    const lake = document.querySelector('.lake')
    const ripples = []
    setTimeout(() => document.documentElement.classList.remove('opening'),1400)
    const maple = new Path2D('M0 14 L-1 6 L-10 7 L-8 4 L-16 -3 L-10 -3 L-11 -9 L-5 -5 L-6 -13 L-3 -11 L0 -20 L3 -11 L6 -13 L5 -5 L11 -9 L10 -3 L16 -3 L8 4 L10 7 L1 6Z')
    const petal = new Path2D('M0 8Q-12 2 -5 -7L-1 -5L1 -9Q10 -3 0 8')
    const colours = [
        ['#ff92a0','#fff2e4','#f87692','#fbc0b9'],
        ['#75caac','#f9f5c8'],
        ['#df3a1f','#fa6027','#d43319','#ffab38'],
        ['#f2fbff','#ffffff']
    ]
    const points = Array.from({length:90},()=>({
        x:Math.random(), y:Math.random(), speed:.48+Math.random()*.7,
        phase:Math.random()*6.28, size:.25+Math.random()*.75
    }))
    const fields = new Map()
    let timer = 0
    let last = 0
    let clock = 0
    let mouse = 0
    let pan = 0
    let cameraDirty = true
    function resize(field) {
        if (!field.active || site.isStill()) {
            if (field.canvas.width!==1) field.canvas.width = field.canvas.height = 1
            field.w = field.h = 0
            return
        }
        const width = field.canvas.clientWidth
        const height = field.canvas.clientHeight
        const dpr = Math.min(1.5,devicePixelRatio,Math.sqrt(1500000/Math.max(1,width*height)))
        if (field.w===width && field.h===height && field.dpr===dpr) return
        field.canvas.width = Math.round(width*dpr)
        field.canvas.height = Math.round(height*dpr)
        field.ctx.setTransform(dpr,0,0,dpr,0,0)
        field.dpr = dpr
        field.w = width
        field.h = height
        cameraDirty = true
        if (field.area==='lake') {
            // Match the boat lamp in the 1672 × 941 painting after background-size: cover.
            const style = getComputedStyle(lake)
            const scale = Math.max(width/1672,height/941)
            const x = (width-1672*scale)*parseFloat(style.backgroundPositionX)/100+369*scale
            const y = (height-941*scale)*parseFloat(style.backgroundPositionY)/100+755*scale
            field.boat = {x,y,scale}
        }
    }
    function ripple(e) {
        if (site.isStill() || e.target.closest('a') || (e.type==='pointermove' && clock-ripples.at(-1)?.time<.26)) return
        const box = lake.getBoundingClientRect()
        const y = (e.clientY-box.top)/box.height
        if (y<.74) return
        ripples.push({x:(e.clientX-box.left)/box.width,y,time:clock})
        if (ripples.length>4) ripples.shift()
    }
    lake.addEventListener('pointermove',ripple,{passive:true})
    lake.addEventListener('pointerdown',ripple,{passive:true})
    function water(ctx,w,h,{x,y,scale}) {
        const radius = 25*scale
        const pulse = .62+.18*Math.sin(2.1*clock)+.09*Math.sin(7*clock)
        const light = ctx.createRadialGradient(x,y,0,x,y,radius)
        light.addColorStop(0,'#fffcd7')
        light.addColorStop(.32,'#ffae4f99')
        light.addColorStop(1,'#ff994100')
        ctx.globalAlpha = pulse
        ctx.fillStyle = light
        ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
        ctx.fillStyle = '#ffe298'
        for (let i=0;i<13;i++) {
            const phase = i*1.8+clock*3
            ctx.globalAlpha = pulse*(1-i/14)
            ctx.fillRect(x+scale*(Math.sin(phase)*3-5),y+scale*(40+i*5+Math.sin(phase)),(8+6*Math.cos(phase))*scale,1.2*scale)
        }
        ctx.strokeStyle = '#a9e7ff'
        for (const r of ripples) {
            const t = (clock-r.time)/1.5
            if (t>=1) continue
            ctx.globalAlpha = .55*(1-t)**2
            const rx = 7+Math.min(148,w*.17)*Math.sqrt(t)
            ctx.beginPath()
            ctx.ellipse(r.x*w,r.y*h,rx,rx*.21,0,0,Math.PI*2)
            ctx.stroke()
        }
    }
    function swallows(ctx,w,h,night) {
        const portrait = w<h*1.1
        const t = (clock%17)/12
        if (t>1) return
        const x = night ? 1.06-1.16*t : portrait ? 1.25*t-.12 : .39+.7*t
        const y = (night ? .26 : portrait ? .65:.32)-.07*t+.037*Math.cos(t*9)
        ctx.save()
        ctx.translate(w*x,h*y)
        ctx.scale(night ? -1:1,1)
        ctx.fillStyle = night ? '#ffdf94':'#143e47'
        ctx.globalAlpha = .78*Math.sin(Math.PI*t)
        for (let i=0;i<3;i++) {
            const wing = 6*Math.sin(13*clock+i)*(1+Math.sin(clock*2.7+i))*.5-3
            const size = Math.min(1.28,w/1650+.5)*(1-i*.19)
            ctx.save()
            ctx.translate(-i*33,i===1 ? -10:i*6)
            ctx.scale(size,size)
            ctx.beginPath()
            ctx.moveTo(-12,2)
            ctx.quadraticCurveTo(-4,-1,-9,wing)
            ctx.quadraticCurveTo(-3,wing*.85,1,-1)
            ctx.quadraticCurveTo(6,wing,13,wing-1)
            ctx.quadraticCurveTo(7,wing*.72,5,-1)
            ctx.lineTo(9,0)
            ctx.quadraticCurveTo(0,3,-7,1)
            ctx.lineTo(-11,5)
            ctx.lineTo(-9,2)
            ctx.fill()
            ctx.restore()
        }
        ctx.restore()
    }
    function paint({ctx,w,h,area,boat},moving) {
        const hero = area==='intro'
        const night = area==='lake'
        const type = hero ? 2 : Number(document.body.dataset.school)
        ctx.clearRect(0,0,w,h)
        if (cameraDirty && !night) {
            const top = (hero ? intro : scroll).getBoundingClientRect().top
            const depth = Math.max(hero ? 0:-1,Math.min(1,-top/h))
            if (hero) landscape.style.setProperty('--lift',(depth*7).toFixed(1)+'px')
            else view.style.setProperty('--rise',(depth*1.4).toFixed(2)+'%')
        }
        if (moving || cameraDirty) {
            if (hero) landscape.style.setProperty('--pan',(-pan*7).toFixed(1)+'px')
            else if (!night) view.style.setProperty('--drift',(-pan*1.25).toFixed(2)+'%')
        }
        if (night) water(ctx,w,h,boat)
        if (!hero) swallows(ctx,w,h,night)
        const count = Math.min(90,Math.floor(w/22)+24)
        for (let i=0;i<count;i++) {
            const p = points[i]
            const u = p.phase + clock*p.speed
            const shimmer = .5+.5*Math.sin(u*2)
            const drift = Math.sin(u*.85)
            if (night || (hero && i%3!==0)) {
                const water = night && i%2===0
                const x = w*(night ? p.x : .31+p.x*.65) + 13*drift
                const y = h*(water ? .71+p.y*.28 : night ? p.y*.49 : .5+p.y*.43) + 8*Math.cos(u)
                ctx.globalAlpha = (.15+.64*shimmer)*p.size
                ctx.fillStyle = water ? '#a9edff' : night ? '#d8f1ff' : '#ffcf6e'
                ctx.beginPath()
                ctx.ellipse(x,y,p.size*(water?10:2),p.size*(night ? .85:1.85),0,0,6.29)
                ctx.fill()
                continue
            }
            const rain = type===1
            const t = (p.y+clock*p.speed*(rain ? .44:.075))%1
            const x = w*(hero ? .53+p.x*.65-t*.21:p.x) + (rain ? -t*32 : drift*34) + pan*32*p.size
            const y = (h+68)*t-34
            ctx.globalAlpha = rain ? .26 : (.26+.62*p.size)*Math.sin(t*3.14159)
            ctx.fillStyle = colours[type][i%colours[type].length]
            if (rain) {
                ctx.fillStyle = '#408581'
                ctx.fillRect(x,y,1,6+p.size*15)
            } else if (type===3) {
                ctx.beginPath()
                ctx.arc(x,y,1+p.size*2.8,0,6.29)
                ctx.fill()
            } else {
                const size = (hero ? .7:.56)*p.size
                ctx.save()
                ctx.translate(x,y)
                ctx.rotate(u*.67+drift)
                ctx.scale(size*(.2+.8*Math.cos(u)),size)
                ctx.fill(type===2 ? maple : petal)
                ctx.restore()
            }
        }
    }
    function wake() {
        if (timer || site.isStill() || document.hidden) return
        for (const field of fields.values()) {
            if (!field.active) continue
            timer = requestAnimationFrame(tick)
            break
        }
    }
    function tick(now) {
        timer = 0
        if (site.isStill() || document.hidden) return
        if (now-last>=30) {
            const dt = Math.min(70,now-last)
            last = now
            clock += dt/1000
            const moving = mouse!==pan
            pan = Math.abs(mouse-pan)<.001 ? mouse : pan+(mouse-pan)*(1-Math.exp(-dt/180))
            for (const field of fields.values()) if (field.active && field.w && field.h) paint(field,moving)
            cameraDirty = false
        }
        wake()
    }
    const visibility = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const field = fields.get(entry.target)
            field.active = entry.isIntersecting
            resize(field)
        }
        wake()
    })
    const sizing = new ResizeObserver(entries => {
        for (const entry of entries) resize(fields.get(entry.target))
        wake()
    })
    for (const canvas of document.querySelectorAll('.weather')) {
        const ctx = canvas.getContext('2d')
        if (!ctx) continue
        fields.set(canvas,{canvas,ctx,area:canvas.parentElement.id||'lake',active:false})
        sizing.observe(canvas)
        visibility.observe(canvas)
    }
    addEventListener('scroll',()=>{ cameraDirty = true },{passive:true})
    document.addEventListener('pointermove',e => { mouse = e.clientX/innerWidth*2-1 },{passive:true})
    document.addEventListener('pointerleave',()=>{ mouse = 0 })
    document.addEventListener('visibilitychange',wake)
    document.addEventListener('motionchange',() => {
        if (site.isStill()) ripples.length = 0
        for (const field of fields.values()) resize(field)
        wake()
    })
})()
