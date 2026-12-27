let context, stream, source, processor, silent, chunks=[], lead=[], sampleCount=0, voiceCount=0, lastVoice=0, active=false, silenceMs=1000;
function reset(){chunks=[];lead=[];sampleCount=0;voiceCount=0;lastVoice=0;}
function flush(){
  if(!chunks.length)return;
  if(voiceCount<0.22*context.sampleRate){reset();return;}
  const pcm=new Int16Array(sampleCount);let offset=0;
  for(const chunk of chunks){for(let i=0;i<chunk.length;i++)pcm[offset++]=Math.max(-32768,Math.min(32767,Math.round(chunk[i]*32767)));}
  const bytes=new Uint8Array(pcm.buffer);let binary='';
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  chrome.runtime.sendMessage({type:'AUDIO',audio:btoa(binary),sampleRate:context.sampleRate}).catch(()=>{});
  reset();
}
async function stop(){
  active=false;
  if(processor)processor.onaudioprocess=null;
  processor?.disconnect();source?.disconnect();silent?.disconnect();
  stream?.getTracks().forEach(track=>track.stop());
  await context?.close();context=stream=source=processor=silent=null;reset();
}
async function start(message){
  await stop();silenceMs=message.silence;
  stream=await navigator.mediaDevices.getUserMedia({audio:{mandatory:{chromeMediaSource:'tab',chromeMediaSourceId:message.streamId}},video:false});
  context=new AudioContext({sampleRate:16000});await context.resume();
  source=context.createMediaStreamSource(stream);
  // Preserve the learner's playback. Processing output is muted to avoid doubling the sound.
  source.connect(context.destination);
  processor=context.createScriptProcessor(4096,1,1);silent=context.createGain();silent.gain.value=0;
  source.connect(processor);processor.connect(silent);silent.connect(context.destination);active=true;
  stream.getAudioTracks()[0].onended=()=>{if(active)chrome.runtime.sendMessage({type:'CAPTURE_ENDED'}).catch(()=>{});};
  processor.onaudioprocess=event=>{
    if(!active)return;
    const data=event.inputBuffer.getChannelData(0),copy=new Float32Array(data);let energy=0;
    for(const value of data)energy+=value*value;
    const voiced=Math.sqrt(energy/data.length)>0.009, now=context.currentTime*1000;
    if(voiced){
      if(!chunks.length){chunks.push(...lead);sampleCount=lead.reduce((n,c)=>n+c.length,0);lead=[];}
      lastVoice=now;voiceCount+=data.length;
    }
    if(chunks.length||voiced){chunks.push(copy);sampleCount+=copy.length;
      if(now-lastVoice>silenceMs || sampleCount/context.sampleRate>28)flush();
    }else{lead.push(copy);if(lead.length>2)lead.shift();}
  };
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message.target!=='offscreen')return;
  (message.type==='START'?start(message):stop()).then(()=>reply({ok:true})).catch(error=>reply({ok:false,error:error.message}));return true;
});
