'use strict';
// A single opaque-edged pixel sprite for the entire creature. Phase and muscle
// tension select the frame. All poses, incl. the banking arc, are pre-rendered.
function beastFrame(f){
  const name=f.enraged?'thunder':f.kind,book=fauna[name];
  const turn=1-abs(f.heading*2/PI-1);
  let clip='float',power=1,face=f.heading>PI*.5?-1:1;
  if(f.fall&&f.t>=f.fall.settle){
    clip='fall';power=clamp((f.t-f.fall.settle)/f.fall.rollTime);face=f.fall.face;
  }
  else if(turn>.05){clip='bank';face=f.turnFrom;power=face===1?f.heading/PI:1-f.heading/PI}
  else if(f.staggerPose>.085){clip='hurt';power=f.staggerPose}
  else if(f.bite>.09){clip='dart';power=f.bite}
  else if(f.coil>.06){clip='charge';power=f.coil}
  const [offset,count,n]=book.sets[clip];
  const row=clamp(round(count*power)-1,0,count-1);
  const i=offset+row*n+mod(round(f.swim/TAU*n),n);
  return [name,face,book.rect[i]];
}
// Crisp directional pixels for highlights, without a translucent disc
// covering the moving sprite. Colours follow the source of the attack.
function glint(x,y,r,c){
  x=round(x);y=round(y);r=max(1,round(r));
  box(x-r,y,2*r+1,1,c);
  box(x,y-r,1,2*r+1,c);
  if(r>2)box(x-1,y-1,3,3,pale);
  else box(x,y,1,1,pale);
}
function warning(f){
  const u=clamp(f.t/f.dur);
  if(f.move==='storm'){
    const x=round(f.tx),floorY=round(f.ty),w=26;
    const c=f.enraged?'#ff5362':'#17e5ff';
    box(x-w,0,2*w,floorY,'#59216c35');
    for(let i of [-1,1]){
      const l=x+i*w;
      for(let y=mod(f.t*92,16);y<floorY;y+=16)box(l,y,1,7,c);
      line(ink,3,l-i*9,floorY-9,l,floorY-3,l-i*10,floorY-2);
      line(c,1.3,l-i*9,floorY-9,l,floorY-3,l-i*10,floorY-2);
    }
    const sky=57;
    if(u>.44)for(let s of [-1,1])glint(x+15*s,sky,2+u*2,c);
    dot(x,sky,11,ink);dot(x,sky,9,c);
    poly(night,[x-1,sky-8,x-6,sky+1,x,sky+1,x-2,sky+8,x+6,sky-2,x+1,sky-2]);
    box(x-w,floorY-2,w*2,3,ink);box(x-w*u,floorY-2,w*u*2,2,c);
    return;
  }
  const ranged=f.move==='fan'||f.move==='bolt',color=ranged?'#ae28dd':f.move==='low'?'#ff633a':'#d63049';
  ctx.save();ctx.globalAlpha=.35+u*.48;
  ctx.setLineDash([6,5]);
  line(color,1.5,f.x,f.y,f.tx+(ranged?0:80*f.dir),f.ty);
  end();
  const r=12-6*u;
  line(ink,3,f.tx-r,f.ty,f.tx+r,f.ty);line(color,1.6,f.tx-r,f.ty,f.tx+r,f.ty);
  line(color,2,f.tx,f.ty-r,f.tx,f.ty+r);
}
function lightning(f){
  const k=clamp(f.boltTime/.25);
  const x=f.boltX,y=f.boltY,col=f.enraged?'#fa6639':'#22d8ff';
  ctx.save();ctx.globalAlpha=clamp(k*2);
  glint(x,y-8,10*k,col);
  for(let branch of [-1,0,1]){
    let strip=[];
    for(let i=0;i<=19;i++){
      const u=i/19;
      strip.push(round(x+branch*(1-u)*30+sin(i*18+floor(k*5))*13*sin(u*PI)),round(y*u));
    }
    line(col,branch?2.3:8*k+1,...strip);line(pale,branch?1:4*k+1,...strip);
  }
  end();
}
// Change depth only while the whole silhouette clears the roof. An enemy
// struck low beside a taller car falls down the near side of the train.
function clearOfTrain(f){
  const [,face,[,,w,h,dx,dy]]=beastFrame(f);
  const x=round(f.x)+(face===1?dx:-dx-w),bottom=round(f.y)+dy+h;
  const overlaps=(left,right,top)=>x<right&&x+w>left&&bottom>=top;
  for(const c of ground){
    if(overlaps(c.x,c.r,c.y-(c.loft?21:6)))return false;
    if(c.id%3===0&&overlaps(c.x+10,c.x+133,c.y-21))return false;
    if(c.id%3===2&&overlaps(c.r-102,c.r-58,c.y-10))return false;
  }
  for(const a of objects){
    if(a.kind==='lock'&&overlaps(a.x-49,a.x+57,a.y-54))return false;
    if(a.kind==='wind'&&overlaps(a.x-72,a.x+6,a.y-100))return false;
  }
  return true;
}
function predators(behind){
  if(mode==='menu')return;
  for(let f of foes){
    if(f.state==='gone'||(f.fall?.behind===true)!==behind)continue;
    if(f.x>cam-225&&f.x<cam+W+225||f.boltTime>0)predator(f);
  }
}
function predator(f){
  const [name,side,[sx,sy,w,h,dx,dy]]=beastFrame(f),x=round(f.x),y=round(f.y);
  if(f.state==='wind')warning(f);
  if(f.boltTime>0)lightning(f);
  if(f.king&&f.state==='enrage'){
    const z=clamp(f.t/1.17);
    glint(x+f.dir*24,y-6,7*sin(z*PI),'#ffd971');
    for(let i=0;i<16;i++){
      let a=i*TAU/16+z,r=16+z*85;
      line('#fff091',2,x+cos(a)*(r-9),y+sin(a)*(r-9),x+cos(a)*r,y+sin(a)*r);
    }
  }
  local(x,y,0,side);
  ctx.drawImage(pics[name],sx,sy,w,h,dx,dy,w,h);
  if(f.state==='wind'){
    const u=clamp(f.t/f.dur),col=f.ray?'#ff52dc':f.king&&!f.enraged?'#3ceafe':'#ff9434';
    const px=f.ray?25:f.king?38:24,py=f.ray?-9:4;
    const power=smooth(u);
    for(let j=0;j<4;j++){
      const t=mod(u*1.6+j*.29,1),offset=4+20*(1-t);
      glint(px+offset,py+(j-1.5)*offset*.65,1+t*power*2,col);
    }
    if(u>.56)glint(px+3,py,2+4*power,col);
  }
  if(f.flash){
    const t=f.flash/.14;
    glint(7,-3,t*9,'#ffcc52');
    glint(14-15*t,-20+12*t,t*4,pale);
    glint(20-9*t,14-6*t,t*5,gold);
  }
  end();
  if(!f.life)return;
  if(f.active&&!f.king){
    const y0=max(43,y-(f.ray?53:49));
    box(x-19,y0,38,5,ink);box(x-18,y0+1,36*f.life/f.max,3,f.ray?'#f587ff':'#ff9961');
  }
  if(f.state==='stun')for(let j=0;j<3;j++){
    glint(x+cos(time*11+j*2)*16,y-28+sin(time*11+j*2)*4,3,gold);
  }
}
function drawShots(){
  for(let b of shots){
    const x=round(b.x),y=round(b.y),c=b.good?'#42fffc':'#ff4bb6';
    const mag=hypot(b.vx,b.vy),dx=b.vx/mag,dy=b.vy/mag;
    const edge=b.good?'#106eaa':'#9d246d';
    for(let i=13;i>0;i--){
      const v=sin(i*.7+time*23)*i*.25;
      box(x-dx*i*1.9+dy*v-1,y-dy*i*1.9-dx*v-1,3,3,i%4?c:pale);
    }
    for(let j=-6;j<=6;j++){
      const a=7-abs(j);
      box(x-a,y+j,2*a+1,1,edge);
      box(x-a+1,y+j,2*a-1,1,c);
      if(a>3)box(x-a+3,y+j,2*a-5,1,pale);
    }
  }
}
