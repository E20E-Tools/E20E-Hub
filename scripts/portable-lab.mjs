import { build } from "esbuild";
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { resolve } from "node:path";
const folder = resolve(process.argv[2] ?? ".local");
await mkdir(folder, { recursive: true });
const images = {};
for (const f of await readdir("public/family")) {
  if (!f.endsWith(".webp") || f.includes("-")) continue;
  images[f.slice(0, -5)] =
    "data:image/webp;base64," +
    (await readFile("public/family/" + f)).toString("base64");
}
const { outputFiles } = await build({
  stdin: {
    contents: `
    import {createRoot} from "react-dom/client";
    import {useState} from "react";
    import {StudyLab} from "./src/studio/study";
    const images=${JSON.stringify(images)};
    function Local(){const [language,set]=useState("ar");return <><div className="switch"><button onClick={()=>set(language==="ar"?"en":"ar")}>{language==="ar"?"English":"العربية"}</button></div><StudyLab language={language} images={images}/></>}
    createRoot(document.getElementById("app")).render(<Local/>);
  `,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  minify: true,
  platform: "browser",
  write: false,
  jsx: "automatic",
  outfile: "lab.js",
  define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@": resolve("src") },
});
const js = outputFiles
  .find((f) => f.path.endsWith(".js"))
  .text.replace(/<\/script/gi, "<\\/script");
const css = await readFile("src/studio/study.css", "utf8");
await writeFile(
  resolve(folder, "E20E-Lab.html"),
  `<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="https://www.e20e.tools/"><title>MUHAKI | E20E Digital Enterprise Lab</title><style>body{font:16px/1.6 Arial,sans-serif;margin:0;background:#f4f7f4} .switch{text-align:center;margin-top:20px}.switch button{padding:8px 20px;color:white;background:#054437;border:0;border-radius:8px;cursor:pointer} @media print{.switch{display:none}} ${css}</style></head><body><div id="app"></div><script>${js}</script></body></html>`,
);
