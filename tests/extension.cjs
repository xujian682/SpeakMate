const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const root=__dirname+'/../extension/';
async function workerTest(){
 let listener;const messages=[],requests=[];
 const settings={apiKey:'test-secret',model:'deepseek-flash',part:'1',band:'6.5–7'};
 const chrome={action:{onClicked:{addListener(){}}},sidePanel:{open(){}},storage:{local:{get:async()=>settings}},
 tabs:{query:async()=>[{id:7,url:'https://example.com/practice'}]},runtime:{onConnect:{addListener(fn){fn({name:'practice',onDisconnect:{addListener(){}}});}},getContexts:async()=>[{contextType:'OFFSCREEN_DOCUMENT'}],onMessage:{addListener(fn){listener=fn;}},sendMessage:async msg=>{messages.push(structuredClone(msg));return {ok:true};}},tabCapture:{getMediaStreamId:async()=> 'only-tab-7'}};
 const encoder=new TextEncoder();
 const fetch=async(url,options)=>{
   requests.push({url,options});
   if(url.endsWith('/health'))return {json:async()=>({ready:true})};
   if(url.endsWith('/transcribe'))return {ok:true,json:async()=>({text:'Do you enjoy cooking?'})};
   assert.equal(options.headers.Authorization,'Bearer test-secret');
   const body=JSON.parse(options.body);assert.equal(body.thinking.type,'disabled');assert.equal(body.stream,true);
   const stream='data: {"choices":[{"delta":{"content":"Yes, "}}]}\n\ndata: {"choices":[{"delta":{"content":"I do. 思路：喜欢"}}]}\n\ndata: [DONE]\n\n';
   const bytes=encoder.encode(stream);
   return {ok:true,body:new ReadableStream({start(controller){for(let i=0;i<bytes.length;i+=7)controller.enqueue(bytes.slice(i,i+7));controller.close();}})};
 };
 const sandbox={chrome,fetch,AbortController,AbortSignal,TextDecoder,setTimeout,clearTimeout,console};
 vm.createContext(sandbox);vm.runInContext(fs.readFileSync(root+'worker.js','utf8'),sandbox);
 const call=msg=>new Promise(resolve=>listener(msg,{},resolve));
 assert.equal((await call({type:'START'})).ok,true);
 assert.equal((await call({type:'GET_STATE'})).listening,true);
 await call({type:'ANSWER',question:'Do you enjoy cooking?'});
 assert.equal((await call({type:'GET_STATE'})).answer,'Yes, I do. 思路：喜欢');
 await call({type:'AUDIO',audio:'AAAA',sampleRate:16000});
 await new Promise(r=>setTimeout(r,20));
 const local=requests.find(r=>r.url.endsWith('/transcribe'));
 assert.equal(local.options.headers['X-IELTS-Coach'],'1');
 await call({type:'STOP'});
 const n=requests.length;await call({type:'AUDIO',audio:'AAAA',sampleRate:16000});await new Promise(r=>setTimeout(r,20));
 assert.equal(requests.length,n);assert.equal((await call({type:'GET_STATE'})).listening,false);
 assert(messages.every(m=>!JSON.stringify(m).includes('test-secret')));
 console.log('PASS worker: tab-only start, local ASR request, split UTF-8 streaming, pause, no key in UI broadcasts');
}
async function audioTest(){
 let listener,ctx,proc,constraints;const messages=[];
 class Context{constructor(){ctx=this;this.sampleRate=16000;this.currentTime=0;this.destination={};}async resume(){}async close(){}createMediaStreamSource(){return {connect(){},disconnect(){}};}createGain(){return {gain:{},connect(){},disconnect(){}};}createScriptProcessor(){proc={connect(){},disconnect(){}};return proc;}}
 const track={stop(){},onended:null};
 const chrome={runtime:{onMessage:{addListener(fn){listener=fn;}},sendMessage:async msg=>messages.push(msg)}};
 const sandbox={chrome,AudioContext:Context,navigator:{mediaDevices:{getUserMedia:async c=>{constraints=c;return {getTracks:()=>[track],getAudioTracks:()=>[track]};}}},Float32Array,Int16Array,Uint8Array,Math,btoa:s=>Buffer.from(s,'binary').toString('base64')};
 vm.createContext(sandbox);vm.runInContext(fs.readFileSync(root+'offscreen.js','utf8'),sandbox);
 await new Promise(resolve=>listener({target:'offscreen',type:'START',streamId:'tab-id',silence:650},{},resolve));
 assert.equal(constraints.audio.mandatory.chromeMediaSource,'tab');assert.equal(constraints.video,false);
 for(let n=0;n<9;n++){ctx.currentTime+=4096/16000;const data=new Float32Array(4096);if(n>=1&&n<=4)for(let i=0;i<data.length;i++)data[i]=Math.sin(i/10)*.2;proc.onaudioprocess({inputBuffer:{getChannelData:()=>data}});}
 assert.equal(messages.length,1);assert.equal(messages[0].type,'AUDIO');assert.equal(messages[0].sampleRate,16000);
 assert(Buffer.from(messages[0].audio,'base64').length>16000);
 await new Promise(resolve=>listener({target:'offscreen',type:'STOP'},{},resolve));
 console.log('PASS audio: tab audio constraints, silence segmentation, PCM serialization, stop');
}
workerTest().then(audioTest).catch(error=>{console.error(error);process.exitCode=1;});

