// Resolve performance settings before the first layout.
const site = (() => {
    const root = document.documentElement
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    function isStill() { return root.classList.contains('still') }
    function performanceMode() {
        let light = reduce.matches || !!navigator.connection?.saveData
        try {
            const choice = sessionStorage.getItem('qx-performance')
            if (choice !== null) light = choice === 'true'
        } catch {} // Storage may be unavailable when opened as a local file.
        return light
    }
    function label(button, name) {
        button.title = name
        button.setAttribute('aria-label',name)
    }
    root.classList.toggle('still',performanceMode())
    root.classList.add('js')
    if (root.classList.contains('studio')) {
        let alarm
        function syncLight() {
            clearTimeout(alarm)
            const now = new Date()
            const hour = now.getHours()
            const night = hour < 6 || hour >= 18
            if (root.classList.toggle('night',night) !== lastNight) {
                lastNight = night
                document.dispatchEvent(new Event('lightchange'))
            }
            if (document.hidden) return
            const next = new Date(now)
            if (hour >= 18) next.setDate(next.getDate()+1)
            next.setHours(night ? 6 : 18,0,0,0)
            alarm = setTimeout(syncLight,Math.max(1000,next-now))
        }
        let lastNight
        syncLight()
        addEventListener('pageshow',syncLight)
        addEventListener('focus',syncLight)
        document.addEventListener('visibilitychange',syncLight)
    }

    // Decode the gallery and its CSS sprites before revealing the page.
    async function prepare() {
        const meter = document.getElementById('arrival')
        if (!meter || !root.classList.contains('arriving')) return
        const images = [...document.querySelectorAll('main img')]
        for (const sprite of document.querySelectorAll('link[rel=preload][as=image]')) {
            const image = new Image()
            image.src = sprite.href
            images.push(image)
        }
        // An unavailable illustration must not trap a visitor on the opening screen.
        const jobs = images.map(image => image.decode())
        jobs.push(document.fonts.ready)
        let done = 0
        function advance() {
            if (!root.classList.contains('arriving')) return
            // Allow time for active transfers without waiting forever on a dead request.
            clearTimeout(arrivalLimit)
            arrivalLimit = setTimeout(arrive,Math.min(14000,arrivalDeadline-performance.now()))
            const value = Math.floor(++done/jobs.length*100)
            meter.setAttribute('aria-valuenow',value)
            meter.style.setProperty('--filled',value+'%')
        }
        await Promise.all(jobs.map(job => job.then(advance,advance)))
        if (root.classList.contains('arriving')) arrive()
    }

    // Anchor links should land before the deferred illustration scripts finish.
    const entry = location.hash
    if (entry) root.classList.add('locating')
    document.addEventListener('DOMContentLoaded',() => {
        prepare()
        for (const img of document.querySelectorAll('.motto img')) {
            const reveal = () => img.parentElement.classList.add('illustrated')
            if (img.complete && img.naturalWidth) reveal()
            else img.addEventListener('load',reveal,{once:true})
        }
        const header = document.querySelector('header')
        const menu = document.querySelector('#menu')
        const motion = document.querySelector('#motion')
        const destinations = [...header.querySelectorAll('nav a[href^="#"]')].map(link => ({
            link, section:document.getElementById(link.hash.slice(1))
        }))
        const progress = document.createElement('div')
        progress.className = 'progress'
        progress.setAttribute('aria-hidden','true')
        header.append(progress)
        const paper = [...document.querySelectorAll('[data-header="ink"]')]
        let current = destinations.find(item => item.link.hasAttribute('aria-current'))

        function updateNavigation() {
            const focusLine = innerHeight * .45
            const limit = root.scrollHeight - innerHeight
            const atEnd = Math.ceil(scrollY) >= limit - 2
            const next = atEnd ? destinations.at(-1) : destinations.filter(item =>
                item.section.getBoundingClientRect().top <= focusLine).pop() || destinations[0]
            const ink = paper.some(section => {
                const {top,bottom} = section.getBoundingClientRect()
                const line = header.offsetHeight + 1
                return top <= line && bottom > line
            })
            progress.style.transform = 'scaleX('+clamp(scrollY/Math.max(limit,1))+')'
            header.classList.toggle('ink',ink)
            header.classList.toggle('scrolled', scrollY > 35)
            if (current === next) return
            current?.link.removeAttribute('aria-current')
            next.link.setAttribute('aria-current','location')
            current = next
        }

        function menuState(open) {
            document.body.classList.toggle('menu-open', open)
            menu.setAttribute('aria-expanded', String(open))
            label(menu,open ? '收起导航' : '展开导航')
            for (const node of document.querySelectorAll('main,footer')) node.inert = open
            if (open) header.querySelector('nav a[aria-current]').focus({preventScroll:true})
            document.dispatchEvent(new Event('motionchange'))
        }
        menu.onclick = () => menuState(!document.body.classList.contains('menu-open'))
        header.addEventListener('click',e => {
            if (e.target.closest('a') && document.body.classList.contains('menu-open')) menuState(false)
        })
        document.addEventListener('keydown',e => {
            if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
                menuState(false)
                menu.focus()
            }
        })
        matchMedia('(max-width:850px)').onchange = () => menuState(false)

        function setStill(value) {
            root.classList.toggle('still',value)
            motion.setAttribute('aria-pressed',String(value))
            motion.title = value ? '关闭性能模式，恢复动效' : '开启性能模式，减少动效与预览流量'
            document.dispatchEvent(new Event('motionchange'))
        }
        motion.onclick = () => {
            const value = !isStill()
            setStill(value)
            try { sessionStorage.setItem('qx-performance',String(value)) } catch {}
        }
        reduce.onchange = () => setStill(performanceMode())
        setStill(performanceMode())
        addEventListener('scroll',updateNavigation,{passive:true})
        addEventListener('resize',updateNavigation)
        addEventListener('pageshow',e => {
            if (e.persisted) setStill(performanceMode())
            updateNavigation()
        })
        if (entry) {
            requestAnimationFrame(async () => {
                // Embedded fonts can change the width of a row while they decode.
                await document.fonts.ready
                const target = destinations.find(item => item.link.hash === entry)?.section
                if (target && location.hash === entry && !scrollY) {
                    target.scrollIntoView({behavior:'instant'})
                }
                updateNavigation()
                root.classList.remove('locating')
            })
        } else updateNavigation()
    },{once:true})
    // Native scroll controls the camera. Stop continuous draws outside the viewport.
    function scene(element,draw,continuous=false) {
        const dialog = document.querySelector('dialog')
        let visible = false
        let request = 0
        let last = 0
        let elapsed = 0
        let dirty = true
        function queue() {
            if (visible && !document.hidden && !request && !root.classList.contains('arriving')) request = requestAnimationFrame(paint)
        }
        function update() {
            dirty = true
            queue()
        }
        function paint(now) {
            request = 0
            if (!visible || document.hidden || dialog?.open || document.body.classList.contains('menu-open')) return
            const still = isStill()
            const repeat = continuous && !still
            if (repeat && !dirty && now-last<30) return queue()
            const dt = Math.min(.06,(now-last)/1000)
            if (!still) elapsed += dt
            last = now
            const changed = dirty
            dirty = false
            const moving = draw(elapsed,dt,changed,still)
            if (repeat || (moving && !still)) queue()
        }
        new IntersectionObserver(([entry])=>{
            visible = entry.isIntersecting && entry.intersectionRatio>0
            if (visible) update()
        },{threshold:.001}).observe(element)
        addEventListener('scroll',update,{passive:true})
        addEventListener('resize',update)
        addEventListener('pageshow',update)
        document.addEventListener('motionchange',update)
        document.addEventListener('sceneready',update,{once:true})
        dialog?.addEventListener('close',update)
        document.addEventListener('visibilitychange',update)
        return update
    }
    const clamp = n => Math.max(0,Math.min(1,n))
    return { isStill, label, scene, clamp }
})()
