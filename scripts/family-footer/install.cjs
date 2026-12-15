const fs = require("node:fs");
const path = require("node:path");
const template = name => fs.readFileSync(path.join(__dirname, name), "utf8");
const write = (name, content) => fs.writeFileSync(name, content.replace(/\r\n/g, "\n"));
function installReact(root, folder = "src/components", entry) {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, {recursive:true});
  write(path.join(dir, "FamilyFooter.tsx"), template("FamilyFooter.tsx.txt"));
  write(path.join(dir, "e20e-credits.css"), template("e20e-credits.css"));
  if (!entry) return;
  const file = path.join(root, entry);
  const src = fs.readFileSync(file, "utf8");
  if (src.includes("<FamilyFooter")) return;
  const marker = "{/* e20e-credits */}";
  if (!src.includes(marker)) throw Error("Add " + marker + " at the end of the layout");
  const relative = path.relative(path.dirname(file),path.join(dir, "FamilyFooter")).replaceAll("\\","/");
  const importLine = 'import { FamilyFooter } from "./' + relative + '";\n';
  const next = src.replace(marker, "<FamilyFooter />");
  const pos = next.search(/^import /m);
  if (pos < 0) throw Error("Expected a layout with imports");
  fs.writeFileSync(file, next.slice(0,pos) + importLine + next.slice(pos));
}

function installStatic(root, output = ".", pages = ["index.html"], dark = true) {
  const dir = path.join(root,output);
  write(path.join(dir,"e20e-credits.css"),template("e20e-credits.css") + (dark ? "\n.e20e-credits { --credits-accent: #7de4be; color: #eef9f5; }\n" : ""));
  for (const page of pages) {
    const file = path.join(dir,page);
    let html = fs.readFileSync(file,"utf8");
    if (html.includes('class="e20e-credits"')) continue;
    const marker = "<!--e20e-credits-->";
    const end = html.includes("</body>") ? "</body>" : "</html>";
    const head = html.includes("</head>") ? "</head>" : "</title>";
    if (!html.includes(head) || !html.includes(end)) throw Error("Expected a complete HTML page");
    const style = '<link rel="stylesheet" href="e20e-credits.css">';
    const content = template("credits.html").trim();
    html = html.replace(head, head === "</head>" ? style + head : head + style);
    html = html.includes(marker) ? html.replace(marker,content) : html.replace(end,content + end);
    fs.writeFileSync(file,html);
  }
}

module.exports = {installStatic, installReact};
if (require.main === module) {
  const [kind, root, folder, entry] = process.argv.slice(2);
  if (kind === "static" && root) installStatic(root, folder);
  else if (kind === "react" && root && entry) installReact(root, folder, entry);
  else throw Error("Use static ROOT [OUTPUT] or react ROOT COMPONENTS ENTRY");
}
