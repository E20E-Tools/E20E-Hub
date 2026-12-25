import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
function uri(path, mime) {
  return "data:" + mime + ";base64," + readFileSync(path).toString("base64");
}
const names = "Nouri Mimari Marsadi Marji Mulhimi Mizani Manhaji Muhaki".split(
  " ",
);
const robots = Object.fromEntries(
  names.map((name) => [
    name,
    uri("public/family/" + name + ".webp", "image/webp"),
  ]),
);
const fixture = `
import {createRoot} from "react-dom/client"
import {useState} from "react"
import {QueryClient,QueryClientProvider} from "@tanstack/react-query"
import {Workspace} from "./src/components/admin/command-center"
import {riyadhDay} from "./src/lib/site-visits.shared"
import {Toaster} from "sonner"
const names=${JSON.stringify(names)}
const catalog={products:names.map(name=>({id:name,name}))}
const day=riyadhDay(), h=3600000, iso=n=>new Date(Date.now()-h*n).toISOString()
const clients=["سارة أحمد","يوسف علي","Hana Omar","مها سالم","John Smith","بدر محمد","ريم يونس","Omar Saleh"]
const demo={tickets:clients.map((name,i)=>({id:"00000000-0000-4000-8000-00000000000"+i,kind:"general",email:"demo"+i+"@example.test",name,product:names[i],archived:false,body:["أحتاج استشارة لتطوير البنية المؤسسية","طلب تدريب لفريق التخطيط","How do we run a demo?","استفسار عن ربط الأنظمة","Could we arrange a workshop?","أريد تجربة الأداة","مشروع تكامل مع التطبيقات","How can I arrange a trial?"][i],created:iso(i*13+1),status:"new",stage:["new","new","review","doing","waiting","new","done","done"][i],priority:i%4,first:i>5?iso(40):null,closed:i>5?iso(20):null,owner:null,linked:null,due:i===3?iso(1):null,revision:0})),channels:[],owners:[],reports:[],metrics:[],mail:null,ai:null,migrations:null,backup:null,scheduled:false}
const m=(dimension,label,hits)=>demo.metrics.push({day,dimension,label,hits})
m("visit","site",356);m("visit","product",173)
names.forEach((n,i)=>{m("journey","home_view_"+n,84-i*9);m("journey","home_compare_"+n,29-i*3);m("journey","home_launch_"+n,18-i*2)})
m("country","SA",189);m("country","EG",120);m("country","AE",47);m("source","Search",164);m("browser","Chrome",170);m("device","Mobile",199);m("language","ar",300)
for(let i=6;i<20;i++)m("hour",String(i),Math.round(35*Math.sin((i-6)/5)))
const qc=new QueryClient()
demo.owners=[{id:"00000000-0000-4000-8000-000000000099",email:"agent@example.test"}]
demo.mail={enabled:true,sent:iso(1),failed:null}
const history=new Map()
window.previewHistory=id=>history.get(id)||[]
function App(){
 const [,refresh]=useState(0)
 window.previewSave=({data})=>{
 const row=demo.tickets.find(x=>x.id===data.id)
 if(!row||row.revision!==data.revision) throw Error("conflict")
 const {note,...changes}=data
 Object.assign(row,changes,{revision:row.revision+1})
 history.set(data.id,[{actor:"Demo",action:data.archived?"archive":data.stage,note,at:iso(0)},...window.previewHistory(data.id)])
 refresh(n=>n+1)
 return true
 }
 const [ar,set]=useState(true),[dark,night]=useState(false)
 return <div dir={ar?"rtl":"ltr"} className={"ea-console "+(dark?"cc-night":"")}><div className="cc"><header><strong>E20E · {ar?"معاينة ببيانات افتراضية فقط":"Sample data only"}</strong><div className="cc-tools"><button onClick={()=>set(!ar)}>{ar?"English":"العربية"}</button><button onClick={()=>night(!dark)}>◐</button></div></header><Workspace t={(a,b)=>ar?a:b} d={demo} catalog={catalog} go={()=>alert("Preview only")}/></div><Toaster/></div>
}
createRoot(document.getElementById("root")).render(<QueryClientProvider client={qc}><App/></QueryClientProvider>)
`;
const bundle = await build({
  stdin: { contents: fixture, loader: "tsx", resolveDir: process.cwd() },
  bundle: true,
  write: false,
  outdir: "preview",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "isolated-demo",
      setup(b) {
        b.onResolve(
          { filter: /command\.functions|admin\.functions|^\.\/ui$/ },
          () => ({ path: "mock", namespace: "fixture" }),
        );
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents:
            'export const commandTimeline=async({data})=>window.previewHistory(data),commandSave=async arg=>window.previewSave(arg),commandProbe=commandData,addRequestReply=commandData,useAdminCopy=()=>({language:"ar"}); export async function commandData(){throw Error("Offline preview")}',
        }));
        b.onLoad({ filter: /command-report\.tsx$/ }, (a) => ({
          loader: "tsx",
          contents: readFileSync(a.path, "utf8").replace(
            /(["'])\/family\/\1\s*\+\s*p.name\s*\+\s*["']\.webp["']/g,
            "(" + JSON.stringify(robots) + ")[p.name]",
          ),
        }));
        b.onLoad({ filter: /command-center\.tsx$/ }, (a) => ({
          loader: "tsx",
          contents: readFileSync(a.path, "utf8")
            .replace(/sessionStorage\.(setItem|removeItem)\([^)]*\)/g, "void 0")
            .replace(/location.assign\([^;]+;/g, 'alert("Preview only");'),
        }));
      },
    },
  ],
});
const css = bundle.outputFiles.find((f) => f.path.endsWith(".css")).text;
const js = bundle.outputFiles.find((f) => f.path.endsWith(".js")).text;
writeFileSync(
  "../E20E-Command-Preview.html",
  `<!DOCTYPE html><html lang="ar"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:;font-src data:"><title>E20E · Preview</title><style>@font-face{font-family:Cairo;src:url(${uri("node_modules/@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2", "font/woff2")})}*{box-sizing:border-box;margin:0}body{font-family:Cairo,Arial,sans-serif}.ea-console{--console-card:var(--ea-surface,#fff);--console-ink:var(--ea-ink,#103a33);--console-muted:var(--ea-muted,#526961);--console-accent:var(--ea-accent,#087d63);--console-line:var(--ea-line,#d5e2da);padding:3vw;min-height:100vh;background:var(--ea-paper,#f1f5f2)}.cc{max-width:1250px;margin:auto}${css}</style><div id="root"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></html>`,
);
