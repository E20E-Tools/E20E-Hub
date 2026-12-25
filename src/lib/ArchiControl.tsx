// @ts-nocheck
"use client"
import {useRef,useEffect} from "react"
import {archiCall} from "./qwen-review.functions"
function mountArchi(host,call){
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{display:block;margin:16px 0;color:#123e37;font:15px/1.5 Quicksand,system-ui,sans-serif;text-align:left}
 details{border:1px solid #b9d7ce;background:#f6fbf9;border-radius:16px;overflow:hidden}
 summary{cursor:pointer;padding:16px 20px;background:linear-gradient(105deg,#073933,#07574b);color:white;font-size:17px;font-weight:700}
 summary span{color:#82efd2;font-size:12px;float:right;font-weight:500}form{padding:18px}
 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:12px;margin:0 0 14px}
 .grid div{padding:12px 14px;border:1px solid #d8e7e1;background:white;border-radius:10px;font-size:13px}b{display:block;font-size:21px}
 label{display:block;font-weight:600;margin:6px 0}select,input[type=number]{display:block;width:100%;box-sizing:border-box;font:inherit;border-radius:8px;border:1px solid #98bcb2;padding:9px;color:#123e37;background:white}
 input{accent-color:#007862}button{font:inherit;cursor:pointer;background:#056656;border:0;color:white;padding:9px 16px;border-radius:9px;margin:8px 10px 0 0}
 button[type=button]{background:#dceee8;color:#064139}button:disabled{opacity:.5}
 output{font-size:14px}small{display:block;margin:10px 0;color:#41655e}fieldset{border:0;padding:0;min-width:0}
 </style><details dir="ltr"><summary><span>QWEN</span>Archi AI · Administration</summary>
 <form><fieldset disabled><div class="grid" id="stats"></div>
 <small>Current month · UTC · Estimated USD for measured tokens only. No conversation text is shown.</small>
 <div class="grid"><label>Primary model<select name="primary"><option value="alibaba/qwen3.5-flash">Qwen 3.5 Flash</option><option value="alibaba/qwen3-next-80b-a3b-instruct">Qwen 3 Next 80B</option></select></label>
 <label>Maximum output tokens<input name="maxTokens" type="number" required min="256" max="8192"></label></div>
 <label><input name="enabled" type="checkbox"> Enable Qwen</label>
 <label><input name="fallback" type="checkbox"> Retry with the other model on temporary failure</label>
 <small>Changes apply to new requests. Existing access and usage limits still apply.</small>
 <button type="submit">Save changes</button></fieldset><button type="button">Refresh</button><output role="status"></output></form></details>`
 const form=root.querySelector("form"),fields=form.elements,info=root.querySelector("output")
 let pending=false
 async function run(save=false){
 if(pending)return
 pending=true;info.textContent=save?"Saving…":"Loading…"
 const payload=save?{enabled:fields.enabled.checked,fallback:fields.fallback.checked,primary:fields.primary.value,maxTokens:Number(fields.maxTokens.value)}:{}
 fields[0].disabled=true
 try{
 const {config,usage}=await call(save?"set":"admin",payload)
 const cfg=config||{enabled:true,fallback:true,primary:"alibaba/qwen3.5-flash",maxTokens:2400}
 for(const key of ["enabled","fallback"])fields[key].checked=cfg[key]
 fields.primary.value=cfg.primary;fields.maxTokens.value=cfg.maxTokens
 let calls=0,errors=0,tokens=0,cost=0
 for(const [name,row] of Object.entries(usage||{})){
 const flash=name.endsWith("flash");calls+=row.calls;errors+=row.errors;tokens+=row.input+row.output;cost+=(row.input*(flash?.1:.09)+row.output*(flash?.4:1.1))/1e6
 }
 const stats=root.querySelector("#stats");stats.replaceChildren()
 for(const [label,value] of [["Requests",calls],["Errors",errors],["Tokens",tokens],["Estimated cost","$"+cost.toFixed(5)]]){
 const item=document.createElement("div"),n=document.createElement("b");n.textContent=value.toLocaleString();item.append(label,n);stats.append(item)}
 fields[0].disabled=false;info.textContent=save?"Saved":"Up to date"
 }catch{info.textContent="Could not access AI settings. Check your permissions and retry."}finally{pending=false}
 }
 root.querySelector("details").ontoggle=e=>{if(e.target.open)void run()}
 form.onsubmit=e=>{e.preventDefault();void run(true)}
 root.querySelector('button[type=button]').onclick=()=>void run()
}

export default function ArchiControl({org="",uid=""}){
 const ref=useRef(null)
 useEffect(()=>{if(ref.current)mountArchi(ref.current,(action,payload)=>archiCall({data:{action,payload}}))},[org,uid])
 return <section key={uid+org} ref={ref} aria-label="Archi AI" style={{display:"block"}}/>
}