// No install, secrets, network, or project code execution. Check the checkout before requesting a preview.
const fs = require("node:fs");
const cp = require("node:child_process");
const read = file => JSON.parse(fs.readFileSync(file,"utf8"));
const pkg = fs.existsSync("package.json") ? read("package.json") : {};
if(fs.existsSync("package.json")&&fs.existsSync("package-lock.json")){
 const root=read("package-lock.json").packages?.[""];
 if(root) for(const group of ["dependencies","devDependencies","optionalDependencies"])
  for(const [name,version] of Object.entries(pkg[group]||{}))
   if(root[group]?.[name]!==version)throw Error("Refresh package-lock.json for "+name);
}
if(fs.existsSync("vercel.json")){
 const cfg=read("vercel.json");
 const seen=new Set();
 for(const job of cfg.crons||[]){
  if(!job.path?.startsWith("/")||job.schedule?.trim().split(/\s+/).length!==5)throw Error("Invalid scheduled job");
  const key=job.path+" "+job.schedule;
  if(seen.has(key))throw Error("Repeated schedule: "+key);
  seen.add(key)
 }
}
const files=fs.existsSync(".git")?cp.execFileSync("git",["ls-files","-z"],{encoding:"utf8",maxBuffer:16e6}).split("\0"):[];
for(const path of files.filter(f=>/\.(?:[cm]?[jt]sx?|json|ya?ml)$/.test(f)&&!/(?:^|\/)(?:vendor|dist|node_modules)\//.test(f))){
 if(!fs.existsSync(path)||!fs.lstatSync(path).isFile()||fs.statSync(path).size>2000000)continue;
 if(/^<{7} [^\n]+\n[\s\S]*?^={7}\r?\n[\s\S]*?^>{7} /m.test(fs.readFileSync(path,"utf8")))throw Error("Unresolved merge in "+path);
}
console.log("Inputs verified")
