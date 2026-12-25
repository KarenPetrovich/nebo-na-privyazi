'use strict';
// Local compressed tracks are embedded in sounds.js so file:// needs no network permissions.
const sound=(()=>{
  let ac,music,fx,buffer={},ready=false,score,amb,step=0;
  let m=true,s=true;
  try {m=localStorage.neboMusic!=='0';s=localStorage.neboSounds!=='0'}catch{}
  function play(name,to,gain=1,rate=1,offset=0,duration,loop=false){
    if(!buffer[name])return;
    const source=ac.createBufferSource(),g=ac.createGain();
    source.buffer=buffer[name];source.playbackRate.value=rate;g.gain.value=gain;
    source.connect(g);g.connect(to);source.loop=loop;
    source.start(0,offset,duration);return {source,g};
  }
  // Overlap the two ends of the ambient beds using equal-power fades.
  function join(a,seconds,duration=a.duration){
    const n=round(a.sampleRate*seconds),size=min(a.length,round(a.sampleRate*duration))-n;
    const b=ac.createBuffer(a.numberOfChannels,size,a.sampleRate);
    for(let i=0;i<b.numberOfChannels;i++){
      const data=a.getChannelData(i),dst=b.getChannelData(i);
      dst.set(data.subarray(n,n+size));
      for(let j=0;j<n;j++){
        const angle=j/n*PI/2;
        dst[size-n+j]=dst[size-n+j]*cos(angle)+data[j]*sin(angle);
      }
    }
    return b;
  }
  function change(track){
    if(!ready||score?.track===track)return;
    const t=ac.currentTime;
    if(score){
      score.g.gain.cancelScheduledValues(t);score.g.gain.setTargetAtTime(0,t,.32);
      score.source.stop(t+1.6);score=null;
    }
    if(!track)return;
    const final=track==='end';
    score=play(final?'release':track,music,0,1,final?28.2:0,undefined,!final);
    score.track=track;score.g.gain.setTargetAtTime(final?.87:.66,t,.35);
  }
  function sync(){
    if(!ready)return;
    change(mode==='menu'?null:stage===3?'end':stage===2?'chase':'flight');
    amb.g.gain.setTargetAtTime(mode==='menu'?.07:stage===3?.09:.27,ac.currentTime,.5);
  }
  async function wake(){
    if(ac){if(ac.state==='suspended')ac.resume();return}
    try{
      ac=new AudioContext();music=ac.createGain();fx=ac.createGain();
      const comp=ac.createDynamicsCompressor();comp.threshold.value=-7;comp.ratio.value=5;
      music.connect(comp);fx.connect(comp);comp.connect(ac.destination);
      music.gain.value=m?1:0;fx.gain.value=s?1:0;
      await Promise.all(Object.entries(sounds).map(async([name,data])=>{
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        const a=await ac.decodeAudioData(bytes.buffer);
        buffer[name]=name==='flight'?join(a,1.9):name==='rails'?join(a,1.1):a;
      }));
      buffer.chase=join(buffer.release,1.8,31.8);
      ready=true;amb=play('rails',fx,.1,1,0,undefined,true);sync();
    }catch(e){console.warn('Звук недоступен',e)}
  }
  function cue(n,level=1){
    if(!ready||!s)return;
    const variation=.95+Math.random()*.1;
    const at=(file,start,length,vol,rate=1)=>play(file,fx,vol*level,rate*variation,start,length);
    switch(n){
    case 'slash':at('steel',Math.random()>.5?.14:2.1,.68,.59,1.1);break;
    case 'ring':at('steel',4.33,1.46,.65);break;
    case 'windup':at('steel',8.8,2.4,.74,1.54);break;
    case 'roar':at('storm',3.18,1.86,.55);break;
    case 'snarl':at('storm',.25,1.66,.25,.85);break;
    case 'bolt':at('storm',5.56,1.13,.77,1.3);break;
    case 'boom':at('storm',8.57,2.8,.72);break;
    case 'shock':at('storm',7.68,.64,.8);break;
    case 'step':at('foley',[.21,1.19,1.91,2.63,3.33,4.03][step++%6],.36,.74);break;
    case 'jump':at('foley',3.32,.35,.72,1.25);at('foley',7.0,.23,.55,.72);break;
    case 'grab':at('metal',1.64,.63,.88);at('foley',1.19,.3,.7,.84);break;
    case 'land':at('foley',5.21,1.1,.78);break;
    case 'swing':at('foley',6.98,.28,1.2,.92);break;
    case 'clang':at('foley',step++%2?7.25:8.27,.82,.83);break;
    case 'wings':at('metal',.74,.84,.69,.8);break;
    case 'lock':at('metal',6.8,.66,.68,.74);break;
    case 'break':at('metal',.77,3.64,1,.91);at('foley',10,.9,.72,.72);break;
    case 'lever':at('foley',13.28,2.55,1.4,.85);break;
    case 'hurt':at('foley',5.21,1,.97,.62);at('metal',.77,.6,.87,.7);break;
    case 'call':at('call',0,8,1.16);break;
    case 'hiss':at('foley',13.49,2.3,1.65,1.15);break;
    case 'ui':at('foley',13.3,.28,.66,1.55);break;
    }
  }
  function toggle(isMusic){
    if(isMusic)m=!m;else s=!s;
    try{localStorage.neboSounds=s?'1':'0';localStorage.neboMusic=m?'1':'0'}catch{}
    if(ac)(isMusic?music:fx).gain.setTargetAtTime((isMusic?m:s)?1:0,ac.currentTime,.03);
    cue('ui');
  }
  return {cue,toggle,wake,sync,paused:flag=>{if(ac)flag?ac.suspend():ac.resume()},
    get m(){return m},get s(){return s},get ready(){return ready}};
})();
