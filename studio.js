const scenes = [...document.querySelectorAll('.scene')]
const crest = document.querySelector('.crest')
const mark = new Float32Array(4)
let canvas = document.getElementById('sea')
let renderSea
let preparing = false
let painter
let busy = false
let clock = 0
let frame = 0
let lastFrame = 0
let nextWave = 0
let lastSplash = -1
let cameraDirty = true
let visible = []
const waves = new Float32Array(12).fill(-5)
const pointer = { x:0, y:0, u:-2, v:-2 }
const aim = {...pointer}

function sizeSurface() {
    const dpr = Math.min(devicePixelRatio,1.6,2100 / Math.max(canvas.clientWidth,canvas.clientHeight))
    const width = Math.max(1, Math.round(dpr * canvas.clientWidth))
    const height = Math.max(1, Math.round(dpr * canvas.clientHeight))
    const rect = canvas.getBoundingClientRect()
    const logo = crest.getBoundingClientRect()
    mark.set([(logo.x-rect.x)/rect.width,(logo.y-rect.y)/rect.height,logo.width/rect.width/1200,logo.height/rect.height/1200])
    if (painter) {
        painter.postMessage({width,height})
    } else if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        waves.fill(-5)
    }
    if (renderSea && site.isStill()) renderSea(clock,pointer,waves,mark)
    updateCamera()
}
function loadSurface() {
    preparing = false
    if (site.isStill() || document.hidden || visible[0]!==scenes[0]) return
    const points = sampleStream()
    function fallback() {
        painter?.terminate()
        painter = null
        const fresh = canvas.cloneNode()
        canvas.replaceWith(fresh)
        canvas = fresh
        renderSea = softSea(canvas,points)
        sizeSurface()
    }
    try {
        if (/^https?:$/.test(location.protocol) && window.Worker && canvas.transferControlToOffscreen) {
            painter = new Worker('water.js')
            painter.onerror = event => {
                event.preventDefault()
                fallback()
            }
            painter.onmessage = () => { busy = false }
            const surface = canvas.transferControlToOffscreen()
            painter.postMessage({surface,points},[surface])
            renderSea = (time,pointer,waves,mark) => {
                // Never queue a trail of stale pointer positions behind a slow GPU.
                if (busy) return
                busy = true
                painter.postMessage({time,pointer,waves,mark})
            }
        } else renderSea = makeSea(canvas,points)
    } catch { return fallback() }
    sizeSurface()
}

function steer(e) {
    if (site.isStill()) return
    wake()
    aim.x = e.clientX / innerWidth * 2 - 1
    aim.y = e.clientY / innerHeight * 2 - 1
    if (scrollY >= innerHeight || e.target.closest('button,a')) return
    const box = canvas.getBoundingClientRect()
    aim.u = (e.clientX - box.x) / box.width
    aim.v = (e.clientY - box.y) / box.height
    if (aim.v < 0 || aim.v > 1) {
        aim.u=aim.v=-2
        return
    }
    if ((aim.v > .18 && clock-lastSplash>.34) || e.type==='pointerdown') {
        waves.set([aim.u,aim.v,clock],nextWave)
        nextWave = (nextWave+3) % 12
        lastSplash = clock
    }
}
function recenter() {
    aim.x=aim.y=0
    aim.u=aim.v=-2
    wake()
}
document.addEventListener('pointermove',steer,{passive:true})
document.addEventListener('pointerdown',steer,{passive:true})
document.addEventListener('pointerleave',recenter)
document.addEventListener('pointercancel',recenter)
document.addEventListener('pointerup',e=>{ if (e.pointerType!=='mouse') recenter() })

// Scroll is native. Only scenery follows the camera, never a hit target.
function wake() {
    if (!frame && !site.isStill() && !document.hidden) frame = requestAnimationFrame(render)
}
function updateCamera() {
    cameraDirty = true
    wake()
}
function render(now) {
    frame = 0
    if (site.isStill() || document.hidden) return
    const delta = Math.min(80,now-lastFrame)
    if (delta<15) return wake()
    lastFrame = now
    clock += delta / 1000
    const ease = 1-Math.exp(-delta/165)
    let moving = false
    for (const k of ['x','y','u','v']) {
        const distance = aim[k]-pointer[k]
        if (Math.abs(distance) < .001) pointer[k] = aim[k]
        else {
            moving = true
            pointer[k] += distance * ease
        }
    }
    if (cameraDirty) {
        const rects = scenes.map(scene=>scene.getBoundingClientRect())
        visible = scenes.filter((scene,i) => {
            const rect = rects[i]
            if (rect.top>=innerHeight || rect.bottom<=0) return false
            const travel = rect.top/Math.max(rect.height,innerHeight)
            scene.style.setProperty('--travel',travel.toFixed(4))
            return true
        })
    }
    if (moving || cameraDirty) {
        for (const scene of visible) {
            scene.style.setProperty('--x',pointer.x.toFixed(3))
            scene.style.setProperty('--y',pointer.y.toFixed(3))
        }
        cameraDirty = false
    }
    if (visible[0] === scenes[0]) {
        if (renderSea) {
            renderSea(clock,pointer,waves,mark)
            moving = true
        } else if (!preparing) {
            // Paint the vector mark before the browser starts its graphics driver.
            preparing = true
            if (window.requestIdleCallback) requestIdleCallback(loadSurface,{timeout:360})
            else setTimeout(loadSurface,32)
        }
    }
    if (moving) wake()
}

function syncMotion() {
    cancelAnimationFrame(frame)
    frame = 0
    lastFrame=performance.now()
    updateCamera()
}
addEventListener('scroll',updateCamera,{passive:true})
addEventListener('resize',sizeSurface)
addEventListener('pageshow',updateCamera)
canvas.addEventListener('webglcontextlost', event=>event.preventDefault())
canvas.addEventListener('webglcontextrestored', () => {
    renderSea = null
    wake()
})
const sizing = new ResizeObserver(sizeSurface)
sizing.observe(canvas.parentElement)
sizing.observe(crest)
document.addEventListener('motionchange',syncMotion)
document.addEventListener('visibilitychange',syncMotion)
syncMotion()
