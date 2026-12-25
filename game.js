'use strict';
let loaded=false;
function pause(){
  if(mode!=='play')return;
  input.clear();pressed.clear();mode='pause';selected=0;sound.paused(true);
}
function activate(i){
  const paused=mode==='pause'||mode==='guide'&&previous==='pause';
  if(!paused||mode==='pause'&&i>=4){sound.wake();sound.cue('ui')}
  input.clear();pressed.clear();selected=0;
  if(mode==='guide'){mode=previous;selected=1;return}
  if(mode==='menu'||mode==='pause'){
    if(i===1){previous=mode;mode='guide';return}
    if(i===2||i===3){sound.toggle(i===2);selected=i;return}
    if(mode==='pause'&&i===0){sound.paused(false);mode='play';return}
  }
  if(mode==='lost'&&i===0){
    spawn();mode='play';sound.sync();return;
  }
  begin(!((mode==='pause'&&i===5)||(mode==='lost'&&i===2)||(mode==='won'&&i===1)));
}
function key(e){
  if(e.altKey||e.metaKey||!loaded||e.ctrlKey)return;
  const k=e.code;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','NumpadEnter','KeyF','KeyT','KeyS','KeyA','KeyW','KeyD','Escape','KeyR','KeyQ','KeyE','KeyC','ShiftLeft','ShiftRight'].includes(k))e.preventDefault();
  else return;
  if(e.repeat)return;
  if(mode==='play'){
    if(k==='Escape'){pause();return}
    input.add(k);pressed.add(k);return;
  }
  if(mode==='outro')return;
  if(k==='Escape'){
    if(mode==='guide'||mode==='pause')activate(0);
    return;
  }
  const n=entries().length;
  if(k==='Enter'||k==='Space'||k==='NumpadEnter'||k==='KeyE')activate(selected);
  if(k==='ArrowDown'||k==='ArrowUp'||k==='KeyW'||k==='KeyS'){
    selected=mod(selected+(k==='ArrowDown'||k==='KeyS'?1:-1),n);sound.cue('ui',.35);
  }
}
addEventListener('keydown',key);
addEventListener('keyup',e=>input.delete(e.code));
function mouse(e){
  const r=screenEl.getBoundingClientRect();
  const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  let b=mouseItems.find(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h);
  screenEl.style.cursor=b?'pointer':'default';
  if(b&&b[4]>=0)selected=b[4];
  return b;
}
screenEl.addEventListener('mousemove',mouse);
screenEl.addEventListener('click',e=>{let b=mouse(e);if(b)b[5]()});
addEventListener('blur',()=>{input.clear();pressed.clear();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function render(){
  world();ui();
}
const step=1/120;
let lastTime=0,carry=0;
function frame(stamp){
  carry+=min(.085,(stamp-lastTime)*.001);lastTime=stamp;
  while(carry>=step){
    if(['menu','play','outro','won'].includes(mode))tick(step);
    carry-=step;pressed.clear();
  }
  render();requestAnimationFrame(frame);
}
loadArt().then(()=>{
  build();begin(false);loaded=true;
  document.querySelector('#wait').hidden=true;
  requestAnimationFrame(frame);
}).catch(err=>{
  document.querySelector('#wait').textContent='Не удалось загрузить игру. Распакуйте всю папку и откройте игру снова.';
  console.error(err);
});
