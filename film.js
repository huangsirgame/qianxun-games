// Short silent cuts only run in view. The full films require a play gesture.
const screening = document.querySelector('#screening')
const cuts = document.querySelectorAll('[data-preview]')
const visibleCuts = new Set()
const approaching = new Map()
const connection = navigator.connection
function syncCuts() {
    const play = !screening?.open && !site.isStill() && !document.hidden && !connection?.saveData && !document.body.classList.contains('menu-open')
    for (const video of cuts) {
        if (play && visibleCuts.has(video)) {
            if (!video.hasAttribute('src')) video.src = 'media/'+video.dataset.preview+'.mp4'
            if (video.paused) video.play().catch(() => video.classList.remove('playing'))
        } else {
            video.pause()
            if (site.isStill()) video.classList.remove('playing')
        }
    }
}
const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
        const cut = entry.target
        if (entry.intersectionRatio >= .2) {
            // Let the still frame carry a quick scroll past a chapter.
            approaching.set(cut,setTimeout(()=>{
                approaching.delete(cut)
                visibleCuts.add(cut)
                syncCuts()
            },240))
        } else {
            clearTimeout(approaching.get(cut))
            approaching.delete(cut)
            visibleCuts.delete(cut)
        }
    }
    syncCuts()
},{threshold:.2})
for (const cut of cuts) {
    cut.onplaying = () => cut.classList.add('playing')
    cut.onerror = () => cut.classList.remove('playing')
    visibility.observe(cut)
}
connection?.addEventListener('change',syncCuts)
document.addEventListener('motionchange',syncCuts)
document.addEventListener('visibilitychange',syncCuts)
addEventListener('pageshow',syncCuts)

addEventListener('pagehide',()=>cuts.forEach(cut=>cut.pause()))

if (screening) {
    const film = screening.querySelector('video')
    const filmError = screening.querySelector('.film-error')
    const films = screening.querySelectorAll('[data-film]')
    let snow = document.body.classList.contains('snowball')
    const track = document.querySelector('audio')
    const music = document.querySelector('#music')
    let restoreMusic = false
    if (track) {
        track.volume = .33
        track.onplay = track.onpause = () => {
            music.setAttribute('aria-pressed',String(!track.paused))
            site.label(music,track.paused ? '播放古树镇配乐' : '暂停古树镇配乐')
        }
        music.onclick = async () => {
            if (!track.paused) return track.pause()
            try { await track.play() }
            catch { site.label(music,'配乐未能播放，请重试') }
        }
    }

    function showFilm(name) {
        if (!screening.open) {
            screening.classList.toggle('snow-film',snow)
            screening.setAttribute('aria-label',(snow?'雪团大冒险':'四序令')+'视频')
            restoreMusic = track && !track.paused
            track?.pause()
            screening.showModal()
            syncCuts()
        }
        const src = 'media/'+(snow ? 'snow-' : '')+name+'.mp4'
        if (film.getAttribute('src')===src && !film.error) return
        filmError.hidden = true
        films.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.film===name)))
        film.setAttribute('aria-label',(snow?'雪团大冒险':'四序令')+(name==='trailer'?'宣传片':'实机录屏'))
        const cover = document.querySelector(snow ? '.snow-work .wash,.mountain' : '.seasons-work .wash,.hero-art')
        film.poster = name==='trailer' ? (cover.currentSrc || cover.src) : 'art/'+(snow?'snow-run.webp':'play-0.webp')
        film.src = src
        film.play().catch(() => { if (film.error && screening.open) filmError.hidden = false })
    }
    for (const button of document.querySelectorAll('[data-watch]')) button.onclick = () => {
        if (button.dataset.game) snow = button.dataset.game==='snowball'
        showFilm(button.dataset.watch)
    }
    for (const button of films) button.onclick = () => showFilm(button.dataset.film)
    document.addEventListener('visibilitychange',()=>{
        if (!document.hidden) return
        film.pause()
        track?.pause()
    })
    film.onerror = () => { if (screening.open) filmError.hidden = false }
    screening.querySelector('.close').onclick = () => screening.close()
    screening.onclick = e => {
        if (e.target !== screening) return
        const bounds = screening.getBoundingClientRect()
        if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) screening.close()
    }
    screening.onclose = () => {
        if (screening.open) return
        film.pause()
        film.removeAttribute('src')
        film.removeAttribute('poster')
        film.load()
        if (restoreMusic && !document.hidden) track.play().catch(()=>{})
        restoreMusic = false
        syncCuts()
    }
    addEventListener('pagehide',() => {
        restoreMusic = false
        track?.pause()
        if (screening.open) screening.close()
    })
}
