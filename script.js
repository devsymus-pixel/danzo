;(() => {
'use strict'
const T = window.PlushHop.THREE
const {group,Stage} = window.PlushHop.fabric
const {toy,toys} = window.PlushHop.toys
const {Run,difficulties,rescueCosts} = window.PlushHop.run
const {openProfiles} = window.PlushHop.profiles

const $=id=>document.getElementById(id)
const players=openProfiles(toys,difficulties)
let player=players.progress[players.active],mode='home'
const difficulty=()=>difficulties[player.difficulty]
const best=()=>player.best[player.difficulty]
function showRecord(){
  $('best').textContent=best()
  const stat=$('best').parentElement
  stat.title=stat.ariaLabel=difficulty().name+' best distance'
  Array.from($('difficulty').children).forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===player.difficulty))
  })
}
difficulties.forEach((setting,i)=>{
  const button=document.createElement('button')
  button.textContent=setting.name
  button.onclick=event=>{
    player.difficulty=i
    players.save()
    showRecord()
    if(event.detail>0)button.blur()
    sfx('click')
  }
  $('difficulty').append(button)
})
const canvas=$('view')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
const camera=new T.OrthographicCamera(-5,5,5,-5,.01,125),stage=new Stage(),menu=group(),figures=[]
let dirty=true,doll,aspect,now=0,last=performance.now(),waveStart=0,spin=0
function resize(){
  dirty=true
  const w=canvas.clientWidth,h=canvas.clientHeight
  aspect=w/h
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(3100000/(w*h))))
  renderer.setSize(w,h,false)
}
window.addEventListener('resize',resize)
resize()
function ortho(height){
  camera.left=-(camera.right=height*aspect/2)
  camera.bottom=-(camera.top=height/2)
  camera.updateProjectionMatrix()
}
for(let i=0;i<toys.length;i++){
  const b=document.createElement('button')
  b.ariaLabel=toys[i].name+' the '+toys[i].animal
  b.onclick=()=>choose(i)
  $('dots').append(b)
}
function choose(index,silent=false){
  if(doll)doll.base.visible=false
  const id=(index+toys.length)%toys.length
  player.plush=id
  if(!silent)players.save()
  doll=figures[id]??=toy(menu,id,true)
  doll.base.visible=true
  $('petName').textContent=toys[id].name
  Array.from($('dots').children).forEach((b,i)=>{
    b.classList.toggle('active',i===id)
    b.setAttribute('aria-pressed',String(i===id))
  })
  waveStart=now
  spin=silent?0:1
  if(!silent)sfx('choose')
}
$('prev').onclick=()=>choose(player.plush-1)
$('next').onclick=()=>choose(player.plush+1)
for(let i=0;i<28;i++){
  let e=document.createElement('i')
  e.style.cssText='left:'+Math.random()*100+'%;top:'+(18+Math.random()*86)+'%;animation-delay:-'+Math.random()*7+'s'
  $('motes').append(e)
}
function homeFrame(dt){
  ortho(6.85)
  camera.position.set(0,2.96,16)
  camera.lookAt(0,1.02,0)
  const zoom=Math.min(1,aspect*2.14)
  const scale=(doll.height>2.6?.94:1.06)*zoom
  spin=Math.max(0,spin-dt*2.4)
  doll.base.scale.setScalar(scale)
  doll.body.position.y=.19*Math.sin(spin*Math.PI)
  doll.body.rotation.y=spin*spin*4.8+.11*Math.sin(now*1.34)
  const wave=(now-waveStart)%6.6
  doll.animate(now,0,0,wave<1.42?Math.sin(wave*Math.PI/1.42):0)
  stage.draw(renderer,camera,menu)
}
function loop(t){
  const dt=Math.min(.075,Math.max(0,(t-last)/1000))
  last=t
  now+=dt
  if(mode==='home')homeFrame(dt)
  else if(mode==='playing')gameFrame(dt)
  else if(dirty){
    if(mode==='help')homeFrame(0)
    else {run.tick(0,aspect);ortho(run.viewHeight);run.view(camera);stage.draw(renderer,camera,run.world)}
  }
  dirty=false
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)



let audio
const tunes={
  choose:[440,660],click:[700],hop:[320],bump:[153,121],float:[431,577],
  coin:[988,1319,1568],start:[392,493,587,784],train:[521,521,392],
  hit:[311,233,175,117],splash:[687,440,294,155],win:[523,659,784,1047,1319]
}
function sfx(name,n=0){
  if(player.muted||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  tunes[name].forEach((freq,i)=>{
    const osc=audio.createOscillator(),amp=audio.createGain()
    const t=audio.currentTime+i*(name==='train'?.208:name==='splash'?.044:.084)
    const f=freq*(1+Math.min(n,7)*.059)
    osc.type=name==='hit'||name==='train'?'triangle':'sine'
    osc.frequency.setValueAtTime(f,t)
    osc.frequency.exponentialRampToValueAtTime(f*(name==='hop'?1.655:name==='hit'?.52:.91),t+.092)
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.exponentialRampToValueAtTime(name==='hop'?.075:.12,t+.009)
    amp.gain.exponentialRampToValueAtTime(.0001,t+(name==='hop'?.128:.28))
    osc.connect(amp).connect(audio.destination)
    osc.start(t);osc.stop(t+.295)
  })
}
function soundIcon(){
  const btn=$('audio')
  btn.title=btn.ariaLabel=player.muted?'Enable sound':'Mute sound'
  btn.querySelector('use').setAttribute('href',player.muted?'#mute':'#sound')
}
$('audio').onclick=()=>{
  player.muted=!player.muted
  players.save()
  soundIcon()
  sfx('click')
}
const game=$('game')
function syncFull(){
  const full=!!document.fullscreenElement||game.classList.contains('expanded')
  const b=$('full')
  b.title=b.ariaLabel=b.querySelector('span').textContent=full?'Exit fullscreen':'Fullscreen'
  b.querySelector('use').setAttribute('href',full?'#contract':'#expand')
  resize()
}
$('full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(game.classList.contains('expanded'))game.classList.remove('expanded')
  else{
    try{await game.requestFullscreen({navigationUI:'hide'})}
    catch{game.classList.add('expanded')}
  }
  syncFull()
}
document.addEventListener('fullscreenchange',syncFull)

let run,toastEnd=0,hold=null,pointer=null
const events={
  sound:sfx,
  score(n){
    $('score').textContent=n
    if(n>best()){
      player.best[player.difficulty]=n
      players.save()
      $('best').textContent=n
    }
  },
  button(){
    player.buttons++
    players.save()
    $('bank').textContent=player.buttons
    sfx('coin')
    $('bank').parentElement.animate([{scale:1},{scale:1.21},{scale:1}],{duration:266})
  },
  toast(msg,duration=1.12){
    $('toast').textContent=msg
    $('toast').hidden=false
    toastEnd=run.time+duration
  }
}
const touch=matchMedia('(pointer: coarse)').matches
function switchMode(next){
  hold=pointer=null
  mode=next
  const home=next==='home'||next==='help'
  game.classList.toggle('home',home)
  $('picker').hidden=!home
  $('hud').hidden=home
  $('help').hidden=!home
  $('playerBtn').hidden=!home
  $('swap').hidden=next!=='over'
  $('pauseBtn').hidden=home
  $('curtain').hidden=next==='home'||next==='playing'
  game.querySelector('header').inert=!$('curtain').hidden
  $('picker').inert=!$('curtain').hidden
  document.activeElement?.blur()
}
function start(){
  sfx('start')
  run=new Run(player.plush,events,difficulty())
  run.bestBefore=best()
  events.score(0)
  $('hint').hidden=false
  $('hint').textContent=touch?'Tap to hop  •  Swipe to move':'Arrow keys or WASD to hop'
  $('combo').hidden=$('toast').hidden=true
  switchMode('playing')
  last=performance.now()
}
function home(){
  run=null
  sfx('choose')
  switchMode('home')
  waveStart=now
}
$('start').onclick=start
$('homeBtn').onclick=home

const profileDialog=$('profiles')
let editingSlot
function avatar(element,index){
  element.textContent=Array.from(players.names[index])[0].toUpperCase()
  element.style.backgroundColor=['#107665','#a53b55','#4164a5','#964e19','#82518d'][index%5]
}
function loadPlayer(){
  player=players.progress[players.active]
  const name=players.names[players.active]
  $('playerName').textContent=name
  $('playerBtn').title=$('playerBtn').ariaLabel='Switch player · '+name
  avatar($('playerBtn').querySelector('.avatar'),players.active)
  $('bank').textContent=player.buttons
  soundIcon()
  showRecord()
  choose(player.plush,true)
}
function selectPlayer(index){
  profileDialog.close()
  if(index===players.active)return
  players.select(index)
  loadPlayer()
  home()
}
function editPlayer(index){
  editingSlot=index
  const creating=index===players.names.length
  $('profileTitle').textContent=creating?'New player':'Rename player'
  $('savePlayer').textContent=creating?'Create':'Save'
  $('nameError').textContent=''
  $('playerList').hidden=$('addPlayer').hidden=true
  $('playerForm').hidden=false
  $('nameInput').value=players.names[index]??''
  $('nameInput').focus()
  $('nameInput').select()
}
function confirmRemoval(index){
  const name=players.names[index]
  $('profileTitle').textContent='Delete player?'
  $('deleteName').textContent=name
  $('lastPlayerNote').hidden=!players.onlyPlayer
  $('playerList').hidden=$('addPlayer').hidden=$('storageNote').hidden=true
  $('deletePrompt').hidden=false
  $('cancelDelete').focus()
  $('confirmDelete').onclick=()=>{
    const wasActive=index===players.active
    players.remove(index)
    if(wasActive){
      // End any rescue offer belonging to the removed player.
      loadPlayer()
      home()
    }
    listPlayers()
  }
}
function listPlayers(){
  $('profileTitle').textContent='Players'
  $('storageNote').textContent=players.persistent?'Progress saves in this browser.':'Storage unavailable. Progress lasts until you reload.'
  $('playerForm').hidden=$('deletePrompt').hidden=true
  $('playerList').hidden=$('addPlayer').hidden=$('storageNote').hidden=false
  $('playerList').replaceChildren()
  players.names.forEach((name,i)=>{
    if(!name)return
    const row=$('playerRow').content.firstElementChild.cloneNode(true)
    const entry=players.progress[i]
    const select=row.querySelector('.selectPlayer')
    const rename=row.querySelector('.rename')
    avatar(row.querySelector('.avatar'),i)
    select.setAttribute('aria-current',String(players.active===i))
    select.onclick=()=>selectPlayer(i)
    row.querySelector('bdi').textContent=name
    row.querySelector('small').textContent=toys[entry.plush].name+' · '+difficulties[entry.difficulty].name
    row.querySelector('.record').textContent=entry.best[entry.difficulty]
    row.querySelector('.balance').textContent=entry.buttons
    rename.title=rename.ariaLabel='Rename '+name
    rename.onclick=()=>editPlayer(i)
    const remove=row.querySelector('.deletePlayer')
    remove.title=remove.ariaLabel='Delete '+name
    remove.onclick=()=>confirmRemoval(i)
    $('playerList').append(row)
  })
  if(!profileDialog.open)profileDialog.showModal()
  $('playerList').querySelector('[aria-current=true]').focus()
}
$('playerBtn').onclick=$('swap').onclick=listPlayers
$('closeProfiles').onclick=()=>profileDialog.close()
$('addPlayer').onclick=()=>editPlayer(players.names.length)
$('cancelPlayer').onclick=$('cancelDelete').onclick=listPlayers
$('nameInput').oninput=()=>{$('nameError').textContent=''}
profileDialog.oncancel=event=>{
  if($('playerList').hidden){event.preventDefault();listPlayers()}
}
$('playerForm').onsubmit=event=>{
  event.preventDefault()
  const name=$('nameInput').value.trim().replace(/\s+/g,' ')
  const creating=editingSlot===players.names.length
  const error=players.setName(editingSlot,name)
  if(error){
    $('nameError').textContent=error
    $('nameInput').focus()
    return
  }
  if(creating)selectPlayer(editingSlot)
  else{
    if(editingSlot===players.active)loadPlayer()
    listPlayers()
  }
}
loadPlayer()

function modal(state,title,info,button,action){
  switchMode(state)
  $('title').textContent=title
  $('info').innerHTML=info
  $('accept').textContent=button
  $('accept').onclick=action
  $('homeBtn').hidden=state==='help'
}
function pause(){
  if(mode!=='playing'||run.dead)return
  run.queue.length=0
  sfx('click')
  modal('pause','Paused','<p>'+toys[player.plush].name+' has hopped <b>'+run.distance+'</b> '+(run.distance===1?'row':'rows')+' on '+difficulty().name+'.</p><p>Rescues used &nbsp; '+run.rescues+' / '+rescueCosts.length+'</p>','Resume',resume)
}
function resume(){
  switchMode('playing')
  last=performance.now()
  sfx('click')
}
$('pauseBtn').onclick=pause
$('help').onclick=()=>{
  sfx('click')
  modal('help','How to play',
    '<p>Hop as far as you can with the <b>arrow keys or WASD</b>. On touchscreens, tap to hop forward or swipe in any direction.</p>'+
    '<p>Dodge the cars. Flashing red lights warn you of the caterpillar express.</p>'+
    '<p>Ride yarn spools and turtles across rivers. Hop off before you drift away!</p>'+
    '<p>Chain <b>5 quick hops</b> for a bonus button. Each run lets you rescue your plush twice, first for <b>'+rescueCosts[0]+' buttons</b> and then for <b>'+rescueCosts[1]+'</b>.</p>',
    'Got it',home)
}
function over(){
  const reason={train:'Caught by the caterpillar express!',water:'Missed the landing!',drift:'Swept downstream!',car:'Caught in traffic!'}[run.dead]
  const cost=run.rescueCost
  const bank=player.buttons
  const rescue=cost===undefined?'<p>Both rescues used</p>':
    `<button id="mend" class="patch secondary" ${bank<cost?'disabled':''} aria-label="Rescue for ${cost} buttons">Rescue for ${cost} <i class="token"></i></button>
    <div class="rescueNote">${bank<cost?'You need '+(cost-bank)+' more':('Rescue '+(run.rescues+1)+' of '+rescueCosts.length)} &nbsp; • &nbsp; Balance ${bank}</div>`
  modal('over',run.distance>run.bestBefore?'New best!':'Oh, fluff!',
    '<p>'+reason+'</p><strong>'+run.distance+' '+(run.distance===1?'hop':'hops')+'</strong><p class="runTotals">'+difficulty().name+' best '+best()+' &nbsp;•&nbsp; <span>+'+run.earned+' <i class="token" role="img" aria-label="buttons"></i></span></p>'+
    rescue,'Play again',start)
  if(cost!==undefined)$('mend').onclick=()=>{
    if(mode!=='over')return
    const spent=run.revive(player.buttons)
    if(!spent)return
    player.buttons-=spent
    players.save()
    $('bank').textContent=player.buttons
    resume()
    events.toast('Mended!')
  }
}
function gameFrame(dt){
  if(hold&&run.time>hold.next&&!run.queue.length){
    run.move(...hold.dir)
    hold.next=run.time+.177
  }
  run.tick(dt,aspect)
  ortho(run.viewHeight)
  run.view(camera)
  stage.draw(renderer,camera,run.world)
  $('hint').hidden=!run.marker.visible
  $('combo').hidden=run.streak<2
  if(run.streak>=2)$('combo').textContent=run.streak+' in a row!'
  if(run.time>toastEnd)$('toast').hidden=true
  if(run.dead&&run.time-run.end>.685)over()
}

const directions={ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}
window.addEventListener('keydown',e=>{
  if($('profiles').open)return
  const k=e.code,dir=directions[k]
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if((k==='Space'||k==='Enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
  if(!dir&&!['Space','Enter','Escape','KeyP','KeyF','KeyM'].includes(k))return
  e.preventDefault()
  if(e.repeat)return
  if(k==='Escape'&&game.classList.contains('expanded')){game.classList.remove('expanded');syncFull();return}
  if(k==='KeyF')return $('full').click()
  if(k==='KeyM')return $('audio').click()
  const go=k==='Enter'||k==='Space'
  if(mode==='home'){
    if(dir?.[0])choose(player.plush+dir[0])
    else if(go)start()
  }else if(mode==='playing'){
    if(dir||k==='Space'){
      run.move(...(dir||[0,1]))
      hold={code:k,dir:dir||[0,1],next:run.time+.308}
    }else if(k==='Escape'||k==='KeyP')pause()
  }else if(go||(k==='Escape'&&mode!=='over')||(k==='KeyP'&&mode==='pause'))$('accept').click()
  else if(mode==='over'&&k==='Escape')home()
})
window.addEventListener('keyup',e=>{if(hold?.code===e.code)hold=null})
window.addEventListener('blur',()=>{hold=pointer=null;pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  pointer={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointercancel',()=>pointer=null)
canvas.addEventListener('pointerup',e=>{
  if(!pointer||!e.isPrimary)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  pointer=null
  if(mode==='home'){
    if(Math.abs(dx)>30)choose(player.plush-Math.sign(dx))
    else{waveStart=now;spin=1;sfx('choose')}
  }else if(mode==='playing'){
    if(Math.max(Math.abs(dx),Math.abs(dy))<19)run.move(0,1)
    else if(Math.abs(dx)>Math.abs(dy))run.move(Math.sign(dx),0)
    else run.move(0,-Math.sign(dy))
  }
})
})()
