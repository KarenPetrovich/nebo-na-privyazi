'use strict';
// A train section consists of connected roofs, lowered freight decks and open couplings.
// A short gap has a physical gangway. The tall walkable lips are marked with ladders.
const plan=[
  [251,548,0,'pass','wind:66 red:467'],
  [251,420,22,'power','spark:194:55'],
  [280,435,48,'freight','loft:210 spark:217:149 red:340'],
  [218,495,32,'pass','wind:89'],
  [248,500,49,'pass','ray:228'],
  [248,502,19,'power','red:156 lock:370'],
  [272,365,45,'freight','loft:187 spark:214:150'],
  [234,486,36,'pass','ray:285'],
  [234,418,21,'power','red:285 wind:56'],
  [282,514,55,'freight','loft:273 spark:276:154'],
  [210,488,33,'power','ray:180'],
  [243,555,54,'pass','red:276 spark:418:64'],
  [243,520,20,'power','ray:172 lock:388'],
  [283,440,52,'freight','wind:74 loft:240 spark:266:153'],
  [215,501,36,'pass','red:211 red:445'],
  [215,400,19,'power','wind:68'],
  [255,474,62,'pass','ray:238 spark:340:74'],
  [284,464,48,'freight','red:184 loft:325 spark:355:148'],
  [236,473,37,'power','wind:141'],
  [236,622,18,'engine','king:233 lock:481']
];
const cars=[],ground=[],objects=[],foes=[],locks=[],bits=[],tokens=[],shots=[],lines=[];
let count=0,checkpoint,tries=0,elapsed=0,wind=0,hitStop=0,liftCamera=0,score=0,deflects=0,serial=0;
function build(){
  let prev=0,area=0;
  plan.forEach(([y,w,gap,type,stuff],id)=>{
    const x=prev+gap,c={x,y,w,r:x+w,type,gap,id,area};
    if(gap&&gap<30)ground.push({x:prev-1,r:x+1,y,bridge:true});
    cars.push(c);ground.push(c);prev=c.r;
    for(const entry of stuff.split(' ')){
      const [kind,offset,high]=entry.split(':'),a={x:x+Number(offset),y,kind,car:c,id:objects.length,area};
      if(kind==='spark'){a.y-=Number(high);tokens.push(a)}
      if(kind==='loft'){
        // The narrow maintenance roof is one-way. Running underneath is always possible.
        ground.push({x:a.x-98,r:a.x+98,y:y-106,loft:true});
      }
      if(kind==='lock'){a.n=area++;locks.push(a)}
      if(['red','ray','king'].includes(kind)){a.start=a.x;foes.push(a)}
      objects.push(a);
    }
  });
}
function spawn(){
  let {x,y,base}=checkpoint;
  hero={x,y,vx:0,vy:0,face:1,hp:6,base,grounded:true,last:base,grace:.1,
    gait:0,run:0,duck:0,land:0,turn:0,reach:0,back:1,inv:0,hit:0,edge:0,still:0,brake:0,accelerate:0,
    attack:null,buffer:0,next:'',up:0,dead:0,climb:null,operate:null,combo:0,chain:0,alert:0,
    dashCD:0,castCD:0,guardCD:0,drop:0,riposte:0,actionTime:0,windup:0,air:0,push:0};
  cam=max(0,x-199);hitStop=0;bits.length=shots.length=lines.length=0;shake=flash=noteTime=liftCamera=0;
  for(let f of foes)if(f.area>=stage)resetFoe(f);
  for(let a of tokens)if(a.area>=stage)a.got=false;
  count=tokens.filter(a=>a.got).length;
  score=checkpoint.score;deflects=checkpoint.deflects;
}
function begin(start=true){
  stage=clock=finish=count=elapsed=tries=score=deflects=0;wind=0;notice='';noteTime=0;
  checkpoint={x:156,y:cars[0].y,base:cars[0],score:0,deflects:0};
  for(let a of locks)a.open=0;
  spawn();mode=start?'play':'menu';sound.sync();
}
function burst(x,y,n,color,power=1){
  for(let i=0;i<n;i++){
    const a=TAU*Math.random(),v=(50+Math.random()*110)*power;
    bits.push({x,y,vx:cos(a)*v-25,vy:sin(a)*v-36,left:.2+Math.random()*.44,c:i%3===0?cream:color});
  }
}
function say(s,d=2.4){notice=s;noteTime=d}
function alive(){return foes.filter(f=>f.area===stage&&f.life>0)}
function endLock(a){
  stage++;a.open=.001;
  checkpoint={x:a.x+33,y:a.y,base:a.car,score,deflects};
  hero.hp=6;hero.inv=1;shake=3;
  burst(a.x,a.y-40,19,gold);sound.cue('call');
  if(stage===3){mode='outro';finish=0;noteTime=0;hero.face=1}
  else say(stage===1?'ПЕРВЫЙ ТРОС СНЯТ  ·  ПУТЬ СОХРАНЁН':'ПОСЛЕДНИЙ ТРОС  ·  К ЛОКОМОТИВУ!',2.6);
  sound.sync();
}
function operate(a){
  const h=hero;
  if(!a||h.base!==a.car||!h.grounded||abs(h.x-a.x)>85)return;
  if(alive().length){say('ЗАМОК ПОД ТОКОМ  ·  ОДОЛЕЙТЕ ХИЩНИКОВ',1.8);return}
  h.operate={a,t:0,walking:true};h.turn=h.duck=h.hit=h.land=h.brake=h.accelerate=0;h.attack=null;
  h.buffer=h.up=h.alert=h.vy=0;
}
function walk(h,x,dt){
  const dist=abs(x-h.x),pace=abs(h.vx);
  let length=h.duck>.65?43:pace<106?62:118;
  const phase=h.gait;
  h.gait=mod(h.gait+dist/length,1);h.x=x;
  if(floor(phase*2)!==floor(h.gait*2))sound.cue('step',min(.84,pace/210));
}
function stridePose(h){
  if(!h.grounded||h.turn||h.brake||h.land>.06||abs(h.vx)<108||h.attack||h.duck>.1)return '';
  return 'from'+(round(h.gait*8)%8);
}
function changeFace(h,dir){
  if(dir&&h.face!==dir&&h.turn<=0){
    h.intoTurn=stridePose(h);h.back=h.face;h.turn=.21;
  }
}
function motion(dt){
  const h=hero;
  for(let t of ['inv','hit','land','buffer','grace','up','turn','chain','alert','dashCD','castCD','guardCD','drop','riposte','accelerate','brake'])h[t]=max(0,h[t]-dt);
  if(h.turn>0&&h.turn<.104)h.face=-h.back;
  h.still=h.grounded&&!h.turn&&!h.duck&&!h.hit&&!h.operate&&!h.attack&&!h.dead&&!h.alert&&abs(h.vx)<1?h.still+dt:0;
  if(h.dead){
    h.dead+=dt;
    if(h.y<=H+65){h.vy+=960*dt;h.y+=dt*h.vy;if(h.y>=h.last.y&&h.x>=h.last.x&&h.x<=h.last.r){h.y=h.last.y;h.vy=0}}
    if(h.dead>1.17){mode='lost';input.clear();selected=0}return;
  }
  if(h.climb){
    const c=h.climb;c.t+=dt;
    const u=c.t/.59;
    h.x=c.edge+mix(-14,22,smooth((u-.35)/.65))*h.face;
    h.y=c.base.y+84*(1-smooth((u-.19)/.81));
    if(u>=1){h.climb=null;h.grounded=true;h.base=h.last=c.base;h.land=.065;sound.cue('step')}
    return;
  }
  if(h.operate){
    const op=h.operate,target=op.a.x-50;
    if(op.walking){
      let dir=sign(target-h.x);
      if(h.turn>0)return;
      if(dir&&dir!==h.face){changeFace(h,dir);return}
      if(dir){h.vx=dir*89;walk(h,toward(h.x,target,89*dt),dt);return}
      h.vx=0;
      if(h.face<0){changeFace(h,1);return}
      op.walking=false;
    }
    op.t+=dt;
    if(op.t>.5&&!op.triggered){op.triggered=true;sound.cue('lever',.7)}
    if(op.t>.76&&!op.a.open){detach(op.a);op.a.open=.001;sound.cue('windup',.84)}
    if(op.t>1.64){endLock(op.a);h.operate=null}
    return;
  }
  const dir=+down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),low=down('ArrowDown','KeyS');
  if(tap('KeyT')&&!h.hit){operate(locks[stage]);if(h.operate)return}
  if(tap('Space','ArrowUp','KeyW'))h.up=.135;
  if(h.base?.loft&&low&&h.grounded){h.drop=.26;h.up=h.grace=0;h.grounded=false;h.vy=54}
  actions(h,dt,dir);
  const a=h.attack,dash=a?.name==='slide',duck=low&&!a&&h.grounded;
  h.duck=toward(h.duck,duck?1:0,dt*7.7);
  if(h.grounded&&h.drop<=0)h.grace=.106;
  if(!h.hit){
    if(dir&&!a&&h.grounded)changeFace(h,dir);
    const speed=duck?68:down('KeyC')?82:196;
    let desired=dir*speed*(dir>0?1-.06*wind:1);
    if(a&&h.grounded){
      desired=dash?h.face*(85+345*sin(a.u*PI)):a.name==='guard'?0:
        h.face*(a.name==='cast'?0:78*sin(a.u*PI))+dir*17;
    }
    if(!a&&abs(h.vx)<1&&dir&&h.grounded&&!h.turn&&!h.duck){h.accelerate=.144;h.brake=0;h.gait=down('KeyC')?.02:.971}
    if(!dir&&h.grounded&&!a&&abs(h.vx)>100&&!h.brake){h.intoBrake=stridePose(h);h.brake=.22}
    if(dir||a||duck)h.brake=0;
    if(duck)h.accelerate=0;
    h.vx=toward(h.vx,h.turn>.108?0:desired,(dash?4600:h.grounded?1390:755)*dt);
    if(h.up&&h.grace&&!dash&&!h.windup&&(!a||a.u>.72)){
      h.takeoff=stridePose(h);h.windup=.054;h.up=h.duck=h.land=h.accelerate=h.brake=0;
    }
    if(h.windup>0){
      h.windup=max(0,h.windup-dt);
      if(!h.windup){
        h.grounded=false;h.vy=-309;h.grace=0;h.air=0;
        sound.cue('jump');burst(h.x,h.y,3,cream,.28);
      }
    }
  }
  const oldX=h.x,oldY=h.y,limit=locks[stage];
  let x=clamp(oldX+h.vx*dt,12,limit?limit.x+64:cars.at(-1).r-20);
  if(h.grounded&&!h.hit&&(!dir||a)&&!h.base.loft&&!h.base.bridge){
    const lip=x>h.base.r-3?h.base.r:x<h.base.x+3?h.base.x:null;
    if(lip&&!ground.some(g=>g!==h.base&&abs(g.y-h.base.y)<4&&g.x<=lip+2&&g.r>=lip-2)){
      x=clamp(x,h.base.x+1,h.base.r-1);
      if(dash)h.vx=0;
    }
  }
  h.vy+=dt*(h.vy<0&&!down('Space','ArrowUp','KeyW')?1530:1080);
  let y=oldY+h.vy*dt,landing=null;
  let reaching=false;
  for(const p of ground){
    if(p.x>x+53||p.r<x-53||p.loft&&h.drop>0)continue;
    if(x>=p.x-2&&x<=p.r+2&&oldY<=p.y+.15&&y>=p.y&&h.vy>=0&&(!landing||p.y<landing.y))landing=p;
    if(p.bridge||oldY<=p.y+.15)continue;
    if(p.loft&&(h.grounded||!down('KeyW','Space','ArrowUp')))continue;
    let side=oldX<=p.x+1?1:oldX>=p.r-1?-1:0;
    if(!side)continue;
    let edge=side>0?p.x:p.r,dist=(edge-x)*side;
    if(dir===side&&dist>=0&&dist<44&&!h.grounded&&!a&&!h.hit&&side===h.face){
      const inTime=clamp((dist-14)/max(38,h.vx*side),0,.14);
      let drop=oldY+h.vy*inTime+540*inTime*inTime-p.y;
      if(drop>48&&drop<92&&(p.loft||h.vy>=0))reaching=true;
    }
    if(dist<18&&dist>=-3&&dir===side&&oldY-p.y<=87&&oldY-p.y>=62&&!h.grounded&&(h.vy>=0||p.loft)&&!h.hit){
      h.reach=0;h.climb={edge,base:p,t:0,dx:x+14*side-edge,dy:y-p.y-84};h.face=side;h.attack=null;
      h.vy=h.vx=h.turn=h.grace=h.windup=h.duck=0;
      h.x=edge-side*14;h.y=p.y+84;sound.cue('grab');return;
    }
    if(!p.loft&&dist<6&&dist>=-4&&(x-oldX)*side>0&&oldY>p.y+3){x=edge-side*6;h.vx=0}
  }
  h.reach=landing?0:toward(h.reach,reaching?1:0,dt*10);
  if(landing){
    if(!h.grounded&&h.vy>112){
      h.land=.165;h.gait=.23;
      sound.cue(h.vy>299?'land':'step',clamp(h.vy/520,.42,.88));
      if(h.vy>370){shake=max(shake,1.3);burst(x,y,5,cream,.47)}
    }
    h.grounded=true;h.vy=0;y=landing.y;h.base=h.last=landing;
  }else{h.grounded=false;h.air+=dt}
  h.y=y;
  const edge=h.grounded&&!dir&&!low&&!a&&!h.base.loft&&!h.base.bridge&&(h.face===1?h.base.r-x:x-h.base.x)<15;
  h.edge=toward(h.edge,edge?1:0,dt*(edge?3.2:7));
  if(h.grounded&&!a&&!h.hit&&!h.turn)walk(h,x,dt);else h.x=x;
  if(y>H+68){tries++;h.dead=.01;h.hp=0;sound.cue('hurt',.6)}
  for(const item of tokens){
    if(!item.got&&abs(item.x-x)<23&&item.y>=y-94&&item.y<=y+6){
      item.got=true;count++;h.hp=min(6,h.hp+1);sound.cue('ui');burst(item.x,item.y,11,gold);
      if(count===1)say('ПЕРО ВОЗВРАЩАЕТ СЕРДЦЕ',1.8);
    }
  }
}
function tick(dt){
  time+=dt;shake=toward(shake,0,dt*33);flash=max(0,flash-dt);
  if(mode==='menu'){clock+=dt;return}
  if(mode==='play'&&hitStop>0){bufferAction(hero);hitStop-=dt;return}
  clock+=dt;noteTime-=dt;
  for(let l of locks)if(l.open)l.open+=dt;
  for(let f of foes)if(f.fall)fallStep(f,dt);
  for(let b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=360*dt;b.left-=dt}
  for(let i=bits.length-1;i>=0;i--)if(bits[i].left<0)bits.splice(i,1);
  if(mode==='outro'||mode==='won'){
    finish+=dt;
    if(finish>2.65&&finish<2.86){hero.intoTurn='';hero.back=1;hero.turn=max(0,2.86-finish);if(hero.turn<.104)hero.face=-1}
    else if(finish>=2.86){hero.turn=0;hero.face=-1}
    if(finish>7.8)mode='won';return;
  }
  elapsed+=dt;
  wind=stage===0?.12:smooth((sin(clock*1.35)+.12)*1.6);
  motion(dt);
  if(!hero.dead&&!hero.operate&&mode==='play')combat(dt);
  const near=foes.some(f=>f.active&&f.life>0&&abs(f.x-hero.x)<337);
  const target=near?288:hero.face===1?228:352;
  const dest=clamp(hero.x-target,0,cars.at(-1).r-W+54);
  cam=toward(cam,dest,dt*min(268,abs(dest-cam)*(near?5.7:6.5)));
  const above=clamp(137-hero.y-.08*min(hero.vy,0),0,49);
  liftCamera=mix(liftCamera,above,1-Math.exp(-dt*(above>liftCamera?14:7)));
  stepLines(dt);
}
