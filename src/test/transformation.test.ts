import {emptyInitiative} from "../lib/transformation-schema"
import {expect,it} from "vitest"
import {studio,template,reverse,crisis,finance,labour,service,trust,readProject,project,strategy} from "../lib/transformation"
import {newStudy,studySchema} from "../lib/lab-study"
import {redact} from "../lib/muhaki"
import {seal,unseal} from "../lib/lab-vault"
const t=(_:string,v:string)=>v
it("opens all industry projects and old studies",()=>{
 for(let i=0;i<12;i++)for(const lang of [t,(a:string)=>a]){
 const s=template(i,lang)
 expect(readProject(project(s))).toEqual(s)
 expect(s.rows).toHaveLength(6)
 }
 expect(studySchema.parse(newStudy())).toEqual(newStudy())
 expect(()=>readProject('{"format":"E20E Project","version":2}')).toThrow()
})
it("protects transitive dependencies and enforces target and spend",()=>{
 const s=template(1,t),x=s.studio!
 s.rows[0]!.critical=false
 const r=reverse(s,x)
 expect(r.blocked).toBe(3)
 expect(r.plans.length).toBeGreaterThan(0)
 for(const p of r.plans){
 expect(p.names).not.toContain("ERP");expect(p.investment).toBeLessThanOrEqual(x.limit);expect(p.net).toBeGreaterThanOrEqual(x.goal)
 }
 expect(reverse(s,{...x,goal:1e12}).plans).toHaveLength(0)
 expect(reverse(s,{...x,lag:36}).plans).toHaveLength(0)
})
it("accounts for downstream services and distinguishes a budget cut",()=>{
 const s=template(2,t),x=s.studio!
 const r=crisis(s,{...x,hours:8,loss:120000})
 expect(r.total).toBe(960000);expect(r.hit.map(a=>a.name)).toContain("Portal")
 expect(crisis(s,{...x,crisis:3,severity:30}).total).toBe(s.rows.reduce((a,v)=>a+v.cost,0)*.3)
})
it("discounts free cash flows and handles undefined IRR",()=>{
 const s=newStudy(),x=studio()
 x.years=1;x.debt=0;x.equity=10
 Object.assign(x.finance[0]!,{capex:100,annual:121})
 const a=finance(s,x)
 expect(a[0]!.npv).toBeCloseTo(10);expect(a[0]!.irr).toBeCloseTo(21);expect(a[1]!.irr).toBeNull()
})
it("separates time value from cash and computes weighted manual time",()=>{
 const x=studio();x.staff=[{name:"A",skill:"",people:2,hours:50,wage:40,auto:50,cash:10,training:25}]
 expect(labour(x)[0]).toMatchObject({hours:50,value:2000,cash:150})
 const a=template(4,t).studio!;expect(service(a)[0]!.manual).toBe(80)
})
it("rejects duplicate scenarios as independent evidence and removes names",async()=>{
 const s=template(1,t),x=s.studio!
 s.plans.push({...s.plans[0]!});expect(trust(s,x,t).flags.some(v=>v.includes("Equal"))).toBe(true)
 x.meeting=x.reason=x.watermark=x.attendees=x.staff[0]!.name=x.minutes=x.approved="PRIVATE"
 x.target=s.rows
 const safe=studySchema.parse(redact(s))
 expect(JSON.stringify(strategy(safe,t,String,s))).not.toContain("PRIVATE")
 expect(JSON.stringify(safe)).not.toContain("PRIVATE")
 expect(await unseal(await seal(s,'secret-12345'),'secret-12345')).toEqual(s)
},30000)

it("persists an independent initiative in a non-template study",()=>{
 const v={...newStudy(),studio:{...studio(),initiatives:[emptyInitiative()]}}
 expect(readProject(project(v))).toEqual(v)
})