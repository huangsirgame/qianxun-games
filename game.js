const select = query => document.querySelector(query)
const music = select('#music')
const track = select('audio')
track.volume = .33
function audioState() {
    music.setAttribute('aria-pressed', String(!track.paused))
    site.label(music,track.paused ? '播放古树镇配乐' : '暂停古树镇配乐')
}
track.onplay = track.onpause = audioState
music.onclick = async () => {
    if (!track.paused) return track.pause()
    try { await track.play() }
    catch { site.label(music,'配乐未能播放，请重试') }
}
addEventListener('pagehide', () => track.pause())

const chapters = [
    {
        name:'桃源春渡', role:'桃弓精灵', weapon:'星河贯日',
        terms:'立春 雨水 惊蛰 春分 清明 谷雨',
        moves:['两箭点射，第三次开弓，三箭齐发。','拉满弓弦，一箭穿透整列敌人。','凌空连射，放慢追兵的脚步。'],
        lines:[
            '冰面裂开一道缝，第一声燕鸣落进水里。',
            '雨落桃林，渡船的缆绳又松了一寸。',
            '雷声翻过山头，树根下有东西醒了。',
            '半日晴光，半日花影，小舟从中间穿过。',
            '沿溪上山，石阶两旁的青苔比昨日更绿。',
            '最后几瓣桃花，随水流过了渡口。'
        ]
    },
    {
        name:'碧涧飞瀑', role:'紫衣道姑', weapon:'九天雷篆',
        terms:'立夏 小满 芒种 夏至 小暑 大暑',
        moves:['拂尘左右轻甩，雷球过后，闪电在敌群间跳跃。','将雷光聚在拂尘尖上，放出一颗大雷球。','召来天雷，震晕落点附近的小怪。'],
        lines:[
            '新叶遮住石亭，檐下还听得见春雨。',
            '水漫过浅滩，渠里的木轮慢慢转了起来。',
            '田埂尽头，白鹭惊起，留下半行脚印。',
            '日影最短的时候，瀑布把光打成了雾。',
            '躲进竹林深处，顺着水声就能找到石桥。',
            '山雨来得急，雷光先一步照亮了暗渠。'
        ]
    },
    {
        name:'枫溪暮鼓', role:'白衣旅人', weapon:'日月双华',
        terms:'立秋 处暑 白露 秋分 寒露 霜降',
        moves:['横斩开路，纵斩压下，最后一步送出直刺。','等敌人逼近，双手压刀，蓄力重砍。','双手上挑，趁敌人浮空时追击。'],
        lines:[
            '一叶落进水车，山谷里多了一声轻响。',
            '暑气退到山的背面，溪桥上又有了风。',
            '露水沾湿了靴子，稻香从远处赶来。',
            '夕阳刚好落在桥心，把溪水分成金红两色。',
            '山风穿过粮仓，檐下的绳结轻轻摇晃。',
            '霜在石阶边镶了一线白，晚归的脚步慢下来。'
        ]
    },
    {
        name:'雪岭星河', role:'雪岭武僧', weapon:'金刚怒焰',
        terms:'立冬 小雪 大雪 冬至 小寒 大寒',
        moves:['左右开拳，贴近对手，再接一记膝顶。','沉肩蓄力，出掌把身前的敌人推开。','锁定对手，跃起砸下双拳，将小怪震入地面。'],
        lines:[
            '渡口收起了篙，山寺亮起第一盏灯。',
            '薄雪盖住来路，松枝替人记住了方向。',
            '雪下了一夜，石桥两端只剩灯火相认。',
            '一年里最长的夜，风把铃声送到很远。',
            '冰封溪谷，回声顺着洞壁又走了一遍。',
            '山口寂静，雪底下却传来了流水声。'
        ]
    }
]
const painting = select('#painting')
const gameplay = select('#gameplay')
const terms = select('#terms')
const seasonButtons = document.querySelectorAll('[data-season]')
const fighters = document.querySelectorAll('[data-fighter]')
const moves = document.querySelectorAll('[data-move]')
const enlarge = select('#enlarge')
const termNames = chapters.flatMap(chapter => chapter.terms.split(' '))
const gameNames = chapters.map(chapter => chapter.name + ' · ' + chapter.weapon)
const selections = [0,0,0,0]
let season = 0
let term = 0
function choose(buttons,index) {
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)))
}

// Keep the previous painting underneath until the new one is decoded.
function changeImage(image,url,alt) {
    const holder = image.parentElement
    const opening = holder.closest('dialog:not([open])')
    image.alt = alt
    if (opening) {
        holder.style.backgroundImage = ''
        image.classList.remove('unfold')
    }
    if (image.getAttribute('src') === url) return
    if (!opening && image.complete && image.naturalWidth) holder.style.backgroundImage = 'url("' + image.src + '")'
    image.classList.remove('unfold')
    image.onload = () => {
        if (!site.isStill()) image.classList.add('unfold')
    }
    image.src = url
}
function showTerm(index) {
    term = season * 6 + index
    selections[season] = index
    select('#term-name').textContent = termNames[term]
    select('#term-line').textContent = chapters[season].lines[index].replace('，','，\n')
    document.body.style.setProperty('--scenery','url("art/term-'+term+'.webp")')
    changeImage(painting,'art/term-'+term+'.webp',termNames[term]+'节气画')
    choose([...terms.children],index)
}
function loadActor() {
    const url = 'art/actor-'+season+'.webp'
    if (sheet.getAttribute('src')===url) return
    sheet.src = url
    pose.style.backgroundImage = 'url("'+url+'")'
}
function chapter(index) {
    if (index!==season) preview = true
    season = index
    if (nearStage || onStage) loadActor()
    const data = chapters[index]
    document.body.dataset.school = index
    choose(seasonButtons,index)
    choose(fighters,index)
    select('#place').textContent = data.name
    select('#meet span').textContent = '与'+data.role+'同行'
    select('#role').textContent = data.role
    select('#shot-title').textContent = '春夏秋冬'[index]+'卷 · '+data.weapon
    changeImage(gameplay,'art/play-'+index+'.webp',gameNames[index]+'开发实机')
    terms.replaceChildren(...data.terms.split(' ').map((name,i) => {
        const button = document.createElement('button')
        button.textContent = name
        button.onclick = () => showTerm(i)
        return button
    }))
    showTerm(selections[index])
    showMove(0,preview && onStage && !site.isStill())
}

// Each frame contains the entire figure and its weapon. The ordering follows Traveler.cs.
const actions = [
    [[24,10,11,12,13,26,27,10,27,25,12,26,13,11,27,11,25,14,26,13,24],[24,10,25,12,26,13,27],[28,8,29,30,29,30,15,31]],
    [[24,10,25,11,26,27,24,24,12,27,13,26,25,10,10,25,28,14,26,29,31],[24,28,29,14,26,27,31],[24,10,28,15,30,29,31]],
    [[6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],[11,12,13,14,15],[21,22,23,24,25]],
    [[24,10,25,11,25,10,24,24,10,26,12,26,10,24,24,10,9,13,27,9,24],[24,28,10,14,29,28,24],[28,8,30,31,15,2,23]]
]
const pose = select('#pose')
const sheet = new Image()
const stage = select('.stage')
let actionTimer
let onStage = false
let nearStage = false
let preview = true
function frameOf(actor,frame) {
    actor.style.backgroundPosition = (frame%8*100/7)+'% '+Math.floor(frame/8)*100/3+'%'
}
function rest(finished) {
    clearTimeout(actionTimer)
    if (finished!==true) strikes.clear()
    sheet.onload = null
    stage.classList.remove('hit','lift')
    frameOf(pose,0)
    if (!onStage || site.isStill() || document.hidden) return
    actionTimer = setTimeout(() => {
        frameOf(pose,season===2 ? 5 : 1)
        actionTimer = setTimeout(rest,120)
    },2700)
}
function showMove(index,play) {
    choose(moves,index)
    select('#skill').textContent = chapters[season].moves[index]
    rest()
    if (!play) return
    loadActor()
    preview = false
    clearTimeout(actionTimer)
    const frames = actions[season][index]
    const slam = season===3 && index===2
    const peak = slam ? 5 : season===2 ? 2 : 3
    const stride = season===2 ? 5 : 7
    if (site.isStill()) return frameOf(pose,frames[peak])
    let step = 0
    function next() {
        if (step === frames.length) return rest(true)
        const beat = step % stride
        const hit = beat === peak
        const lift = index===2 && step>0 && (season===0 && step<6 || slam && step<3)
        stage.classList.toggle('lift',lift)
        frameOf(pose,frames[step])
        if (hit) strikes.play(season,index,Math.floor(step/stride))
        stage.classList.toggle('hit',hit)
        step++
        const delay = index===1 && beat===peak-1 ? 330 : hit ? 128 : 75
        actionTimer = setTimeout(next,delay)
    }
    if (sheet.complete) next()
    else sheet.onload = next
}
moves.forEach((button,i) => button.onclick = () => showMove(i,true))
select('#replay').onclick = () => select('[data-move][aria-pressed=true]').click()
seasonButtons.forEach((button,i) => button.onclick = () => chapter(i))
fighters.forEach((button,i) => button.onclick = () => chapter(i))
const approach = new IntersectionObserver(([view]) => {
    nearStage = view.isIntersecting
    if (nearStage) loadActor()
},{rootMargin:'480px 0px'})
approach.observe(stage)
const journalArt = new IntersectionObserver(entries => {
    if (!entries.some(view=>view.isIntersecting)) return
    document.body.classList.add('journal-ready')
    journalArt.disconnect()
},{rootMargin:'900px 0px'})
journalArt.observe(select('#notes'))
journalArt.observe(select('.lake'))
const watchStage = new IntersectionObserver(([view]) => {
    onStage = view.intersectionRatio >= .65
    if (onStage && preview && !site.isStill()) showMove(0,true)
    else rest()
},{threshold:.65})
watchStage.observe(stage)
document.addEventListener('motionchange',rest)
document.addEventListener('visibilitychange',rest)
chapter(0)

// Browsing the gallery never changes the reader’s place in the scroll.
let titles
let position
function turn(delta) {
    position = (position + delta + titles.length) % titles.length
    const image = enlarge.querySelector('img')
    const source = titles === termNames ? 'art/term-' : 'art/play-'
    changeImage(image,source+position+'.webp',titles[position]+(titles === termNames ? '节气画' : '开发实机'))
    enlarge.querySelector('.caption').textContent = titles[position] + '　' + (position + 1) + ' / ' + titles.length
}
function showImage(names,index) {
    titles = names
    position = index
    turn(0)
    enlarge.showModal()
}
select('#zoom').onclick = () => showImage(gameNames,season)
select('#view').onclick = () => showImage(termNames,term)
select('#prev').onclick = () => turn(-1)
select('#next').onclick = () => turn(1)
enlarge.onkeydown = e => {
    if (e.key === 'ArrowLeft') turn(-1)
    if (e.key === 'ArrowRight') turn(1)
}
let start
enlarge.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null }
enlarge.ontouchend = e => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    if (Math.abs(dx) > Math.max(42,Math.abs(dy)*1.5)) turn(dx < 0 ? 1 : -1)
    start = null
}

const spots = [
    '站在关口，往右能看见一段木桥。别急着过去，先看看脚下的水往哪儿流。',
    '水渠深处，水车还在转。留意木板下的落脚处，守在那里的敌人已经听见你了。',
    '这是夏卷同一关的开发舆图。顺着左侧的岔口往下看，地底的路还会接回地面。'
]
const route = select('#route')
const places = route.querySelectorAll('[data-place]')
function place(i) {
    choose(places,i)
    const image = route.querySelector('img')
    changeImage(image,'art/place-'+i+'.webp','夏卷开发实机 · '+places[i].textContent)
    route.querySelector('p').textContent = spots[i]
}
places.forEach((button,i) => button.onclick = () => place(i))
function openRoute(index) {
    place(index)
    route.showModal()
}
select('#lamp').onclick = select('#lantern').onclick = () => openRoute(0)
select('.map-study').onclick = () => openRoute(2)
for (const dialog of [route,enlarge]) {
    dialog.querySelector('.close').onclick = () => dialog.close()
    dialog.onclick = e => {
        if (e.target !== dialog) return
        const bounds = dialog.getBoundingClientRect()
        if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) dialog.close()
    }
}

const compare = select('#compare')
compare.oninput = () => compare.parentNode.style.setProperty('--cut',compare.value+'%')

// Each work owns its development notes and the state of each demonstration.
const entries = document.querySelectorAll('[data-entry]')
const stories = document.querySelectorAll('.story')
const nextNote = select('#next-note')
let entry = 0
function showEntry(index) {
    entry = index
    choose(entries,index)
    stories.forEach((story,i) => story.hidden = i!==index)
    nextNote.querySelector('span').textContent = entries[(index+1)%entries.length].textContent
}
entries.forEach((button,i) => button.onclick = () => showEntry(i))
nextNote.onclick = () => {
    showEntry((entry+1)%entries.length)
    entries[entry].focus({preventScroll:true})
    select('#notes').scrollIntoView()
}

const blade = select('#blade-frame')
function studyFrame() {
    const n = Number(blade.value)
    frameOf(select('#blade'),actions[2][0][n-1])
    const name = ['横斩','纵斩','直刺'][Math.floor((n-1)/5)]
    select('#cut-name').textContent = name
    select('#cut-index').textContent = n+' / 15'
    blade.setAttribute('aria-valuetext',name+' · 第'+n+'幅')
}
blade.oninput = studyFrame
studyFrame()

const hours = document.querySelectorAll('[data-time]')
hours.forEach((button,i) => button.onclick = () => {
    choose(hours,i)
    changeImage(select('#village'),'art/town-'+button.dataset.time+'.webp','古树镇'+button.textContent+'底画')
})
const call = select('#call')
call.onclick = () => {
    const active = select('.perch').classList.toggle('calling')
    call.setAttribute('aria-pressed',String(active))
    call.textContent = active ? '送归燕回去' : '唤来归燕'
}
const leaves = document.querySelectorAll('[data-piece]')
const wheel = select('.wheel')
leaves.forEach((button,i) => button.onclick = () => {
    const lit = wheel.children[i].classList.toggle('lit')
    button.setAttribute('aria-pressed',String(lit))
    const count = wheel.querySelectorAll('.lit').length
    wheel.classList.toggle('whole',count===4)
    select('#jade-count').textContent = count+' / 4'
})
