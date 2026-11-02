const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('mc',{
 init:()=>ipcRenderer.invoke('init'),
 addAccount:email=>ipcRenderer.invoke('add-account',email),
 removeAccount:id=>ipcRenderer.invoke('remove-account',id),
 saveServer:form=>ipcRenderer.invoke('server',form),
 connect:id=>ipcRenderer.invoke('connect',id),
 disconnect:id=>ipcRenderer.invoke('disconnect',id),
 chat:(id,message)=>ipcRenderer.invoke('chat',id,message),
 openMicrosoft:uri=>ipcRenderer.invoke('external',uri),
 on:(event,callback)=>{
   if(!['account-status','account-log','state-changed'].includes(event))throw Error('Unsupported event')
   const handler=(_evt,payload)=>callback(payload)
   ipcRenderer.on(event,handler)
   return()=>ipcRenderer.removeListener(event,handler)
 }
})
