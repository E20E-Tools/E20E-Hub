const fs = require("node:fs");
const path = require("node:path");
const assets = path.resolve(__dirname, "../public/e20e-family");

function install(root, output, entry, index, kind = "html") {
  const destination = path.resolve(root, output, "e20e-family");
  fs.mkdirSync(destination, { recursive: true });
  for (const name of fs.readdirSync(assets)) {
    if (name === "workspace.html" && index !== 0) continue;
    const target = path.join(destination, name);
    const source = path.join(assets, name);
    if (target !== source) fs.copyFileSync(source, target);
  }
  const file = path.resolve(root, entry);
  let text = fs.readFileSync(file, "utf8");
  if (text.includes('name="e20e-application"')) return;
  const tags = '<meta name="e20e-application" content="' + index + '" /><link rel="stylesheet" href="/e20e-family/family.css" />';
  const script = kind === "hub"
    ? '<script nonce={nonce} src="/e20e-family/family.js" defer />'
    : kind === "next"
      ? '<Script src="/e20e-family/family.js" strategy="afterInteractive" />'
      : kind === "react"
        ? '<script src="/e20e-family/family.js" defer />'
        : '<script src="/e20e-family/family.js" defer></script>';
  if (kind === "next") {
    text = 'import Script from "next/script";\n' + (text.includes("<head>") ? text.replace("<head>", "<head>\n        " + tags) : text.replace(/(<html[^>]*>)/, "$1\n      <head>" + tags + "</head>"));
  } else {
    if (!text.includes("</head>") || !text.includes("</body>")) throw Error("Missing document entry in " + file);
    text = text.replace("</head>", "  " + tags + "\n    </head>");
  }
  if (kind === "next") {
    text = text.replace("</body>", "  " + script + "\n      </body>");
  } else if (kind === "react" || kind === "hub") {
    text = text.replace("<Scripts />", script + "\n        <Scripts />");
  } else {
    text = text.replace("</body>", script + "\n  </body>");
  }
  fs.writeFileSync(file, text);
}
module.exports = { install };
if (require.main === module) install(...process.argv.slice(2,5), Number(process.argv[5]), process.argv[6]);
