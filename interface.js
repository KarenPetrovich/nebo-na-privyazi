'use strict';
let selected=0,previous='menu',mouseItems=[];
function panel(x,y,w,h,body='#102841',border='#ffc65a'){
  function cut(d,c){
    box(x+d+4,y+d,w-d*2-8,h-d*2,c);
    box(x+d+2,y+d+2,w-d*2-4,h-d*2-4,c);
    box(x+d,y+d+4,w-d*2,h-d*2-8,c);
  }
  cut(-2,night);cut(0,border);cut(1,body);
}
function wing(x,y,d){
  local(x,y,0,d);
  for(let i=0;i<3;i++){
    let w=33-8*i,t=i*4;
    poly(i===2?'#e58327':gold,[0,t,w,t,w-6,t+5,0,t+5],ink,2);
    box(1,t+1,w-4,1,cream);
  }end();
}
function heart(x,y,full){
  local(x,y);poly(full?red:'#35435a',[-8,-5,-5,-8,-2,-8,0,-6,3,-8,6,-8,9,-5,9,0,0,9,-8,0],ink,3.8);
  if(full){
    line('#ffac42',1.4,-7,-4,-4,-7,-1,-5,0,-4,4,-7,7,-5);
    poly('#b82429',[-7,-1,0,4,8,-2,7,1,0,8]);box(-5,-5,3,2,pale);
  }end();
}
function title(){
  function large(s,y,z){
    for(let i=6;i>=0;i--)txt(s,161,y+i,z,i>3?'#131a36':'#083756','center',3);
    txt(s,161,y+2,z,'#c46722','center',1);txt(s,161,y,z,gold,'center',1);
    let g=ctx.createLinearGradient(0,y,0,y+7*z);
    g.addColorStop(0,'#ffffe9');g.addColorStop(.52,'#fff0c1');g.addColorStop(.53,'#ffdc80');g.addColorStop(1,'#ffb137');
    label(s,161,y,z,g);
  }
  large('НЕБО',32,9);
  large('НА ПРИВЯЗИ',111,4);
  wing(46,57,-1);wing(276,57,1);
}
function hud(){
  panel(14,12,140,24);
  for(let i=0;i<6;i++)heart(30+i*22,24,i<hero.hp);
  panel(161,12,51,24);feather(173,24,.65);label(count+'/'+tokens.length,194,21,1,cream);
  panel(470,12,120,24);
  label('ТРОСЫ',493,21,1,cream);
  for(let i=0;i<3;i++){
    const x=523+23*i;
    dot(x,24,8,night);dot(x,24,6,i<stage?'#44ecbc':gold);dot(x,24,4,ink);
    if(i<stage)line('#63f4be',2,x-3,24,x,27,x+5,20);
    else line(cream,1.4,x-2,22,x+2,26);
  }
  panel(602,12,24,24);box(609,19,3,10,cream);box(616,19,3,10,cream);
  mouseItems.push([600,11,29,30,-1,pause]);
  const h=hero,a=locks[stage];if(!a||h.dead||h.operate)return;
  const near=closest(h.x,h.y-50);
  // A moving warning times the response to the actual incoming attack.
  const charging=foes.find(f=>f.active&&f.life>0&&f.state==='wind'&&abs(f.x-h.x)<395);
  const close=shots.some(b=>!b.good&&hypot(b.x-h.x,b.y-h.y+51)<95&&(b.x-h.x)*b.vx<0)
    ||foes.some(f=>f.active&&f.life&&f.state==='lunge'&&!f.did&&abs(f.x-h.x)<174&&(h.x-f.x)*f.dir>0);
  if(near?.king){
    panel(222,12,236,26);label('ВЛАДЫКА ГРОЗЫ',340,16,1,cream);
    box(229,27,222,6,night);box(229,27,222*near.life/near.max,6,near.enraged?red:'#4fe9ee');
  }
  const gauges=[['R',h.castCD/1.42,'#57eeff'],['Q',h.guardCD/.63,gold],['SHIFT',h.dashCD/.82,'#a6efb0']];
  for(let i=0;i<3;i++){
    let [key,cd,color]=gauges[i],x=16+i*47;
    box(x,43,43,16,'#0b2138de');label(key,x+21,46,1,cd?'#9ca8c6':pale);box(x,56,43*(1-cd),3,color);
  }
  let s='';
  if(h.riposte)s='ОТРАЖЕНО!   E  КОНТРУДАР';
  else if(close&&!h.guardCD&&!h.climb&&!h.hit&&h.attack?.name!=='guard')s='Q   ОТРАЗИТЬ СЕЙЧАС';
  else if(abs(h.x-a.x)<84&&h.base===a.car)s=alive().length?'ЗАМОК ПОД ТОКОМ   ·   ХИЩНИКИ  '+alive().length:'T   СНЯТЬ ТРОС';
  else if(charging&&!h.climb){
    const action={storm:'МОЛНИЯ    ВЫЙДИТЕ ИЗ ПОЛОСЫ ИЛИ НАЖМИТЕ SHIFT',high:'ВЫСОКИЙ БРОСОК    S  ПРИСЕСТЬ',low:'НИЗКИЙ БРОСОК    W  ПРЫЖОК ПРИ РЫВКЕ',swoop:'ПИКЕ    SHIFT  ПОДКАТ',bolt:'РАЗРЯД    Q  ПРИ ПОДЛЁТЕ',fan:'ЗАЛП    Q  ПРИ ПОДЛЁТЕ'};
    s=action[charging.move];
  }
  else if(noteTime>0)s=notice;
  else if(h.x<225&&!near)s='WASD   ДВИЖЕНИЕ    W  ПРЫЖОК    S  ПРИСЕСТЬ';
  else if(near&&h.x<1200)s='E  УДАР    F  ПОДСЕЧКА    R  РАЗРЯД    Q  ОТРАЖЕНИЕ';
  else if(h.x<1040&&h.x>630)s='W  ПРЫЖОК   ·   ДЕРЖИТЕ D ДЛЯ ЗАХВАТА КРАЯ';
  else if(h.base?.loft&&!near)s='S   СПУСТИТЬСЯ С НАСТИЛА';
  else if(h.x>1000&&h.x<1140&&!h.climb)s='ЗА ПЕРОМ   ·   ДЕРЖИТЕ W + D ПЕРЕД НАСТИЛОМ';
  else if(near?.ray&&stage<2)s='R  РАЗРЯД ПО МЕДУЗЕ    Q  ВЕРНУТЬ ЗАЛП';
  else if(abs(a.x-h.x)<354&&!alive().length)s='ПОДОЙДИТЕ К ЛЕБЁДКЕ   ·   T';
  else if(h.x<4100&&near)s='F  ПОДСЕЧКА    SHIFT  ПОДКАТ';
  if(s){
    const w=tw(s)+30;panel(320-w/2,319,w,25,s.endsWith('СЕЙЧАС')?'#087780':'#102841');label(s,320,328,1,cream);
  }
}
function settings(){return ['МУЗЫКА   '+(sound.m?'ВКЛ':'ВЫКЛ'),'ЗВУКИ   '+(sound.s?'ВКЛ':'ВЫКЛ')]}
function entries(){
  switch(mode){
  case 'menu':return ['НАЧАТЬ ПУТЬ','УПРАВЛЕНИЕ',...settings()];
  case 'pause':return ['ПРОДОЛЖИТЬ','УПРАВЛЕНИЕ',...settings(),'НАЧАТЬ ЗАНОВО','В МЕНЮ'];
  case 'lost':return ['С ТОЧКИ СОХРАНЕНИЯ','НАЧАТЬ ЗАНОВО','В МЕНЮ'];
  case 'won':return ['СЫГРАТЬ ЕЩЁ','В МЕНЮ'];
  case 'guide':return ['НАЗАД'];
  default:return [];
  }
}
function btns(x,y,w,step=26){
  entries().forEach((s,i)=>{
    const hi=i===selected,b=y+step*i;
    if(hi){
      panel(x,b,w,step-5,'#ffbf3d','#fff3ae');
      box(x+5,b+3,w-10,1,'#ffe99a');
      poly(ink,[x+12,b+6,x+18,b+10,x+12,b+14]);
    }
    const z=tw(s,2)<=w-40?2:1;
    label(s,x+w/2,b+(step-5-7*z)/2,z,hi?night:pale);
    mouseItems.push([x,b-2,w,step,i,()=>activate(i)]);
  });
}
function menu(){
  title();
  panel(338,159,275,177);
  for(let i of [346,605])for(let j of [167,328])dot(i,j,1.5,gold);
  label('ОСВОБОДИТЕ КИТА',476,175,2,gold);
  label('ОДОЛЕЙТЕ ХИЩНИКОВ И ОСВОБОДИТЕ ТРИ ТРОСА',476,201);
  box(363,218,226,1,'#486172');
  btns(364,229,224,25);
}
function guide(){
  panel(58,15,524,331);
  label('УПРАВЛЕНИЕ',320,32,2,gold);
  const items=[
    ['A  D   /   C','БЕГ   /   УДЕРЖИВАЙТЕ C ДЛЯ ШАГА'],
    ['W  /  SPACE','ПРЫЖОК   ·   W + D У КРАЯ НАСТИЛА ДЛЯ ПОДЪЁМА'],
    ['S','ПРИСЕСТЬ ИЛИ СПУСТИТЬСЯ С НАСТИЛА'],
    ['E','УДАР   ·   ДЕРЖИТЕ ДЛЯ СЕРИИ'],
    ['F','ПОДСЕЧКА'],
    ['R','РАЗРЯД ПО БЛИЖАЙШЕМУ ХИЩНИКУ'],
    ['Q','ОТРАЗИТЬ АТАКУ   ·   ЗАТЕМ E ДЛЯ ОТВЕТА'],
    ['SHIFT','ПОДКАТ   ·   ПРОСКОЛЬЗНУТЬ СКВОЗЬ ВРАГА'],
    ['T   /   ESC','СНЯТЬ ТРОС У ЛЕБЁДКИ   /   ПАУЗА']
  ];
  items.forEach(([a,b],i)=>{
    box(80,59+22*i,480,20,i%2?'#14334e':'#102c45');
    txt(a,94,66+22*i,1,gold);txt(b,231,66+22*i);
  });
  label('ХИЩНИКИ ПИТАЮТ ЗАМКИ ТОКОМ. ОДОЛЕЙТЕ ИХ, ЧТОБЫ СНЯТЬ ТРОС.',320,265,1,cream);
  label('ПЕРЬЯ ЛЕЧАТ. ПОСЛЕ КАЖДОЙ ЛЕБЁДКИ ПУТЬ СОХРАНЯЕТСЯ.',320,280,1,cream);
  btns(218,303,204);
}
function ui(){
  mouseItems=[];
  if(mode==='play'){hud();return}
  if(mode==='menu'){menu();return}
  if(mode==='outro'){
    const v=smooth(finish/.55)*20;
    box(0,0,W,v,night);box(0,H-v,W,v,night);return;
  }
  box(0,0,W,H,'#06162d72');
  if(mode==='guide')guide();
  if(mode==='pause'){
    panel(163,58,314,245);label('ПАУЗА',320,82,2,gold);
    label('ОТПУЩЕНО ТРОСОВ   '+stage+' / 3',320,110);
    btns(193,133,254);
  }
  if(mode==='lost'){
    panel(149,88,342,181);label('ПОПЫТКА НЕ УДАЛАСЬ',320,115,2,gold);
    label('ОТПУЩЕНО ТРОСОВ   '+stage+' / 3',320,147);btns(191,171,258);
  }
  if(mode==='won'){
    panel(165,80,344,203);label('КИТ НА СВОБОДЕ!',337,104,2,gold);
    label('ВДАЛИ ЗВУЧИТ ЕГО ПРОЩАЛЬНАЯ ПЕСНЯ',337,135);
    label('ВРЕМЯ  '+floor(elapsed/60)+':'+String(floor(elapsed%60)).padStart(2,'0')+'    ПОПЫТОК  '+(tries+1),337,158);
    label('ПЕРЬЯ   '+count+'/'+tokens.length+'   ОТРАЖЕНИЙ  '+deflects,337,179,1,gold);
    btns(218,208,238,29);
  }
}
