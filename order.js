// Each row in the illustrated menu uses the same eight columns as the game.
const stall = document.querySelector('#stall-name')
const menus = document.querySelectorAll('.menu')
function showStall() {
    menus.forEach((menu,index) => { menu.hidden = index !== stall.selectedIndex })
}
stall.onchange = showStall
document.querySelector('#next-stall').onclick = () => {
    stall.selectedIndex = (stall.selectedIndex+1)%menus.length
    showStall()
}
addEventListener('pageshow',showStall)
showStall()
