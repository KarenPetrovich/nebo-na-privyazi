'use strict';
function cable(x,y,X,Y,sag,c,w){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo((x+X)/2,(y+Y)/2+sag,X,Y);ctx.stroke();
}
function whale(){
  let menu=mode==='menu',free=stage===3;
  let flight=free?smooth((finish-1.6)/4.3):0;
  let x=menu?344:229+sin(clock*.37)*59,y=menu?64:34+sin(clock*.6)*13;
  let size=menu?.854:.75+sin(clock*.22)*.065;
  if(free){
    y+=smooth(finish/2)*270-smooth((finish-2)/2.8)*284;
    size+=.63*sin(flight*PI);x-=flight*590;
    if(finish>5.9){x=-236+smooth((finish-5.9)/3.2)*278;y=57;size=.62}
  }
  local(round(x),round(y),sin(clock*.92)*.03-(free?.26*sin(finish*1.35):0));
  ctx.scale(size,size);
  // Tail pivots just behind the peduncle. A second fin beats on the far side.
  local(98,43,-.23+.46*sin(clock*1.9));
  poly('#567dab',[0,0,13,52,22,55,26,48,18,0]);line('#b9dae5',3,20,47,18,29);end();
  local(237,40,.19*sin(clock*1.65)-.055);
  ctx.drawImage(pics.blue,234,0,81,101,-3,-40,81,101);end();
  ctx.drawImage(pics.blue,0,0,240,101,0,0,240,101);
  if(mod(clock,5.3)<.18)line('#174778',3,86,29,97,28);
  if(!free){
    for(let i=stage;i<3;i++){
      if(locks[i].open)continue;
      const tx=113+i*18,ty=26+i*4;
      const link=locks[i],k=menu?0:smooth((W+200-link.x+cam)/200);
      const target=ctx.getTransform().inverse().transformPoint(new DOMPoint(link.x-cam,link.y+liftCamera-37));
      const X=mix(720,target.x,k),Y=mix(menu?145+42*i:72+i*27,target.y,k);
      const curve=41+sin(clock*1.75+i)*11;
      if(k>.97){
        const m=ctx.getTransform(),world=(x,y)=>[m.a*x+m.c*y+m.e+cam,m.b*x+m.d*y+m.f-liftCamera];
        link.curve=[world(tx,ty),world((tx+X)/2,(ty+Y)/2+curve),world(X,Y)];
      }
      cable(tx,ty,X,Y,curve,'#38526b',3.3);
      cable(tx,ty-1,X,Y-1,41+sin(clock*1.75+i)*11,'#e6c6a1',1.3);
      line('#543b31',7,tx-7,4+i*4,tx+4,18+i*3,tx+1,36+i*2,tx-6,61-i*2);
      line('#e9a43c',4,tx-7,4+i*4,tx+4,18+i*3,tx+1,36+i*2,tx-6,61-i*2);
      dot(tx+2,ty,6,ink);dot(tx+2,ty,4,gold);dot(tx+2,ty,2,cream);
    }
  }
  end();
}
function background(){
  const off=floor(cam*.073+clock*4);
  for(let n=floor(off/820);n<=floor((off+W)/820);n++){
    let flip=n%2;
    local(n*820-off+(flip?820:0),-12,0,flip?-1:1);pic('day',0,0);end();
  }
  let stageSun=smooth((cam-4700)/4400);
  glow(543,56,143,'#ffecb795');dot(543,56,18,'#fffcd6');glow(543,56,50,'#fff1c98a');
  for(let n=0;n<3;n++){
    let x=mod(36+n*386-clock*(12+n*1.8)-cam*(.17+.02*n)+270,1170)-270;
    if(mode==='menu')x-=174;
    let size=n===1?.8:n===0?.89:1.04;
    ctx.globalAlpha=n===2?.8:.68;
    pic(n===0?'light':'village',x,92+n*35,(n===0?218:136)*size,(n===0?158:132)*size);
  }
  ctx.globalAlpha=1;
  whale();
  for(let i=0;i<5;i++){
    const x=mod(635-25*clock+13*i-cam*.29,820)-92,y=109+11*sin(i*1.6)+sin(i+clock)*4;
    line('#396b92',1,x-5,y+2*sin(4*time+i),x,y+1,x+4,y-2*cos(time*4+i));
  }
  if(stageSun){
    ctx.save();ctx.globalAlpha=stageSun;ctx.globalCompositeOperation='multiply';
    let grad=ctx.createLinearGradient(0,0,0,302);
    grad.addColorStop(0,'#e6aeef');grad.addColorStop(.57,'#ffbb89');grad.addColorStop(1,'#ffdfb8');box(0,0,W,H,grad);end();
  }
  for(let i=0;i<19;i++){
    let x=mod(63*i-clock*(75+14*(i%4)+wind*171)-cam*.64,762)-66,y=mod(89*i+sin(time+i)*3,310);
    box(x,y,5+i%7+wind*19,1,'#fffdf078');
  }
}
function windsock(x,y){
  line(ink,5,x,y,x,y-94);line('#d78237',3,x,y,x,y-94);line(cream,1,x-1,y,x-1,y-94);
  dot(x,y-94,5,ink);dot(x,y-94,3,gold);
  for(let i=0;i<6;i++){
    function vertex(k,q){return [x-2-k*(9+wind*2),y-75+sin(k*.86-9*time)*k*.54+(1-wind)*k*1.5+q*(10-k*1.42)]}
    poly(i%2?cream:'#ce3524',[...vertex(i,-1),...vertex(i+1,-1),...vertex(i+1,1),...vertex(i,1)],'#934229',.62);
  }
}
function rail(x,y,w){
  for(let n=0;n<=w;n+=w/3){
    box(x+n-2,y-19,4,19,ink);box(x+n-1,y-18,2,17,'#e89d37');
  }
  for(let k of [18,6]){box(x-3,y-k-1,w+6,4,ink);box(x-2,y-k,w+4,2,gold);box(x-2,y-k,w+4,1,cream)}
}
function drawCar(c){
  let {x,y,w,type}=c;
  if(c.gap){
    let prev=cars[c.id-1],s=prev.r,Y=prev.y+83;
    line(ink,13,s-7,Y,x+9,y+87);line('#6c6570',6,s-3,Y-2,x+7,y+84);
    cable(s-14,Y,x+18,y+85,53,ink,4);
    for(let t of [.22,.71]){let u=mix(s,x,t),v=mix(Y,y+87,t);box(u-5,v-10,10,19,ink);box(u-3,v-8,6,12,'#8e6245')}
  }
  if(c.id%3===0)rail(x+13,y,min(116,w*.34));
  if(c.id%3===2){
    box(c.r-102,y-10,44,10,ink);box(c.r-100,y-9,40,9,'#bc7236');box(c.r-101,y-9,42,3,gold);
    for(let i=0;i<5;i++)box(c.r-98+i*8,y-5,4,5,night);
  }
  if(c.gap>0&&c.gap<30){
    box(x-c.gap-4,y,c.gap+9,11,ink);box(x-c.gap-3,y,c.gap+7,3,cream);
    for(let i=0;i<4;i++)box(x-c.gap+i*6,y+5,4,4,gold);
  }
  if(type==='freight'){
    pic('cab',x,y,w,91);
    for(let i=0;i<3;i++){let px=x+32+i*(w-100)/2;box(px,y+10,33,8,ink);box(px+2,y+12,29,3,gold)}
  }else if(type==='engine')pic(type,x,y-5,w,143);
  else pic(type,x,y,w,114);
  if(type==='pass'){
    for(let n=0;n<8;n++)glow(x+w*(.147+n*.1022),y+34,14,'#ffc54945');
  }
  if(c.id>0&&cars[c.id-1].y-y>46){
    for(let k=0;k<8;k++){box(x+8,y+k*12+4,20,4,ink);box(x+9,y+k*12+5,18,2,gold)}
    for(let i of [6,25]){box(x+i,y,5,99,ink);box(x+i+1,y+1,3,95,'#d68431');box(x+i+1,y+1,1,94,cream)}
  }
}
function feather(x,y,z=1){
  local(x,y);ctx.scale(z,z);
  poly('#bf6124',[-11,10,-8,-3,-2,-9,12,-12,8,-3,4,0,6,0,0,5,-7,7],ink,3);
  poly(gold,[-10,7,-7,-3,-2,-8,12,-12,4,-3,0,-2,3,-2,-3,3]);
  line(cream,2,-10,8,6,-8);end();
}

// The same curve switches from a taut, moving tether to a free end.
// Reeling shortens the links. A one-way constraint lets slack travel along the rope.
function detach(a){
  const n=28,pts=[];
  let [u,m,v]=a.curve||[[a.x-76,86],[a.x-25,153],[a.x,a.y-37]];
  for(let i=0;i<=n;i++){
    const t=i/n,s=1-t,x=v[0]*s*s+2*m[0]*s*t+u[0]*t*t,y=v[1]*s*s+2*m[1]*s*t+u[1]*t*t;
    const prev=pts.at(-1),length=prev?hypot(prev.x-x,prev.y-y):0;
    pts.push({x,y,px:x+t*t*.39,py:y-t*t*1.3,length});
  }
  lines.push({pts,t:0});burst(u[0],u[1],11,'#d7fafd',.64);
}
function stepLines(dt){
  for(let j=lines.length-1;j>=0;j--){
    let l=lines[j],p=l.pts;l.t+=dt;
    let pull=1-smooth((l.t-.065)/.76);
    if(pull<.012){lines.splice(j,1);burst(p[0].x,p[0].y,7,gold,.5);continue}
    for(let i=1;i<p.length;i++){
      const v=p[i];let dx=(v.x-v.px)*.975,dy=(v.y-v.py)*.975;v.px=v.x;v.py=v.y;
      v.x+=dx-dt*dt*(81+wind*73);v.y+=dy+dt*dt*510;
    }
    for(let k=0;k<16;k++){
      for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,r=hypot(dx,dy)||1;
        const correction=max(0,(r-b.length*pull)/r)*(i===1?1:.5);
        b.x-=dx*correction;b.y-=dy*correction;
        if(i>1){a.x+=dx*correction;a.y+=dy*correction}
      }
    }
    for(let i=1;i<p.length;i++){
      let a=p[i-1],b=p[i],d=hypot(a.x-b.x,a.y-b.y)||1;
      if(d>b.length*pull*1.15){let k=b.length*pull*1.15/d;b.x=mix(a.x,b.x,k);b.y=mix(a.y,b.y,k)}
    }
  }
}
function obj(a){
  const {x,y}=a;
  if(a.kind==='wind')windsock(x,y);
  if(a.kind==='loft'){
    for(let dx of [-82,78]){
      box(x+dx-3,y-101,7,101,ink);box(x+dx-2,y-101,3,101,teal);
      line(ink,4,x+dx,y-54,x+dx*.5,y-101);
    }
    box(x-98,y-106,196,10,night);box(x-96,y-106,192,3,cream);
    for(let i=0;i<9;i++)box(x-92+i*21,y-102,16,4,teal);
    rail(x-81,y-106,162);
  }
  if(a.kind==='spark'&&!a.got){
    glow(x,y,24,'#ffb21f82');feather(x,y+3*sin(time*4));
    let k=sin(time*6)*4;line(pale,1,x+11-k,y-13,x+11+k,y-13);line(pale,1,x+11,y-13-k,x+11,y-13+k);
  }
  if(a.kind==='lock'){
    pic('winch',x-48,y-49);
    let elapsed=hero.operate?.a===a?hero.operate.t:0;
    const angle=.52-1.61*(a.open?1:smooth((elapsed/1.056-.38)/.36));
    local(x-27,y-25,angle);line(ink,6,0,0,0,-23);line(gold,2,0,0,0,-23);
    dot(0,-23,6,ink);dot(0,-23,4,a.open?'#4ef1be':red);end();
    {
      local(x+26,y-25,5.25*PI*smooth(a.open/1.02));
      dot(0,0,17,ink);dot(0,0,15,teal);
      for(let j=0;j<6;j++){ctx.rotate(PI/3);line('#ffe09a',2,3,0,13,0)}
      pivot(0,0,4);end();
    }
    if(stage===a.n&&!a.open){
      let j=y-74+4*sin(5*time),locked=alive().length;
      if(locked){
        for(let i=0;i<3;i++){
          let v=sin(17*time+i*3)*6;
          line('#a342d7',2,x-21,y-42+i*9,x-8,y-42+i*9+v,x+2,y-38+i*9-v,x+21,y-42+i*9);
        }
        glow(x,y-30,38,'#ce37ee8c');
      }
      poly(locked?'#ef5cff':gold,[x-11,j-6,x,j+4,x+11,j-6,x+6,j-8,x,j-3,x-6,j-8],ink,3);
    }
  }
}
function pivot(x,y,r=5){
  dot(x,y,r+1,ink);dot(x,y,r,'#c58236');dot(x,y,r*.54,ink);box(x-2,y-r+1,4,1,cream);
}
function world(){
  background();
  local(-round(cam)+round(shake*(Math.random()-.5)),round(liftCamera+shake*(Math.random()-.5)));
  // The train occludes falling bodies on the far side of the roof.
  predators(true);
  for(let c of cars)if(c.x<cam+W+100&&c.r>cam-100)drawCar(c);
  for(let l of lines){
    const v=l.pts.flatMap(k=>[k.x,k.y]);line('#253551',3.2,...v);line('#efc080',1.25,...v);
    pivot(...v.slice(-2),2);
  }
  for(let a of objects)if(a.x>cam-170&&a.x<cam+W+140)obj(a);
  predators(false);
  const h=hero;
  if(stage===3&&finish>0&&finish<6.4){
    const u=smooth((finish-2.4)/1.4)*smooth((6.4-finish)/1.45);
    glow(h.x-47,h.y-109,151,'rgba(255,221,158,'+u*.36+')');
  }
  if(h.grounded&&!h.dead)oval(h.x,h.y+1,21+h.duck*3,2.4,'#35213683');
  drawHero(h);drawShots();
  for(const b of bits)line(b.c,2,b.x,b.y,b.x-b.vx*.028,b.y-b.vy*.028);
  end();
  for(let i=0;i<2;i++){
    let x=mod(766*i-clock*292-cam*1.3,1532)-124;
    line('#12233b',6,x-97,369,x+81,341,x+165,368);pivot(x+66,353,15);
  }
  if(stage===3&&finish<6.2)box(0,0,W,H,'rgba(22,31,75,'+(.35*Math.exp(-((finish-3.68)**2)*2))+')');
  if(flash)box(0,0,W,H,'rgba(255,66,33,'+flash+')');
}
