import { download, type Sheet } from "./lab-files";
const escape = (v: unknown) =>
  String(v)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export async function word(
  sheets: Sheet[],
  ar: boolean,
  title: string,
  ink: string,
  mark: string,
) {
  const Zip = (await import("jszip")).default,
    zip = new Zip();
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const rtl = ar ? "<w:bidi/>" : "";
  const para = (
    value: unknown,
    size = 21,
    color = "113D37",
    bold = false,
    breakPage = false,
  ) =>
    `<w:p><w:pPr>${breakPage ? "<w:pageBreakBefore/>" : ""}${rtl}<w:spacing w:before="65" w:after="85"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:cs="Arial"/>${bold ? "<w:b/><w:bCs/>" : ""}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${ar ? "<w:rtl/>" : ""}</w:rPr><w:t xml:space="preserve">${escape(value)}</w:t></w:r></w:p>`;
  const main =
    para("MUHAKI   /   E20E.Tools", 26, ink, true) +
    para(title, 44, "053E33", true) +
    para(mark, 24, "85562B") +
    para(sheets[0]?.rows[1]?.[1] ?? "") +
    sheets
      .slice(1)
      .map(
        (s, i) =>
          `<w:p><w:pPr>${rtl}</w:pPr><w:hyperlink w:anchor="part${i}"><w:r><w:rPr><w:color w:val="047962"/><w:u w:val="single"/></w:rPr><w:t>${i + 1}. ${escape(s.title)}</w:t></w:r></w:hyperlink></w:p>`,
      )
      .join("") +
    sheets
      .slice(1)
      .map((s, i) => {
        const n = s.rows[0]!.length,
          width = Math.floor(9800 / n);
        return (
          para("MUHAKI     " + mark, 18, ink, true, true) +
          `<w:bookmarkStart w:id="${i}" w:name="part${i}"/>` +
          para(s.title, 32, ink, true) +
          `<w:bookmarkEnd w:id="${i}"/><w:tbl><w:tblPr>${ar ? "<w:bidiVisual/>" : ""}<w:tblW w:w="9800" w:type="dxa"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${s.rows[0]!.map(() => '<w:gridCol w:w="' + width + '"/>').join("")}</w:tblGrid>${s.rows.map((row, k) => `<w:tr><w:trPr><w:cantSplit/>${k ? "" : "<w:tblHeader/>"}</w:trPr>${row.map((v) => `<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="${width}"/><w:shd w:fill="${k ? (k % 2 ? "E8F5EF" : "F9FBFA") : "064C40"}"/></w:tcPr>${para(v, n >= 5 ? 17 : 21, k ? "113D37" : "FFFFFF", !k)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>`
        );
      })
      .join("");
  zip.file(
    "[Content_Types].xml",
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.file(
    "_rels/.rels",
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  zip.file(
    "word/document.xml",
    `<w:document xmlns:w="${ns}"><w:body>${main}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1150" w:right="950" w:bottom="1150" w:left="950" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  );
  download(
    await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
    "MUHAKI.docx",
  );
}
