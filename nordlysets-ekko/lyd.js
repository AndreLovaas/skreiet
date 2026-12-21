'use strict';
// The animation loops every 8 seconds. Independent, longer audio loops keep
// gusts, waves and the score from restarting with each cut of the video.
class Nordlyd {
  static scenes = [
    ['hav',.34,7900,.96],     // title
    ['kai',.64,9400,1],       // wharf
    ['kai',.20,490,.89],      // behind the field station's windows
    [null,0,1000,.69],        // tape laboratory
    ['kuling',.84,9200,1],    // exposed mast
    ['storm',.98,7400,1.03],  // bridge in the squall
    ['dyp',.58,1400,.96],     // submerged
    ['kuling',.45,2300,.97],  // tunnel entrance
    ['kuling',.15,375,.87],   // shuttered office
    [null,0,1000,.94],        // underground
    ['hav',.73,8200,.98],     // outside, after the squall
    ['hav',.45,7200,.86]      // epilogue
  ];
  constructor(ctx,output,report=()=>{}){
    this.ctx=ctx;
    this.report=report;
    this.scene=-1;
    this.duck=ctx.createGain();
    this.duck.connect(output);
    this.buses=[ctx.createGain(),ctx.createGain()];
    this.buses.forEach(node=>node.connect(this.duck));
    this.lanes=[{},{}];
    this.focused=false;
    this.listening=false;
    this.silent=false;
    this.setVolume(...Nordlyd.levels());
  }
  static levels(){
    try{
      const v=JSON.parse(localStorage.getItem('ekko-miks-1'));
      if(Array.isArray(v)&&v.length===2&&v.every(q=>Number.isFinite(q)&&q>=0&&q<=100))return v;
    }catch{}
    return [68,58];
  }
  ramp(param,v,duration){
    const t=this.ctx.currentTime;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
    else{const now=param.value;param.cancelScheduledValues(t);param.setValueAtTime(now,t)}
    param.linearRampToValueAtTime(v,t+duration);
  }
  setVolume(music,wind){
    this.ramp(this.buses[0].gain,.83*music/100,.08);
    this.ramp(this.buses[1].gain,.82*wind/100,.08);
  }
  balance(){
    const v=this.silent?0:this.listening?.054:this.focused?.69:1;
    this.ramp(this.duck.gain,v,this.silent?.33:this.listening?.105:1.05);
  }
  focus(v){if(this.focused!==v){this.focused=v;this.balance()}}
  listen(v){if(this.listening!==v){this.listening=v;this.balance()}}
  hush(v){if(this.silent!==v){this.silent=v;this.balance()}}
  setScene(i){
    if(i===this.scene||!Nordlyd.scenes[i])return;
    this.scene=i;
    const [name,wind,hz,level]=Nordlyd.scenes[i];
    this.switchLayer(0,'ekko-'+i,level,14500);
    this.switchLayer(1,name,wind,hz);
  }
  fadeOut(song,dur=1.65){
    if(!song)return;
    this.ramp(song.g.gain,0,dur);
    song.src.stop(this.ctx.currentTime+dur+.05);
  }
  async switchLayer(index,name,level,hz){
    const lane=this.lanes[index];
    if(lane.request){lane.request.abort();lane.request=null}
    if(lane.current&&lane.current.name===name){
      this.ramp(lane.current.filter.frequency,hz,1.35);
      this.ramp(lane.current.g.gain,level,1.4);
      return;
    }
    if(!name){
      this.fadeOut(lane.current,1.3);lane.current=null;
      return;
    }
    const request=new AbortController();
    lane.request=request;
    try{
      const answer=await fetch('lyd/'+name+'.mp3',{signal:request.signal});
      if(!answer.ok)throw new Error('audio '+answer.status);
      const data=await answer.arrayBuffer();
      if(lane.request!==request)return;
      const buffer=await this.ctx.decodeAudioData(data);
      if(lane.request!==request)return;
      const src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),g=this.ctx.createGain();
      src.buffer=buffer;src.loop=true;
      filter.type='lowpass';filter.Q.value=-1.5;filter.frequency.value=hz;
      g.gain.value=0;
      src.connect(filter);filter.connect(g);g.connect(this.buses[index]);
      src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();src.buffer=null};
      src.start();
      this.ramp(g.gain,level,lane.current?1.86:1.05);
      this.fadeOut(lane.current);
      lane.current={name,src,filter,g};
      lane.request=null;
      this.report('');
    }catch(e){
      if(lane.request!==request)return;
      lane.request=null;
      this.fadeOut(lane.current,.6);
      lane.current=null;
      this.report('Et lydspor kunne ikke lastes inn.');
      this.scene=-1;
    }
  }
}


// Short clue recordings are included in both HTML pages. They do not depend
// on requests to the music server, the music volume or a media seek operation.
class Opptak {
  constructor(element,change,progress=()=>{}){
    this.audio=element;
    this.change=change;
    this.progress=progress;
    this.buffers=new Map();
    this.id='';
    this.offset=0;
    this.run=null;
    this.useMedia=false;
  }
  samples(ctx,id,data){
    if(this.buffers.has(id))return this.buffers.get(id);
    // pack-images.cjs verifies the 44-byte header, sample rate and PCM format.
    const wav=atob(data), buffer=ctx.createBuffer(1,(wav.length-44)/2,24000);
    const channel=buffer.getChannelData(0);
    for(let i=0,p=44;i<channel.length;i++,p+=2){
      const value=wav.charCodeAt(p)|(wav.charCodeAt(p+1)<<8);
      channel[i]=(value>=32768?value-65536:value)/32768;
    }
    this.buffers.set(id,buffer);
    return buffer;
  }
  get position(){
    const r=this.run;
    if(!r)return this.offset;
    if(r.source)return Math.min(r.source.buffer.duration,Math.max(0,r.ctx.currentTime-r.start));
    return this.audio.currentTime||0;
  }
  release(){
    const r=this.run;
    this.run=null;
    if(!r)return;
    if(r.frame)cancelAnimationFrame(r.frame);
    if(r.timer)clearTimeout(r.timer);
    if(r.source){
      r.source.onended=null;
      try{r.source.stop()}catch{}
      r.source.disconnect();
    }else{
      const a=this.audio;
      a.onended=a.onerror=a.ontimeupdate=a.onplaying=a.onpause=null;
      a.pause();
    }
  }
  stop(message=''){
    this.release();this.id='';this.offset=0;this.change(message);
  }
  pause(){
    this.offset=this.position;
    this.release();this.change('');
  }
  play(id,ctx,toggle=false){
    const same=this.id===id;
    if(toggle&&same&&this.run){this.pause();return}
    if(!same||!toggle)this.offset=0;
    this.release();this.id=id;
    const data=document.getElementById('wav-'+id)?.textContent.trim();
    const r=this.run={ctx};
    if(!this.useMedia&&data&&ctx&&ctx.state!=='closed'){
      try{
        const buffer=this.samples(ctx,id,data);
        if(this.offset>=buffer.duration)this.offset=0;
        const source=r.source=ctx.createBufferSource();
        source.buffer=buffer;
        source.connect(ctx.destination);
        source.onended=()=>{if(this.run===r)this.stop()};
        r.start=ctx.currentTime-this.offset;
        source.start(0,this.offset);
        if(ctx.state!=='running'){
          ctx.resume().catch(()=>this.fallback(r,data));
          r.timer=setTimeout(()=>{if(this.run===r&&ctx.state!=='running')this.fallback(r,data)},900);
        }
        this.change('');
        const tick=()=>{
          if(this.run!==r)return;
          this.progress();
          r.frame=requestAnimationFrame(tick);
        };
        r.frame=requestAnimationFrame(tick);
        return;
      }catch{this.fallback(r,data);return}
    }
    this.media(r,data);
  }
  fallback(r,data){
    if(this.run!==r)return;
    this.release();
    this.useMedia=true;
    this.media(this.run={},data);
  }
  media(r,data){
    const a=this.audio;
    const src=data?'data:audio/wav;base64,'+data:'media/'+this.id+'.wav';
    const fail=()=>{
      if(this.run===r)this.stop('Opptaket kunne ikke starte. Trykk på «Spill igjen» eller bytt avspiller.');
    };
    try{
      if(a.getAttribute('src')!==src||a.error||a.readyState===0)a.src=src;
      a.muted=false;a.volume=1;
      // The element may still have the previous recording's position.
      if(this.offset||a.currentTime)a.currentTime=this.offset;
      a.onended=()=>{if(this.run===r)this.stop()};
      a.onerror=fail;
      a.ontimeupdate=()=>{if(this.run===r)this.progress()};
      a.onplaying=()=>{if(this.run===r)this.change('')};
      a.onpause=()=>{if(this.run===r&&a.paused&&!a.ended&&!a.error)this.pause()};
      const request=a.play();
      if(request)request.catch(fail);
      this.change('');
    }catch{fail()}
  }
}
