'use strict';
// Durations of authored clips. The input buffer bridges hit-stop, recovery and turning.
const lengths={cut:.32,rise:.36,smash:.53,cast:.39,guard:.425,sweep:.37,slide:.4};
function bufferAction(h){
  const next=tap('ShiftLeft','ShiftRight')?'slide':tap('KeyQ')?'guard':
    tap('KeyF')?'sweep':tap('KeyR')?'cast':tap('KeyE')?'cut':'';
  if(next){
    if(next==='cut'&&h.buffer&&h.next!=='cut')return;
    h.next=next;
    // A quick tap during an ongoing cut should survive through its recovery.
    const queued=(next==='sweep'||next==='cast'&&!h.castCD)&&h.attack;
    h.buffer=queued?max(.185,(1-h.attack.u)*lengths[h.attack.name]+.045):.185;
  }
}
function actionFrame(h){
  let a=h.attack;
  const [offset,n]=frames.seq[(!h.grounded&&frames.seq['air'+a.name]?'air':'')+a.name];
  return offset+round(a.u*(n-1));
}
function actions(h,dt,dir){
  bufferAction(h);
  if(h.attack){
    const a=h.attack;a.u+=dt/lengths[a.name];
    if(a.u>=1)h.attack=null;
  }
  if(!h.chain)h.combo=0;
  // A held attack can start a new link. Explicit inputs always take priority.
  if((!h.attack||h.riposte&&h.attack.name==='guard')&&!h.buffer&&down('KeyE')&&!h.hit&&!h.windup){h.next='cut';h.buffer=.08}
  if(!h.buffer||h.hit||h.windup)return;
  const cancel=h.attack&&h.attack.u>.32&&(h.next==='slide'||h.next==='guard')&&h.attack.name!=='slide';
  if(h.turn>.104)return;
  if(h.attack&&!cancel&&!(h.riposte&&h.attack.name==='guard'))return;
  let name=h.next;
  if(name==='guard'&&h.guardCD||name==='slide'&&(h.dashCD||!h.grounded)||name==='cast'&&h.castCD)return;
  if(name==='sweep'&&!h.grounded)return;
  if(name==='cut'){
    if(h.riposte)name='smash';
    else{name=['cut','rise','smash'][h.combo];h.combo=(h.combo+1)%3;h.chain=.87}
  }
  if(dir)h.face=dir;
  if(name==='slide'){h.dashCD=.82}
  else if(name==='guard'){h.guardCD=.63;sound.cue('clang',.32)}
  else if(name==='cast'){h.castCD=1.42;sound.cue('shock',.48)}
  else sound.cue('slash',name==='smash'?.95:.63);
  const aim=closest(h.x,h.y-43);
  if(aim&&name!=='slide'&&!dir&&abs(aim.x-h.x)<272)h.face=sign(aim.x-h.x)||h.face;
  h.attack={name,into:stridePose(h),u:0,id:++serial,hit:new Set(),boost:!!h.riposte};
  if(name!=='guard')h.riposte=0;
  h.buffer=h.accelerate=h.brake=h.turn=h.land=0;h.alert=1.65;
}
function closest(x,y){
  let ans,dist=Infinity;
  for(let f of foes)if(f.active&&f.life>0){
    let d=hypot(f.x-x,f.y-y);if(d<dist){dist=d;ans=f}
  }
  return ans;
}
function resetFoe(f){
  f.king=f.kind==='king';f.ray=f.kind==='ray';
  f.enraged=false;f.max=f.king?32:f.ray?7:6;
  Object.assign(f,{x:f.start,y:f.car.y-112,life:f.max,active:false,t:0,turns:0,dir:-1,flash:0,wake:0,
    state:'patrol',move:'',sx:0,sy:0,tx:0,ty:0,stagger:0,heading:PI,swim:f.id,coil:0,bite:0,staggerPose:0,boltTime:0,fall:null,turnFrom:-1,did:false,vx:0,vy:0,attackCount:0});
}
function state(f,n){
  f.state=n;f.t=0;f.did=false;f.sx=f.x;f.sy=f.y;
}
function shoot(x,y,tx,ty,speed,good,damage,ang=0){
  const t=Math.atan2(ty-y,tx-x)+ang;
  shots.push({x,y,vx:speed*cos(t),vy:speed*sin(t),good,damage,life:good?1.05:2.55});
}
// Defeat releases the lock immediately. The body keeps moving under its
// own inertia even if the player operates the winch or leaves this section.
function knockOut(f,force){
  const side=sign(f.x-hero.x)||hero.face,face=f.heading>PI/2?-1:1;
  const g=f.king?455:f.ray?450:795;
  const impulse=(f.king?222:f.ray?185:229)*(force?1.09:1);
  const clip=fauna[f.enraged?'thunder':f.kind].sets.fall;
  const cycle=TAU/clip[2],turn=face===1?f.heading:PI-f.heading;
  // Finish the interrupted stroke in the nearest entry pose of the roll.
  // At t=0 (hit-stop) the exact pose that received the blow stays on screen.
  f.fall={g,face,behind:null,rollTime:f.king?1.18:f.ray?1.02:.76,
    settle:.083+turn*.067,heading:f.heading,swim:f.swim,
    target:round((f.swim+.38)/cycle)*cycle,
    coil:f.coil,bite:f.bite,stagger:f.staggerPose};
  state(f,'fall');f.active=false;f.boltTime=0;
  f.vx=side*(f.king?126:f.ray?136:174)*(force?1.18:1)+clamp(f.vx*.12,-22,22);
  f.vy=-min(impulse,sqrt(2*g*max(3,f.y-68)));
  sound.cue('boom',f.king?1.16:.53);
}
function fallStep(f,dt){
  const a=f.fall;
  f.t+=dt;f.flash=max(0,f.flash-dt);
  const u=smooth(f.t/a.settle);
  f.heading=mix(a.heading,a.face===1?0:PI,u);
  f.swim=mix(a.swim,a.target,u);
  // A full lunge is already stretched out. Rewinding it to its coiled
  // wind-up here would snap the tail forward just before the fall.
  f.coil=a.coil*(1-u);f.staggerPose=a.stagger*(1-u);
  f.bite=mix(a.bite,a.bite>.5?1:0,u);
  f.x+=f.vx*dt;f.y+=(f.vy+a.g*dt*.5)*dt;
  f.vx+=(-69-wind*86-f.vx)*dt*(f.ray?1.26:.88);
  f.vy+=a.g*dt;
  if(f.vy>=0&&f.t>=a.settle&&a.behind===null)a.behind=clearOfTrain(f);
  // The tail can trail well above the centre. Retire only once even the
  // tallest pose has cleared the viewport, including camera shake.
  if(f.y>H+(f.king?160:110)){f.state='gone';f.fall=null}
}
function hitEnemy(f,power,force=false,from=0){
  if(f.life<=0)return;
  f.life=max(0,f.life-power);f.flash=.14;shake=max(shake,force?4:2.2);hitStop=max(hitStop,force?.069:.035);
  burst(f.x,f.y,!f.life?(f.king?24:14):force?21:10,f.ray?'#ce9bff':f.king&&!f.enraged?'#6ae3ff':'#ffb743',1.05);
  sound.cue(force?'ring':'clang',force?.72:.66);
  if(!f.life){
    knockOut(f,force);score++;
    if(!alive().length){say('ЗАМОК ОБЕСТОЧЕН  ·  К ЛЕБЁДКЕ',2.2);shots.length=0}
    return;
  }
  if(force||(!f.king&&f.state!=='lunge'&&from===1)){
    state(f,'stun');f.stagger=force?(f.king?.68:.88):.29;
    f.vx=sign(f.x-hero.x)*(force?114:52);
  }
  if(f.king&&f.life<=14&&!f.enraged){
    f.enraged=true;f.turns=0;state(f,'enrage');sound.cue('roar');say('ВЛАДЫКА ГРОЗЫ  ·  ВТОРАЯ БУРЯ');
  }
}
function damage(f,bolt){
  const h=hero,a=h.attack;
  if(h.dead||h.operate||h.climb||a?.name==='slide'&&a.u>.09&&a.u<.87)return;
  let x=bolt?bolt.x:f.x;
  if(a?.name==='guard'&&a.u>=.028&&a.u<.68){
    h.riposte=.94;h.castCD=0;h.inv=.47;deflects++;h.face=sign(x-h.x)||h.face;
    burst(h.x+h.face*32,h.y-49,19,'#88ffff',1.2);hitStop=.087;shake=3;sound.cue('ring');
    if(bolt){
      const target=closest(x,bolt.y);
      if(target)shoot(x,bolt.y,target.x,target.y,590,true,5);
    }else hitEnemy(f,3,true);
    return;
  }
  if(h.inv>0)return;
  h.hp--;h.inv=1.24;h.hit=.31;h.attack=null;h.chain=h.buffer=h.windup=0;
  h.vx=sign(h.x-x)*88;h.grace=0;
  sound.cue('hurt');shake=5;flash=.18;hitStop=.057;burst(h.x,h.y-44,10,red);
  if(!h.hp){h.dead=.001;tries++}
}
function strike(h){
  const a=h.attack;
  if(!a||['slide','guard'].includes(a.name))return;
  const [off,x,y,bx,by,tx,ty]=frames.marks[actionFrame(h)];
  if(a.name==='cast'){
    if(a.u>.465&&!a.fired){
      a.fired=true;
      const f=closest(h.x,h.y-54);
      let X=h.x+h.face*42,Y=h.y-53;
      if(f&&abs(f.x-h.x)<430){
        shoot(X,Y,f.x+clamp(f.vx*.12,-27,27),f.y+clamp(f.vy*.12,-17,17),590,true,a.boost?5:2);
      }else shoot(X,Y,X+200*h.face,Y,590,true,2);
      burst(X,Y,7,'#77f9fb');sound.cue('bolt');
    }
    return;
  }
  if(a.u<.295||a.u>.78)return;
  let power=a.name==='smash'?4:a.name==='sweep'?2:2;
  for(let f of foes){
    if(f.life<=0||!f.active||a.hit.has(f))continue;
    const dx=(f.x-h.x)*h.face,dy=f.y-h.y;
    // Test the swept blade and its guard against the body volume, not the tail.
    let px=tx-bx,py=ty-by,u=clamp(((dx-bx)*px+(dy-by)*py)/(px*px+py*py+1));
    let near=hypot(dx-bx-u*px,dy-by-u*py);
    const reach=f.king?43:f.ray?34:29;
    if(dx<-19||near>reach&&!(dx<47&&abs(dy+45)<reach+2))continue;
    a.hit.add(f);hitEnemy(f,power+(a.boost?2:0),a.name==='smash'||a.boost||a.name==='sweep',1);
  }
}
function telegraph(f){
  let h=hero;
  f.dir=sign(h.x-f.x)||-1;
  let list=f.ray?['bolt','fan','swoop']:f.king?(f.enraged?['storm','fan','low','swoop','high']:['high','storm','fan','low','swoop']):['high','low','swoop'];
  f.move=list[f.turns++%list.length];
  if(abs(h.x-f.x)<85&&f.ray)f.move='swoop';
  f.dur=(f.king&&f.enraged?.57:.8)+(f.move==='fan'?.19:0);
  f.tx=h.x;f.ty=h.y-(f.move==='low'?16:f.move==='high'?69:45);
  if(f.move==='storm'){f.dur=f.enraged?.98:1.21;f.ty=h.base.y}
  state(f,'wind');f.attackCount++;sound.cue(f.move==='fan'||f.move==='bolt'?'shock':f.king?'roar':'snarl',.64);
}
function enemy(f,dt){
  const h=hero;f.t+=dt;
  f.swim+=dt*(f.state==='lunge'?9.5:f.ray?4.65:f.king?4.3:6.25);
  f.boltTime=max(0,f.boltTime-dt);
  const poised=f.state==='wind'?smooth(f.t/f.dur):f.state==='enrage'?sin(PI*f.t/1.17):0;
  f.coil=toward(f.coil,poised,dt*4.4);
  f.bite=toward(f.bite,f.state==='lunge'?1:0,dt*6.5);
  f.staggerPose=toward(f.staggerPose,f.state==='stun'&&f.t<.15?1:0,dt*8.6);
  if(f.heading===0||f.heading===PI)f.turnFrom=f.heading===0?1:-1;
  f.heading=toward(f.heading,f.dir===1?0:PI,dt*(f.king?6.6:9.4));
  f.flash=max(0,f.flash-dt);
  let dx=h.x-f.x,dist=abs(dx),t=f.t,s=sign(dx)||-1,
    eta=f.king&&f.enraged?1.36:1;
  if(!f.active){
    f.y=f.car.y-115+sin(time*2.7+f.id)*12;f.x=f.start+cos(time*1.52+f.id)*27;
    if(f.area!==stage||h.x<f.start-(f.king?385:f.start<510?222:335))return;
    f.active=true;state(f,'hunt');f.dir=s;
    if(f.king){say('ВЛАДЫКА ГРОЗЫ',1.8);sound.cue('roar')}
  }
  let ox=f.x,oy=f.y;
  if(f.state==='flank'){
    const u=clamp(t/1.26);
    f.x=mix(f.sx,h.x+f.dir*146,smooth(u));
    f.y=mix(f.sy,h.y-84,smooth(u))-sin(u*PI)*102;
    if(u>=1){f.dir=-f.dir;state(f,'hunt')}
  }else if(f.state==='hunt'){
    f.dir=s;
    const crowd=foes.some(o=>o!==f&&o.life&&o.active&&sign(h.x-o.x)===s&&o.start<f.start);
    if(crowd&&!f.king&&dist<270&&t>.24&&h.x+s*146>38&&
      !foes.some(o=>o!==f&&o.active&&o.life&&(o.state==='flank'||sign(h.x-o.x)!==s))){
      state(f,'flank');return;
    }
    const rank=crowd?foes.filter(o=>o!==f&&o.life&&o.active&&sign(h.x-o.x)===s&&o.start<f.start).length:0;
    let goalX=clamp(h.x-s*((f.ray?199:145)+rank*57),28,cars.at(-1).r-35);
    const goalY=max(68,h.y-(f.ray?112:70)-sin(t*3+f.id)*16-rank*34);
    f.x=toward(f.x,goalX,dt*(dist>293?295:105)*eta);
    f.y=toward(f.y,goalY,dt*148);
    let busy=foes.some(o=>o!==f&&o.life&&o.active&&(o.state==='wind'&&o.t<.51||o.state==='lunge'));
    if(!busy&&dist<310&&t>(.43+(f.ray?.37:.11))/eta&&h.y<310)telegraph(f);
  }else if(f.state==='wind'){
    let u=clamp(t/f.dur);
    if(f.move==='storm'){
      if(u<.43){f.tx=h.x;f.ty=h.base.y}
      f.y=mix(f.sy,116,smooth(u*1.6));f.x=mix(f.sx,h.x-f.dir*192,smooth(u*.77));
      if(u>=1){
        f.boltX=f.tx;f.boltY=f.ty;f.boltTime=.25;
        shake=3;burst(f.tx,f.ty,16,f.enraged?'#ff8b23':'#27edff');
        sound.cue('bolt');sound.cue('boom',.43);
        if(abs(h.x-f.tx)<26&&h.y-87<f.ty)damage(f);
        if(f.life)state(f,'recover');
      }
    }else{
    const ranged=f.move==='fan'||f.move==='bolt';
    if(u<.5){
      f.tx=h.x+clamp(h.vx*.18,-27,27);
      f.ty=h.y-(f.move==='low'?16:f.move==='high'?69:46);
    }
    f.x=f.sx-26*f.dir*smooth(u);f.y=mix(f.sy,ranged?f.sy-14:f.move==='swoop'?max(56,f.ty-114):f.ty,smooth(u));
    if(u>=1){
      if(ranged){
        let spread=f.move==='fan'?1:0;
        for(let i=-spread;i<=spread;i++)shoot(f.x,f.y,f.tx,f.ty,(f.king?242:204)*eta,false,1,.235*i);
        sound.cue('bolt',.87);state(f,'recover');
      }else{
        f.tx+=f.dir*107;
        f.dur=clamp(abs(f.x-f.tx)/505,.34,.82)/eta;
        state(f,'lunge');sound.cue('slash',.83);
      }
    }
    }
  }else if(f.state==='lunge'){
    let u=clamp(t/f.dur);
    f.x=mix(f.sx,f.tx,u);
    f.y=f.move==='swoop'?mix(f.sy,f.ty+19,sin(PI*.76*u)):mix(f.sy,f.ty,u);
    const low=h.duck>.66||h.attack?.name==='sweep';
    if(!f.did&&abs(h.x-f.x)<(f.king?39:28)&&f.y>h.y-(low?56:91)&&f.y<h.y+4){
      f.did=true;damage(f);
    }
    if(f.state==='lunge'&&u>=1)state(f,'recover');
  }else if(f.state==='recover'){
    f.dir=s;
    f.x=toward(f.x,mix(f.sx,h.x-s*(f.ray?163:77),smooth(t/1.26)),275*dt);
    f.y=toward(f.y,mix(f.sy,h.y-58,smooth(t/.65))+sin(t*6)*4,212*dt);
    if(t>1.0/eta)state(f,'hunt');
  }else if(f.state==='stun'){
    f.x+=f.vx*dt;f.vx*=.96;f.y=mix(f.sy,h.y-56,smooth(t/.35));
    if(t>f.stagger)state(f,'hunt');
  }else if(f.state==='enrage'){
    f.y=mix(f.sy,118,smooth(t/.65));f.x=toward(f.x,h.x-s*178,dt*196);
    if(t>1.17)state(f,'hunt');
  }
  // A lethal parry during this tick already supplied the outgoing velocity.
  if(!f.life)return;
  f.x=clamp(f.x,23,cars.at(-1).r+56);f.y=clamp(f.y,43,302);
  if(f.state!=='stun'){f.vx=(f.x-ox)/dt;f.vy=(f.y-oy)/dt}

}
function combat(dt){
  const h=hero;
  strike(h);
  for(let f of foes)if(f.life&&f.area===stage&&(f.active||abs(f.start-h.x)<650))enemy(f,dt);
  for(let i=shots.length-1;i>=0;i--){
    let b=shots[i];if(!b)continue;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.good){
      let f=closest(b.x,b.y);
      if(f&&hypot(f.x-b.x,f.y-b.y)<(f.king?43:32)){
        b.life=0;hitEnemy(f,b.damage,b.damage>=5);
      }
    }else if(abs(b.x-h.x)<17&&b.y>h.y-(h.duck>.6?54:91)&&b.y<h.y+3){
      b.life=0;damage(null,b);
    }
    if(b.life<=0)shots.splice(i,1);
  }
}
