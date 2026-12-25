'use strict';
// A single immutable atlas tile for the whole human figure, also on the pause screen.
function actorState(h){
  const turn=h.turn>0;
  let entry='',name='idle',u=0,x=h.x,y=h.y,d=h.face,loop=false;
  if(h.dead){name='ko';u=h.dead/.68}
  else if(h.climb){name='climb';u=h.climb.t/.59;x=h.climb.edge+h.climb.dx*(1-smooth(u/.15));y=h.climb.base.y+h.climb.dy*(1-smooth(u/.15))}
  else if(turn){name='turn';entry=h.intoTurn;u=1-h.turn/.21;d=h.back}
  else if(h.operate&&!h.operate.walking){name='lever';u=h.operate.t/1.056}
  else if(stage===3&&finish>2.86){name='farewell';u=(finish-2.86)/.63}
  else if(h.hit){name='hurt';u=1-h.hit/.31}
  else if(h.attack){name=h.attack.name;entry=h.attack.into;u=h.attack.u;if(!h.grounded&&frames.seq['air'+name]){name='air'+name;entry=''}}
  else if(!h.grounded&&h.reach>0){name='reach';u=h.reach}
  else if(!h.grounded){name='jump';u=clamp((h.vy+309)/630)}
  else if(h.windup){name=h.takeoff?h.takeoff+'jump':'start';u=(1-h.windup/.054)*(h.takeoff?1:.54)}
  else if(h.duck>0&&(h.duck<.88||abs(h.vx)<8)){name='duck';u=h.duck}
  else if(h.land>0&&!h.duck){name=abs(h.vx)>100?'touch':'land';u=1-h.land/.165}
  else if(h.brake>0){name='brake';entry=h.intoBrake;u=1-h.brake/.22}
  else if(h.edge>0){name='edge';u=h.edge}
  else if(h.accelerate>0){name=down('KeyC')?'stroll':'launch';u=1-h.accelerate/.144}
  else if(abs(h.vx)>6){
    name=h.duck>.65?'sneak':abs(h.vx)<106?'walk':'run';loop=true;u=h.gait;
  }
  else if(h.alert>0){name='tense';u=clamp(h.alert/.24)}
  else if(h.still>4&&mod(h.still-4,9)<2.13){name='lookUp';u=mod(h.still-4,9)/2.13}
  const [offset,n]=frames.seq[name],i=loop?round(u*n)%n:round(clamp(u)*(n-1));
  const lead=entry&&frames.seq[entry+name],id=(lead&&i<lead[1]?lead[0]:offset)+i;
  return {x:round(x),y:round(y),id,name,d};
}
function drawHero(h){
  const {x,y,id,name,d}=actorState(h),[w,z,l,b]=frames.dims,mark=frames.marks[id];
  const [offset,kx,ky]=mark;
  if(h.inv>0&&!h.dead)glow(x,y-38,50,'#acf8ff45');
  if(!h.dead){
    const len=clamp(29+h.vx*.085+wind*5,12,52),sy=y+ky,sx=x+kx*d;
    for(let i=0;i<2;i++){
      let a=[],c=[];
      for(let j=0;j<=12;j++){
        const f=j/12,X=sx-(len-i*10)*f;
        const Y=sy+f*(3+i*5+sin(f*6-time*9+i)*3.3-h.vy*.022)+sin(f*PI)*2;
        a.push(X,Y);c.unshift(X,Y+(1-.81*f)*(i===0?5:3.4));
      }
      poly(i?'#ffde48':'#f38621',a.concat(c),'#bb4a20',.9);
    }
  }
  local(x,y,0,d);
  if(name==='slide'){
    for(let i=0;i<5;i++)box(-30-i*4,-9-i*5,14+i*2,1,'#fffae5bc');
  }
  if(h.attack&&mark.length===7){
    const a=h.attack;
    if(a.name==='guard'&&a.u<.7){
      ctx.beginPath();ctx.arc(4,-51,47,-1.15,1.15);ctx.strokeStyle='#ccffff';ctx.lineWidth=3;ctx.stroke();
      glow(32,-51,35,'#30eaff7c');
    }else if(a.u>.26&&a.u<.76){
      const o=frames.seq[name][0],trail=[];
      for(let j=max(o,id-5);j<=id;j++){
        let m=frames.marks[j];
        trail.push(m[5],m[6]);
      }
      if(trail.length>2){poly('#a3ffff73',[...trail,mark[3],mark[4]]);line('#d4ffff',2.2,...trail)}
      glow(mark[5],mark[6],19,'#63dcff99');
    }
  }
  ctx.drawImage(pics.actor,id%frames.cols*w,floor(id/frames.cols)*z,w,z,-l,-b+offset,w,z);
  if(mark.length===7)line('#bbffff',1.22,mark[3]*.71+mark[5]*.29,mark[4]*.71+mark[6]*.29,mark[5],mark[6]);
  if(h.riposte>0)glow(12,-44,27,'#30ecffaf');
  end();
}
