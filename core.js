'use strict';
const screenEl=document.querySelector('canvas'), ctx=screenEl.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const W=640,H=360,PI=Math.PI,TAU=PI*2, {sin,cos,sqrt,hypot,abs,min,max,round,floor,sign}=Math;
const clamp=(v,l=0,h=1)=>max(l,min(h,v)),mix=(a,b,f)=>a+(b-a)*f;
const smooth=t=>(t=clamp(t),t*t*(3-2*t)), toward=(a,b,d)=>a+clamp(b-a,-d,d);
const mod=(n,d)=>(n%d+d)%d;
function keysAt(t,keys){
  let i=1;
  while(i<keys.length-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],f=smooth((t-a[0])/(b[0]-a[0]));
  return b.slice(1).map((v,j)=>mix(a[j+1],v,f));
}
const ink='#10213a',night='#08172b',cream='#fff0c1',gold='#ffbd44',pale='#fff9df',teal='#095d6c',red='#ed4931';
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
function path(v){ctx.beginPath();ctx.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1])}
function poly(c,v,edge,width=1.5){
  path(v);ctx.closePath();ctx.lineJoin='round';
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
  ctx.fillStyle=c;ctx.fill();
}
function line(c,w,...v){path(v);ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=c;ctx.fill()}
function dot(x,y,r,c){oval(x,y,r,r,c)}
function glow(x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');
  ctx.save();ctx.globalCompositeOperation='lighter';box(x-r,y-r,2*r,2*r,g);ctx.restore();
}
function local(x,y,a=0,d=1){ctx.save();ctx.translate(x,y);ctx.scale(d,1);ctx.rotate(a)}
const end=()=>ctx.restore();
const pics={};
async function loadArt(){
  await Promise.all(['sky','train','loco','cargo','islands','whale','actor','red','ray','king','thunder'].map(async name=>{
    const i=new Image();i.src='art/'+name+'.png';await i.decode();pics[name]=i;
  }));
  // Cache the atlas regions at the native scale. Edges remain sharp when the scene scrolls.
  function tile(name,src,sx,sy,sw,sh,w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.imageSmoothingQuality='high';
    g.drawImage(pics[src],sx,sy,sw,sh,0,0,w,h);pics[name]=c;
  }
  tile('day','sky',0,0,1774,887,820,410);
  tile('light','islands',19,6,1100,796,218,158);tile('village','islands',1280,96,660,640,136,132);
  tile('blue','whale',22,28,2134,682,315,101);
  tile('pass','train',43,70,1686,366,460,114);tile('power','train',43,490,1686,368,460,114);
  tile('engine','loco',81,144,2016,495,570,143);
  tile('wood','cargo',179,137,308,300,51,50);tile('winch','cargo',694,117,702,326,105,49);
  tile('valve','cargo',147,582,332,349,38,33);tile('cab','cargo',656,576,778,358,146,69);
}
function pic(n,x,y,w=pics[n].width,h=pics[n].height){ctx.drawImage(pics[n],round(x),round(y),round(w),round(h))}
// Five-column Cyrillic bitmap type. All text is drawn on the same grid as the scene.
const alphabet={
А:'0e11111f111111',Б:'1f10101e11111e',В:'1e11111e11111e',Г:'1f101010101010',
Д:'0e0a0a0a0a1f11',Е:'1f10101e10101f',Ё:'0a001f101e101f',Ж:'1515150e151515',
З:'0e11010601110e',И:'11111315191111',Й:'0a041113151911',К:'11121418141211',
Л:'07090909090911',М:'111b1515111111',Н:'1111111f111111',О:'0e11111111110e',
П:'1f111111111111',Р:'1e11111e101010',С:'0e11101010110e',Т:'1f040404040404',
У:'1111110f01010e',Ф:'040e1515150e04',Х:'11110a040a1111',Ц:'12121212121f01',
Ч:'1111110f010101',Ш:'1515151515151f',Щ:'15151515151f01',Ъ:'1810080e09090e',Ы:'1111111d15151d',Ь:'1010101e11111e',
Э:'0e11010f01110e',Ю:'1215151d151512',Я:'0f11110f050911',
0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',
5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e',
'!':'04040404040004','?':'0e110102040004','-':'0000001f000000','—':'0000001f000000',',':'00000000000408',
'·':'00000004000000','.':'00000000000004',':':'00040000000400','/':'01010204081010','+':'0004041f040400',
'←':'0004081f080400','→':'0004021f020400','↑':'040e1504040400','↓':'00040404150e04','×':'00110a040a1100','«':'00050a140a0500','»':'00140a050a1400'
};
Object.assign(alphabet,{
 A:alphabet.А,B:alphabet.В,C:alphabet.С,D:'1e11111111111e',E:alphabet.Е,F:'1f10101e101010',G:'0e11101711110e',
 H:alphabet.Н,I:'0e04040404040e',J:'0702020202120c',K:alphabet.К,L:'1010101010101f',M:alphabet.М,
 N:'11111915131111',O:alphabet.О,P:alphabet.Р,Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',
 T:alphabet.Т,U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:alphabet.Х,Y:'11110a04040404',Z:'1f01020408101f'
});
const letters={};
for(const [k,s] of Object.entries(alphabet)){
  let pix=letters[k]=[];
  for(let i=0;i<7;i++){
    let row=parseInt(s.slice(i*2,i*2+2),16);
    for(let j=0;j<5;j++)if(row&(16>>j))pix.push([j,i]);
  }
}
function tw(s,z=1){return (s.length*6-1)*z}
function txt(str,x,y,z=1,c=pale,align='left',b=0){
  str=String(str).toUpperCase();
  x=round(x-(align==='center'?tw(str,z)/2:align==='right'?tw(str,z):0));y=round(y);
  ctx.fillStyle=c;
  for(let ch of str){
    const pts=letters[ch];if(pts)for(let [u,v] of pts)ctx.fillRect(x+u*z-b,y+v*z-b,z+2*b,z+2*b);
    x+=6*z;
  }
}
function label(s,x,y,z=1,c=pale){txt(s,x,y,z,c,'center')}
let time=0,mode='menu',cam=0,clock=0,hero,stage=0,finish=0,shake=0,flash=0,notice='',noteTime=0;
let input=new Set(),pressed=new Set();
const down=(...keys)=>keys.some(k=>input.has(k)),tap=(...keys)=>keys.some(k=>pressed.has(k));
