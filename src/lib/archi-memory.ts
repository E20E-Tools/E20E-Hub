// @ts-nocheck
export function archiMemory(call,restore){
 let rev=0,uid="",dirty=false,closed=false,loaded=false,failed=false
 let queue=Promise.resolve().then(()=>call("load",{},"")).then(data=>{
  rev=data.rev; uid=data.uid||""
  if(!Number.isSafeInteger(rev))throw Error()
  loaded=true
  if(!closed&&!dirty&&rev>0&&Array.isArray(data.items))restore(data.items)
 }).catch(()=>{failed=true})
 function save(items){
  if(closed)return
  dirty=true
  const snapshot=items.slice(-40)
  queue=queue.then(async()=>{
    if(!loaded||failed)return
    const result=await call("save",{items:snapshot,rev},uid)
    if(result.conflict||!Number.isSafeInteger(result.rev))throw Error()
    rev=result.rev
  }).catch(()=>{failed=true;console.warn("Archi history could not be saved. Reopen to reload the latest version.")})
 }
 return {save,close(){closed=true},ready:()=>queue}
}
