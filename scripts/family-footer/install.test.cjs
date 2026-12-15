const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { installReact, installStatic } = require("./install.cjs");

test("a new launch page includes offline credits without adding a proxy rewrite", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"e20e-static-"));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  fs.writeFileSync(path.join(root,"index.html"), "<html><head></head><body><main>App</main></body></html>");
  fs.writeFileSync(path.join(root,"vercel.json"), JSON.stringify({rewrites:[{source:"/(.*)", destination:"/index.html"}]}));
  installStatic(root);
  installStatic(root);
  const html = fs.readFileSync(path.join(root,"index.html"),"utf8");
  assert.equal(html.match(/role="contentinfo"/g).length,1);
  assert.equal(html.match(/target="_blank"/g).length,3);
  assert.ok(!html.includes("e20e-credits.js"));
  const { rewrites } = JSON.parse(fs.readFileSync(path.join(root,"vercel.json")));
  assert.deepEqual(rewrites.map(r=>r.source),["/(.*)"]);
});

test("React launch template installs once and keeps the client directive first", t=>{
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"e20e-react-"));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const file = path.join(root,"main.tsx");
  fs.writeFileSync(file, '"use client";\nimport App from "./App";\nexport default () => <><App/>{/* e20e-credits */}</>');
  installReact(root,"components","main.tsx");
  installReact(root,"components","main.tsx");
  const src = fs.readFileSync(file,"utf8");
  assert.equal(src.match(/<FamilyFooter/g).length,1);
  assert.ok(src.startsWith('"use client";'));
  assert.ok(fs.existsSync(path.join(root,"components","FamilyFooter.tsx")));
});