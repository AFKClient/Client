let state={settings:{accounts:[]},runtime:{}},selected=null
const logs=new Map()
const $=id=>document.getElementById(id)
function notify(message){$('toast').textContent=message;setTimeout(()=>{if($('toast').textContent===message)$('toast').textContent=''},4500)}
async function action(promise){try{await promise}catch(e){notify(e.message||String(e))}}
function statusFor(id){return state.runtime[id]?.status||'offline'}
function paint(){
 const {settings,runtime}=state
 $('count').textContent=`${settings.accounts.length} / 5`
 $('online-count').textContent=`${Object.values(runtime).filter(r=>r.status==='online').length} online`
 const active=Object.values(runtime).some(r=>r.status!=='offline')
 for(const input of ['host','port','version','reconnect'])$(input).disabled=active
 $('host').value=settings.host;$('port').value=settings.port;$('version').value=settings.version;$('reconnect').checked=settings.reconnect
 $('server-form').querySelector('button').disabled=active
 $('add-open').disabled=settings.accounts.length>=5
 $('accounts').replaceChildren()
 settings.accounts.forEach(a=>{
  const b=document.createElement('button');b.className='account'+(a.id===selected?' active':'')
  const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=a.email[0].toUpperCase()
  const detail=document.createElement('span');detail.className='detail'
  const strong=document.createElement('strong');strong.textContent=a.email
  const small=document.createElement('small');const dot=document.createElement('span');dot.className='dot '+statusFor(a.id)
  small.append(dot,document.createTextNode(statusFor(a.id).replace('-',' ')))
  detail.append(strong,small);b.append(avatar,detail);b.onclick=()=>{selected=a.id;paint()};$('accounts').append(b)
 })
 if(!settings.accounts.some(a=>a.id===selected))selected=settings.accounts[0]?.id||null
 const a=settings.accounts.find(a=>a.id===selected),r=runtime[selected]||{}
 $('selected-name').textContent=a?.email||'Choose an account'
 $('selected-status').textContent=a?`${r.status||'offline'}${r.username?' • '+r.username:''}`:'No account selected'
 $('connect').disabled=!a||Boolean(r.status&&r.status!=='offline')
 $('disconnect').disabled=!a||!r.status||r.status==='offline'
 $('chat-input').disabled=r.status!=='online'
 $('chat-form').querySelector('button').disabled=r.status!=='online'
 $('sign-in').hidden=!r.login?.code
 $('sign-code').textContent=r.login?.code||''
 showLogs()
}
function showLogs(){
 const c=$('console');c.replaceChildren()
 const data=logs.get(selected)||[]
 if(!data.length){const span=document.createElement('span');span.className='placeholder';span.textContent='No messages yet. Connect this account to see server chat.';c.append(span)}
 data.forEach(x=>{const line=document.createElement('div');line.className='line '+x.type;const time=document.createElement('span');time.className='time';time.textContent=new Date(x.at).toLocaleTimeString();line.append(time,document.createTextNode(x.text));c.append(line)})
 c.scrollTop=c.scrollHeight
}
$('add-open').onclick=()=>{$('modal').hidden=false;$('email').focus()}
$('cancel-add').onclick=()=>{$('modal').hidden=true}
$('account-form').onsubmit=async e=>{e.preventDefault();try{const a=await window.mc.addAccount($('email').value);selected=a.id;$('email').value='';$('modal').hidden=true}catch(err){notify(err.message)}}
$('server-form').onsubmit=e=>{e.preventDefault();action(window.mc.saveServer({host:$('host').value,port:$('port').value,version:$('version').value,reconnect:$('reconnect').checked}))}
$('connect').onclick=()=>selected&&action(window.mc.connect(selected))
$('disconnect').onclick=()=>selected&&action(window.mc.disconnect(selected))
$('chat-form').onsubmit=e=>{e.preventDefault();if(!selected)return;const message=$('chat-input').value;action(window.mc.chat(selected,message));$('chat-input').value=''}
$('clear-log').onclick=()=>{logs.set(selected,[]);showLogs()}
$('copy-code').onclick=()=>navigator.clipboard.writeText($('sign-code').textContent).then(()=>notify('Code copied')).catch(()=>notify('Unable to copy code'))
$('open-signin').onclick=()=>action(window.mc.openMicrosoft('https://www.microsoft.com/link'))
window.mc.on('state-changed',s=>{state=s;paint()})
window.mc.on('account-status',s=>{state.runtime[s.id]=s;paint()})
window.mc.on('account-log',line=>{const a=logs.get(line.id)||[];a.push(line);if(a.length>300)a.splice(0,a.length-300);logs.set(line.id,a);if(selected===line.id)showLogs()})
window.mc.init().then(s=>{state=s;selected=s.settings.accounts[0]?.id||null;paint()}).catch(e=>notify(e.message))
