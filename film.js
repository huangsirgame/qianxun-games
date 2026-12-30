// Short silent cuts only run in view. The full films require a play gesture.
const screening = document.querySelector('#screening')
const cuts = document.querySelectorAll('[data-preview]')
const visibleCuts = new Set()
const nearbyCuts = new Set()
const connection = navigator.connection
function filmPath(name) {
    return 'media/'+name+'.mp4?v=clear1'
}
function syncCuts() {
    const play = !document.documentElement.classList.contains('arriving') && !screening?.open &&
        !site.isStill() && !document.hidden && !connection?.saveData && !document.body.classList.contains('menu-open')
    for (const video of cuts) {
        if (play && (nearbyCuts.has(video) || visibleCuts.has(video)) && !video.hasAttribute('src')) {
            video.preload = 'auto'
            video.src = filmPath(video.dataset.preview)
        }
        if (play && visibleCuts.has(video)) {
            if (video.paused) video.play().catch(() => video.classList.remove('playing'))
        } else {
            video.pause()
            if (site.isStill()) video.classList.remove('playing')
        }
    }
}
// Buffer the next chapter without animating off-screen scenes.
const nearby = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (entry.isIntersecting) nearbyCuts.add(entry.target)
        else nearbyCuts.delete(entry.target)
    }
    syncCuts()
},{rootMargin:'80% 0px'})
const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
        if (entry.intersectionRatio >= .2) visibleCuts.add(entry.target)
        else visibleCuts.delete(entry.target)
    }
    syncCuts()
},{threshold:.2})
for (const cut of cuts) {
    cut.onplaying = () => cut.classList.add('playing')
    cut.onerror = () => cut.classList.remove('playing')
    visibility.observe(cut)
    nearby.observe(cut)
}
document.addEventListener('sceneready',syncCuts,{once:true})
connection?.addEventListener('change',syncCuts)
document.addEventListener('motionchange',syncCuts)
document.addEventListener('visibilitychange',syncCuts)
addEventListener('pageshow',syncCuts)

addEventListener('pagehide',()=>cuts.forEach(cut=>cut.pause()))

if (screening) {
    const track = document.querySelector('audio')
    const music = document.querySelector('#music')
    const productions = {
        sixuling: { title:'四序令', prefix:'', poster:'sixuling-' },
        snowball: { title:'雪团大冒险', prefix:'snow-', poster:'snow-' },
        order: { title:'这单先出', prefix:'order-', poster:'order-' }
    }
    let game = document.body.dataset.game || (document.body.classList.contains('snowball') ? 'snowball' : 'sixuling')
    let muted = false
    let blocked = false
    let away = false

    screening.innerHTML = `
        <div class="film-bar">
            <div class="film-brand">
                <svg viewBox="0 0 32 32" aria-hidden="true">
                    <path class="leaf" d="M5 26Q12 12 23 9M8 21C4 10 19 7 27 5c-1 9-3 20-16 18M17 14l-.6-5m-3 10 8-2"/>
                    <path class="crystal" d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m-8 22 4-4 4 4M5 14l5-2-1-5m14 18-1-5 5-2M5 18l5 2-1 5M23 7l-1 5 5 2"/>
                </svg>
                <strong class="film-title"></strong>
            </div>
            <div class="film-switch" role="group" aria-label="切换影片">
                <button data-film="trailer">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18v9q0 2-2 2H5q-2 0-2-2zM3 10 2 5l18-3 1 5zM7 4l4 4m2-5 4 4"/></svg>
                    宣传片
                </button>
                <button data-film="gameplay">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h10q3 0 4 5l1 6c.5 4-2 5-5 2l-2-2H9l-2 2c-3 3-5.5 2-5-2l1-6q1-5 4-5zM6 11h4M8 9v4m7-1h.3m2.5-2h.3"/></svg>
                    实机录屏
                </button>
                <button data-film="manager" hidden>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14a5 5 0 1 1 2-10 5 5 0 0 1 8 0 5 5 0 1 1 2 10v6H6Zm0 3h12M10 12v2m4-2v2"/></svg>
                    店长小馆
                </button>
            </div>
            <button class="close" aria-label="关闭影片" autofocus>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
        </div>
        <div class="projector">
            <video tabindex="0" playsinline disablepictureinpicture preload="none"></video>
            <button class="film-error" hidden>影片加载失败，点击重试</button>
        </div>
        <div class="film-deck">
            <button class="play-toggle" aria-label="播放">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path class="start" d="M7 5 19 12 7 19Z"/><path class="stop" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
            </button>
            <span class="film-time">0:00</span>
            <input class="film-seek" type="range" min="0" max="0" value="0" step="any" aria-label="播放进度">
            <span class="film-duration">0:00</span>
            <button class="film-quality">高清</button>
            <button class="film-sound sound" aria-label="静音" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 8.8a4.8 4.8 0 0 1 0 6.4M18.5 5.6a9 9 0 0 1 0 12.8"/><path class="silent" d="m16 9.5 5 5m0-5-5 5"/></svg></button>
        </div>`

    const film = screening.querySelector('video')
    const filmError = screening.querySelector('.film-error')
    const films = screening.querySelectorAll('[data-film]')
    const play = screening.querySelector('.play-toggle')
    const seek = screening.querySelector('.film-seek')
    const elapsed = screening.querySelector('.film-time')
    const duration = screening.querySelector('.film-duration')
    const sound = screening.querySelector('.film-sound')
    const quality = screening.querySelector('.film-quality')
    let current
    let light = false
    let retryTimer
    try { light = sessionStorage.getItem('qx-film-quality') === 'lite' } catch {}

    function setMuted(value) {
        muted = value
        try { sessionStorage.setItem('qx-silent',String(muted)) } catch {}
        syncAudio()
    }
    function syncAudio() {
        film.muted = muted
        sound.setAttribute('aria-pressed',String(!muted))
        site.label(sound,muted ? '取消静音' : '静音')
        syncTrack()
    }
    function syncTrack() {
        if (!track) return
        if (muted || screening.open || document.hidden || away || document.documentElement.classList.contains('arriving')) {
            track.pause()
        } else if (track.paused) {
            track.play().catch(error => {
                if (error.name === 'AbortError') return
                blocked = error.name === 'NotAllowedError'
                site.label(music,blocked ? '点击开启配乐' : '重新播放配乐')
            })
        }
    }
    if (track) {
        document.addEventListener('sceneready',syncTrack,{once:true})
        track.volume = .33
        track.onplaying = track.onpause = () => {
            blocked = false
            music.setAttribute('aria-pressed',String(!track.paused))
            site.label(music,track.paused ? '开启配乐' : '静音')
        }
        music.onclick = () => setMuted(!track.paused)
        function unlock(event) {
            if (!blocked || muted || screening.open || event.target.closest('#music,[data-watch],a:not([href^="#"])')) return
            syncTrack()
        }
        // Some browsers only allow audible playback during the first user gesture.
        document.addEventListener('click',unlock)
        document.addEventListener('keydown',unlock)
    }
    function restoreAudio() {
        away = false
        try { muted = sessionStorage.getItem('qx-silent') === 'true' } catch {}
        syncAudio()
    }
    restoreAudio()
    addEventListener('pageshow',event => { if (event.persisted) restoreAudio() })
    sound.onclick = () => setMuted(!film.muted)

    function timecode(seconds) {
        return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
    }
    function timeline() {
        const total = Number.isFinite(film.duration) ? film.duration : 0
        const time = film.currentTime
        seek.max = total
        seek.value = time
        seek.style.setProperty('--played',(total ? time/total*100 : 0)+'%')
        elapsed.textContent = timecode(time)
        duration.textContent = timecode(total)
        seek.setAttribute('aria-valuetext',elapsed.textContent+' / '+duration.textContent)
    }
    seek.oninput = () => { film.currentTime = seek.valueAsNumber }
    seek.onkeydown = event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        event.preventDefault()
        film.currentTime = Math.max(0,Math.min(+seek.max,film.currentTime+(event.key==='ArrowRight' ? 2 : -2)))
    }
    film.ontimeupdate = film.ondurationchange = film.onloadedmetadata = timeline
    function playback() {
        screening.classList.toggle('running',!film.paused)
        site.label(play,film.ended ? '重新播放' : film.paused ? '播放' : '暂停')
        if (film.paused) stopLoading()
    }
    function playFilm() {
        film.play().catch(error => {
            if (!screening.open || error.name==='AbortError') return
            playback()
            if (film.error) filmError.hidden = false
        })
    }
    film.onplay = film.onpause = film.onended = playback
    function stopLoading() {
        clearTimeout(retryTimer)
        if (!film.error) filmError.hidden = true
        screening.classList.remove('loading')
    }
    film.onwaiting = () => {
        if (!screening.open || film.paused) return
        screening.classList.add('loading')
        clearTimeout(retryTimer)
        retryTimer = setTimeout(() => {
            filmError.textContent = '网络较慢，点击重试'
            filmError.hidden = false
        },12000)
    }
    film.onplaying = film.oncanplay = stopLoading
    film.onerror = () => {
        if (!screening.open) return
        stopLoading()
        filmError.textContent = '影片加载失败，点击重试'
        filmError.hidden = false
    }
    filmError.onclick = () => showFilm(current,film.currentTime)
    film.onclick = play.onclick = () => {
        if (film.error) showFilm(current)
        else if (film.paused) playFilm()
        else film.pause()
    }
    film.onkeydown = event => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) play.click()
    }
    quality.onclick = () => {
        light = !light
        try { sessionStorage.setItem('qx-film-quality',light ? 'lite' : 'hd') } catch {}
        showFilm(current,film.currentTime,!film.paused)
    }
    function showFilm(name,at=0,autoplay=true) {
        const {title,prefix,poster} = productions[game]
        if (!screening.open) {
            screening.classList.toggle('snow-film',game==='snowball')
            screening.classList.toggle('order-film',game==='order')
            screening.querySelector('[data-film="manager"]').hidden = game!=='order'
            screening.querySelector('.film-title').textContent = title
            screening.setAttribute('aria-label',title+'视频')
            track?.pause()
            screening.showModal()
            syncCuts()
        }
        const src = filmPath(prefix+name+(light ? '-lite' : ''))
        if (film.getAttribute('src')===src && !film.error && filmError.hidden) {
            if (film.paused) playFilm()
            return
        }
        stopLoading()
        current = name
        quality.textContent = light ? '流畅' : '高清'
        site.label(quality,light ? '当前流畅，切换至高清' : '当前高清，切换至流畅')
        filmError.hidden = true
        screening.classList.toggle('portrait',game==='order' || (game==='snowball' && name==='gameplay'))
        for (const button of films) {
            const selected = button.dataset.film===name
            button.setAttribute('aria-pressed',String(selected))
            if (selected) film.setAttribute('aria-label',title+' '+button.textContent.trim())
        }
        film.poster = 'art/'+poster+name+'.webp'
        film.preload = 'auto'
        film.src = src
        if (at) film.currentTime = at
        timeline()
        if (autoplay) playFilm()
        else playback()
    }
    for (const button of document.querySelectorAll('[data-watch]')) button.onclick = () => {
        if (button.dataset.game) game = button.dataset.game
        showFilm(button.dataset.watch)
    }
    for (const button of films) button.onclick = () => showFilm(button.dataset.film)
    document.addEventListener('visibilitychange',()=>{
        if (document.hidden) film.pause()
        syncTrack()
    })
    screening.querySelector('.close').onclick = () => screening.close()
    screening.onclick = event => {
        if (event.target !== screening) return
        const bounds = screening.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) screening.close()
    }
    screening.onclose = () => {
        if (screening.open) return
        film.pause()
        stopLoading()
        screening.classList.remove('running')
        film.removeAttribute('src')
        film.removeAttribute('poster')
        film.load()
        syncTrack()
        syncCuts()
    }
    addEventListener('pagehide',() => {
        away = true
        track?.pause()
        if (screening.open) screening.close()
    })
}
