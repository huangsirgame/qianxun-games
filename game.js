const actions = [
    [[24,10,11,12,13,26,27,10,27,25,12,26,13,11,27,11,25,14,26,13,24],[24,10,25,12,26,13,27],[28,8,29,30,29,30,15,31]],
    [[24,10,25,11,26,27,24,24,12,27,13,26,25,10,10,25,28,14,26,29,31],[24,28,29,14,26,27,31],[24,10,28,15,30,29,31]],
    [[6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],[11,12,13,14,15],[21,22,23,24,25]],
    [[24,10,25,11,25,10,24,24,10,26,12,26,10,24,24,10,9,13,27,9,24],[24,28,10,14,29,28,24],[28,8,30,31,15,2,23]]
]
function frameOf(actor,frame) {
    actor.style.backgroundPosition = (frame%8*100/7)+'% '+Math.floor(frame/8)*100/3+'%'
}

// Use each fighter's original full frames, even when two scroll past together.
document.querySelectorAll('.chapter').forEach((chapter,season) => {
    const terms = chapter.querySelectorAll('.terms button')
    const painting = chapter.querySelector('.paint')
    const stage = chapter.querySelector('.stage')
    const pose = stage.querySelector('.model')
    const strikes = stageEffects(stage.querySelector('.strike'))
    const strikeLists = actions[season]
    let selected = 0
    let shown = 0
    let manual = false
    function changeTerm(index) {
        if (index===selected) return
        selected = index
        terms.forEach((term,n)=>term.setAttribute('aria-pressed',String(index===n)))
        if (index===shown) return
        const next = new Image()
        next.alt = ''
        next.src = 'art/term-'+(season*6+index)+'.webp'
        next.decode().then(()=>{
            if (selected!==index) return
            shown = index
            const previous = painting.lastElementChild
            painting.replaceChildren(previous,next)
            if (site.isStill() || !next.animate) {
                previous.remove()
                return
            }
            const fade = next.animate([{opacity:0},{opacity:1}],{duration:1100,easing:'ease-out'})
            fade.onfinish = () => previous.remove()
        }).catch(()=>{
            if (index!==selected) return
            selected = shown
            terms.forEach((term,n)=>term.setAttribute('aria-pressed',String(shown===n)))
        })
    }
    terms.forEach((button,index)=>{
        button.onclick = () => {
            manual = true
            changeTerm(index)
        }
    })
    let lastFrame = -1
    let hitAt = -1
    const beats = season===2 ? 5 : 7
    function poseAt(time) {
        const frame = Math.floor(time*12)
        if (lastFrame===frame) return
        lastFrame = frame
        const move = Math.floor(frame/54)%3
        const sequence = strikeLists[move]
        const step = frame%54 - 12
        const slam = move===2 && season===3
        const peak = slam ? 5 : season===2 ? 2 : 3
        const n = move===1 && step>=peak ? Math.max(peak-1,step-3) : step
        const attack = n>=0 && n<sequence.length
        const blink = step===27 || step===28
        const resting = blink ? (season===2?5:1) : 0
        frameOf(pose,attack ? sequence[n] : resting)
        const lift = move===2 && n>0 && ((season===0 && n<6) || (slam && n<3))
        stage.classList.toggle('lift',lift)
        if (attack && n%beats===peak && frame!==hitAt) {
            strikes.play(season,move,Math.floor(n/beats))
            hitAt = frame
        }
    }
    site.scene(chapter,(time,dt,dirty,still)=>{
        if (screening.open) return
        if (still) {
            frameOf(pose,0)
            stage.classList.remove('lift')
            strikes.clear()
            return
        }
        if (!manual) changeTerm(Math.floor(time/5)%terms.length)
        poseAt(time)
    },true)
})
