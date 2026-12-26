// Apply motion and fullscreen preferences before the first layout on both pages.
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
    if (location.hash || isStill()) root.classList.remove('opening')

    // Anchor links should land before the deferred illustration scripts finish.
    const entry = location.hash
    if (entry) root.classList.add('locating')
    document.addEventListener('readystatechange',() => {
        const header = document.querySelector('header')
        const menu = document.querySelector('#menu')
        const full = document.querySelector('#fullscreen')
        const motion = document.querySelector('#motion')
        const destinations = [...header.querySelectorAll('nav a[href^="#"]')].map(link => ({
            link, section:document.getElementById(link.hash.slice(1))
        }))
        const paper = [...document.querySelectorAll('[data-header="ink"]')]
        const scenery = new IntersectionObserver(entries => {
            for (const entry of entries) entry.target.classList.toggle('offscreen',!entry.isIntersecting)
        },{rootMargin:'48px 0px'})
        for (const section of document.querySelectorAll('main > section')) scenery.observe(section)
        let current = destinations.find(item => item.link.hasAttribute('aria-current'))
        let pending = false

        function updateNavigation() {
            pending = false
            const focusLine = innerHeight * .45
            const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2
            const next = atEnd ? destinations.at(-1) : destinations.filter(item =>
                item.section.getBoundingClientRect().top <= focusLine).pop() || destinations[0]
            const ink = paper.some(section => {
                const {top,bottom} = section.getBoundingClientRect()
                const line = header.offsetHeight / 2
                return top <= line && bottom > line
            })
            header.classList.toggle('ink',ink)
            header.classList.toggle('scrolled', scrollY > 35)
            if (current === next) return
            current?.link.removeAttribute('aria-current')
            next.link.setAttribute('aria-current','location')
            current = next
        }

        function queueNavigation() {
            if (pending) return
            pending = true
            requestAnimationFrame(updateNavigation)
        }
        function menuState(open) {
            document.body.classList.toggle('menu-open', open)
            menu.setAttribute('aria-expanded', String(open))
            label(menu,open ? '收起导航' : '展开导航')
            for (const node of document.querySelectorAll('main,footer')) node.inert = open
            if (open) header.querySelector('nav a[aria-current]').focus({preventScroll:true})
        }
        menu.onclick = () => menuState(!document.body.classList.contains('menu-open'))
        header.addEventListener('click',e => {
            if (e.target.closest('a')) menuState(false)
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
            if (value) root.classList.remove('opening')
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
        addEventListener('scroll',queueNavigation,{passive:true})
        addEventListener('resize',queueNavigation)
        addEventListener('pageshow',e => {
            if (e.persisted) setStill(pausedAtStart())
            queueNavigation()
            requestAnimationFrame(() => root.classList.add('ready'))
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
    return { isStill, label }
})()
