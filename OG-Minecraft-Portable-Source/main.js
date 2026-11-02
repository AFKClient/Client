'use strict'
const { app, BrowserWindow, ipcMain, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const mineflayer = require('mineflayer')

app.setAppUserModelId('local.ogdesktop.client')
let mainWindow
const active = new Map()
let dataDir, settingsFile, tokenDir, settings
const limit = 5
const clean = s => String(s ?? '').trim()
function validServer(host) { return /^[a-zA-Z0-9_.-]{1,253}$/.test(host) && !host.includes('..') }
function emit(event, payload) { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(event, payload) }
function persist() {
  const tmp = settingsFile + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(settings,null,2), { mode: 0o600 })
  fs.renameSync(tmp, settingsFile)
}
function snapshot() {
  return { settings, runtime: Object.fromEntries(settings.accounts.map(a => {
    const r=active.get(a.id)
    return [a.id, { status:r?.status || 'offline', username:r?.bot?.username || null, since:r?.since || null, login:r?.login || null }]
  })) }
}
function update(id) { const r=active.get(id); emit('account-status', { id, status:r?.status || 'offline', username:r?.bot?.username || null, since:r?.since || null, login:r?.login || null }) }
function log(id, text, type='info') { emit('account-log', { id, text:String(text).slice(0,1200), type, at:new Date().toISOString() }) }
function getAccount(id) { const a=settings.accounts.find(x=>x.id===id); if(!a)throw Error('Account not found'); return a }
function stop(id) {
  const r=active.get(id)
  if(!r)return
  r.stopping=true
  if(r.timer)clearTimeout(r.timer)
  if(r.bot) { try{r.bot.quit('Disconnected by user')}catch{}; try{r.bot.end()}catch{} }
  active.delete(id);update(id);log(id,'Disconnected by user')
}
function start(id) {
  const a=getAccount(id)
  if(active.has(id))return
  const r={status:'connecting',stopping:false,bot:null,timer:null,since:null,login:null}
  active.set(id,r);update(id)
  function launch() {
    if(r.stopping)return
    r.status='connecting'; r.login=null; update(id)
    log(id,`Connecting to ${settings.host}:${settings.port}...`)
    let bot
    try {
      bot=mineflayer.createBot({
        host:settings.host, port:settings.port, username:a.email, auth:'microsoft',
        profilesFolder:tokenDir,
        ...(settings.version !== 'auto' ? {version:settings.version}:{}),
        onMsaCode: d => {
          if(r.stopping)return
          const uri=String(d.verification_uri||d.verificationUri||'https://www.microsoft.com/link')
          const code=String(d.user_code||d.userCode||'')
          r.login={ uri, code };r.status='sign-in';update(id)
          log(id,'Microsoft sign-in required. Use the code shown in this app.', 'warn')
        }
      })
    } catch(e) { log(id,`Connection failed: ${e.message}`,'error'); schedule(); return }
    r.bot=bot
    bot.once('spawn',()=>{if(r.stopping)return;r.status='online';r.login=null;r.since=Date.now();update(id);log(id,`Connected as ${bot.username}`,'success')})
    bot.on('messagestr', msg=>{if(!r.stopping)log(id, String(msg).replace(/[\r\n]/g,' '),'chat')})
    bot.on('kicked',reason=>{if(!r.stopping)log(id,`Kicked: ${typeof reason==='string'?reason:JSON.stringify(reason)}`,'warn')})
    bot.on('error',err=>{if(!r.stopping)log(id,`Error: ${err.message}`,'error')})
    bot.once('end',reason=>{if(r.stopping)return;r.bot=null;r.since=null;r.login=null;log(id,`Connection ended: ${reason||'unknown'}`,'warn');schedule()})
  }
  function schedule(){
    if(r.stopping)return
    if(!settings.reconnect){active.delete(id);update(id);return}
    r.status='reconnecting';update(id)
    log(id,'Retrying in 15 seconds...')
    if(r.timer)clearTimeout(r.timer)
    r.timer=setTimeout(()=>{r.timer=null;launch()},15000)
  }
  launch()
}
function register() {
  ipcMain.handle('init',()=>snapshot())
  ipcMain.handle('add-account',(_,email)=>{
    email=clean(email)
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw Error('Enter a valid Microsoft account email')
    if(settings.accounts.length>=limit)throw Error(`Maximum ${limit} accounts`)
    if(settings.accounts.some(a=>a.email.toLowerCase()===email.toLowerCase()))throw Error('Account already added')
    const a={id:require('node:crypto').randomUUID(),email}
    settings.accounts.push(a);persist();emit('state-changed',snapshot());return a
  })
  ipcMain.handle('remove-account',(_,id)=>{getAccount(id);stop(id);settings.accounts=settings.accounts.filter(a=>a.id!==id);persist();emit('state-changed',snapshot());return true})
  ipcMain.handle('server',(_,form)=>{
    const host=clean(form?.host), port=Number(form?.port),version=clean(form?.version||'auto')
    if(!validServer(host))throw Error('Enter a valid hostname or IP (without https://)')
    if(!Number.isInteger(port)||port<1||port>65535)throw Error('Port must be 1–65535')
    if(version!=='auto'&&!/^\d+\.\d+(?:\.\d+)?$/.test(version))throw Error('Version should be auto or a Minecraft version (e.g. 1.21.4)')
    if(active.size)throw Error('Disconnect all accounts before changing servers')
    settings.host=host;settings.port=port;settings.version=version;settings.reconnect=Boolean(form.reconnect)
    persist();emit('state-changed',snapshot());return true
  })
  ipcMain.handle('connect',(_,id)=>{start(id);return true})
  ipcMain.handle('disconnect',(_,id)=>{getAccount(id);stop(id);return true})
  ipcMain.handle('chat',(_,id,message)=>{
    const r=active.get(id)
    if(r?.status!=='online'||!r.bot)throw Error('Account is not connected')
    message=clean(message)
    if(!message||message.length>256)throw Error('Chat message must be 1–256 characters')
    r.bot.chat(message);log(id,`You: ${message}`,'sent');return true
  })
  ipcMain.handle('external',(_,uri)=>{
    if(uri!=='https://www.microsoft.com/link' && uri!=='https://microsoft.com/link' && uri!=='https://login.live.com/oauth20_remoteconnect.srf')throw Error('Only official Microsoft sign-in pages are permitted')
    return shell.openExternal(uri)
  })
}
app.whenReady().then(()=>{
  dataDir=app.getPath('userData');fs.mkdirSync(dataDir,{recursive:true})
  tokenDir=path.join(dataDir,'auth-cache');fs.mkdirSync(tokenDir,{recursive:true,mode:0o700})
  settingsFile=path.join(dataDir,'settings.json')
  settings={host:'og-donutsmp.net',port:25565,version:'auto',reconnect:true,accounts:[]}
  if(fs.existsSync(settingsFile)) {
    try {
      const saved=JSON.parse(fs.readFileSync(settingsFile,'utf8'))
      settings={...settings,...saved,accounts:Array.isArray(saved.accounts)?saved.accounts.slice(0,limit):[]}
    }catch(e){console.error('Unable to read settings:',e.message)}
  }
  register()
  mainWindow=new BrowserWindow({width:1180,height:770,minWidth:900,minHeight:640,backgroundColor:'#101827',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}})
  mainWindow.setMenuBarVisibility(false)
  mainWindow.loadFile(path.join(__dirname,'ui','index.html'))
  mainWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  mainWindow.webContents.on('will-navigate',e=>e.preventDefault())
})
app.on('before-quit',()=>{for(const id of [...active.keys()])stop(id)})
app.on('window-all-closed',()=>app.quit())
