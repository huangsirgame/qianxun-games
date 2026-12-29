// Apply motion and fullscreen preferences before the first layout.
const site = (() => {
    const root = document.documentElement
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    function isStill() { return root.classList.contains('still') }
    function pausedAtStart() {
        let paused = reduce.matches
        try {
            const choice = sessionStorage.getItem('qx-paused')
            if (choice !== null) paused = choice === 'true'
        } catch {} // Storage may be unavailable when opened as a local file.
        return paused
    }
    function label(button, name) {
        button.title = name
        button.setAttribute('aria-label',name)
    }
    root.classList.toggle('still',pausedAtStart())
    root.classList.toggle('can-fullscreen',!!document.fullscreenEnabled)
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

    // Anchor links should land before the deferred illustration scripts finish.
    const entry = location.hash
    if (entry) root.classList.add('locating')
    document.addEventListener('DOMContentLoaded',() => {
        // Let the browser discover off-screen artwork one section at a time.
        const waiting = new Set(document.querySelectorAll('[data-defer]'))
        function reveal(section) {
            if (!waiting.delete(section)) return
            section.removeAttribute('data-defer')
        }
        function revealNearby() {
            if (!waiting.size) return
            const margin = scrollY ? innerHeight*.64 : -1
            for (const section of waiting) {
                const {top,bottom} = section.getBoundingClientRect()
                if (top>=innerHeight+margin || bottom<=-margin) continue
                reveal(section)
            }
        }
        document.addEventListener('click',e=>{
            const hash = e.target.closest('a[href^="#"]')?.hash
            if (!hash || !waiting.size) return
            const target = document.getElementById(hash.slice(1))
            reveal(waiting.has(target) ? target : target?.querySelector('[data-defer]'))
        })
        for (const img of document.querySelectorAll('.motto img')) {
            const reveal = () => img.parentElement.classList.add('illustrated')
            if (img.complete && img.naturalWidth) reveal()
            else img.addEventListener('load',reveal,{once:true})
        }
        const header = document.querySelector('header')
        const menu = document.querySelector('#menu')
        const full = document.querySelector('#fullscreen')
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
            revealNearby()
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

        full.onclick = async () => {
            try {
                if (document.fullscreenElement) await document.exitFullscreen()
                else await root.requestFullscreen()
            } catch {
                full.hidden = true
            }
        }
        document.addEventListener('fullscreenchange', () => {
            full.setAttribute('aria-pressed', String(!!document.fullscreenElement))
            label(full,document.fullscreenElement ? '退出全屏' : '全屏浏览')
        })

        function setStill(value) {
            root.classList.toggle('still',value)
            motion.setAttribute('aria-pressed',String(value))
            label(motion, value ? '播放动效' : '暂停动效')
            document.dispatchEvent(new Event('motionchange'))
        }
        function saveMotion(value) {
            setStill(value)
            try { sessionStorage.setItem('qx-paused',String(value)) } catch {}
        }
        motion.onclick = () => saveMotion(!isStill())
        reduce.onchange = () => saveMotion(reduce.matches)
        setStill(isStill())
        addEventListener('scroll',updateNavigation,{passive:true})
        addEventListener('resize',updateNavigation)
        addEventListener('pageshow',e => {
            if (e.persisted) setStill(pausedAtStart())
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
            if (visible && !document.hidden && !request) request = requestAnimationFrame(paint)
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
        dialog?.addEventListener('close',update)
        document.addEventListener('visibilitychange',update)
        return update
    }
    const clamp = n => Math.max(0,Math.min(1,n))
    return { isStill, label, scene, clamp }
})()
