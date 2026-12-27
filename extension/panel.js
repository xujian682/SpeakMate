const $=id=>document.getElementById(id);
const practicePort = chrome.runtime.connect({name:'practice'});
const fields=['apiKey','model','part','band','silence','profile'];
function render(state){
  $('status').textContent=state.status;$('question').textContent=state.question||'考官的下一个问题会出现在这里。';
  $('answer').textContent=state.answer||'等待题目。你也可以先在下方输入一道题测试接口。';
  $('error').hidden=!state.error;$('error').textContent=state.error||'';
  $('start').disabled=state.listening;$('stop').disabled=!state.listening;
}
async function send(message){try{return await chrome.runtime.sendMessage(message);}catch(error){$('error').hidden=false;$('error').textContent=error.message;}}
async function init(){
  const settings=await chrome.storage.local.get(fields);
  fields.forEach(id=>{if(settings[id]!==undefined)$(id).value=settings[id];});
  if(!settings.apiKey)$('settings').open=true;
  render(await send({type:'GET_STATE'}));
}
$('save').onclick=async()=>{
  const settings=Object.fromEntries(fields.map(id=>[id,$(id).value.trim()]));
  await chrome.storage.local.set(settings);$('status').textContent='设置已保存';$('settings').open=false;
};
$('start').onclick=async()=>{ $('start').disabled=true;const result=await send({type:'START'});if(!result?.ok)$('start').disabled=false;};
$('stop').onclick=()=>send({type:'STOP'});
$('retry').onclick=()=>send({type:'ANSWER'});
$('test').onclick=()=>{const question=$('manual').value.trim();if(question)send({type:'ANSWER',question});};
chrome.runtime.onMessage.addListener(message=>{if(message.type==='STATE')render(message.state);});
setInterval(()=>send({type:'PING'}),20000);
init();
