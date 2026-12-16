import { portfolioSchema, type App } from "./lab-study";
export type Sheet = { title: string; rows: (string | number)[][] };
const keys = [
  "name",
  "cost",
  "users",
  "critical",
  "status",
  "goal",
  "capability",
  "process",
  "data",
  "tech",
  "depends",
] as const;
export const sampleRows: App[] = [
  {
    name: "ERP",
    cost: 350000,
    users: 500,
    critical: true,
    status: "current",
    goal: "Efficiency",
    capability: "Finance",
    process: "Billing",
    data: "Invoices",
    tech: "SQL",
    depends: "CRM",
  },
  {
    name: "CRM",
    cost: 150000,
    users: 200,
    critical: false,
    status: "current",
    goal: "Growth",
    capability: "Sales",
    process: "Sales",
    data: "Clients",
    tech: "Cloud",
    depends: "",
  },
  {
    name: "Reports",
    cost: 60000,
    users: 20,
    critical: false,
    status: "duplicate",
    goal: "Insight",
    capability: "BI",
    process: "Reporting",
    data: "Orders",
    tech: "BI",
    depends: "ERP;CRM",
  },
  {
    name: "Legacy BI",
    cost: 90000,
    users: 18,
    critical: false,
    status: "legacy",
    goal: "Insight",
    capability: "BI",
    process: "Reporting",
    data: "Orders",
    tech: "SQL",
    depends: "ERP",
  },
];
export function inventory(rows: App[]): Sheet {
  return {
    title: "Applications",
    rows: [
      [...keys],
      ...rows.map((row) =>
        keys.map((k) =>
          k === "critical" ? (row.critical ? "yes" : "no") : row[k],
        ),
      ),
    ],
  };
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function book() {
  const Excel = (await import("exceljs")).default;
  return new Excel.Workbook();
}
export async function readSheet(file: File) {
  if (file.size > 3000000) throw Error();
  const wb = await book();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  if (
    !ws ||
    ws.rowCount > 501 ||
    ws.columnCount > keys.length ||
    keys.some((k, i) => ws.getCell(1, i + 1).value !== k)
  )
    throw Error();
  const rows: unknown[] = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const entry = Object.fromEntries(
      keys.map((k, i) => {
        const v = row.getCell(i + 1).value;
        if (
          v != null &&
          typeof v !== "number" &&
          typeof v !== "string" &&
          typeof v !== "boolean"
        )
          throw Error();
        if (k === "users" || k === "cost") return [k, v];
        const value = String(v ?? "").trim();
        if (k === "critical") {
          if (!/^(yes|no|true|false|نعم|لا)$/i.test(value)) throw Error();
          return [k, /^(yes|true|نعم)$/i.test(value)];
        }
        return [k, value];
      }),
    );
    rows.push(entry);
  });
  if (!rows.length) throw Error();
  return portfolioSchema.parse(rows);
}
export async function excel(sheets: Sheet[], name: string, rtl: boolean) {
  const wb = await book();
  sheets.forEach(({ title, rows }, k) => {
    const sheet = wb.addWorksheet(
      k + 1 + " " + title.replace(/[\\/*?:[\]]/g, " ").slice(0, 26),
      { views: [{ state: "frozen", ySplit: 1, rightToLeft: rtl }] },
    );
    sheet.addRows(rows);
    sheet.columns.forEach((col, i) => {
      col.width = Math.min(
        65,
        Math.max(16, ...rows.map((r) => String(r[i] ?? "").length + 4)),
      );
    });
    sheet.eachRow((row, n) => {
      row.height = n === 1 ? 32 : 38;
      row.eachCell((cell) => {
        cell.font = {
          name: "Arial",
          bold: n === 1,
          color: { argb: n === 1 ? "FFFFFFFF" : "FF103D36" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: n === 1 ? "FF075446" : n % 2 ? "FFE6F5EE" : "FFFFFFFF",
          },
        };
        cell.alignment = {
          vertical: "middle",
          wrapText: true,
          horizontal: rtl ? "right" : "left",
        };
      });
    });
  });
  download(new Blob([await wb.xlsx.writeBuffer()]), name + ".xlsx");
}
export async function slides(
  sheets: Sheet[],
  rtl: boolean,
  logo: string,
  title?: string,
) {
  const PPT = (await import("pptxgenjs")).default;
  const doc = new PPT();
  doc.layout = "LAYOUT_WIDE";

  doc.rtlMode = rtl;
  let page = 1;
  const cover = doc.addSlide();
  cover.background = { color: "063D36" };
  const align = rtl ? ("right" as const) : ("left" as const);
  const heading = (text: string, y: number, size: number, color: string) => {
    cover.addText(text, {
      fontFace: "Arial",
      x: 0.84,
      y,
      w: 11.55,
      h: 1,
      align,
      fontSize: size,
      bold: true,
      color,
      fit: "shrink",
      rtlMode: rtl,
    });
  };
  heading("MUHAKI   /   E20E.Tools", 0.55, 18, "90E3C6");
  heading(title ?? sheets[1]?.title ?? "", 2, 33, "FFFFFF");
  heading(String(sheets[0]?.rows[1]?.[0] ?? ""), 3, 24, "F2CB77");
  heading(String(sheets[0]?.rows[1]?.[1] ?? ""), 5.5, 15, "C7EADC");
  if (logo)
    cover.addImage({
      data: logo,
      x: rtl ? 0.8 : 10.8,
      y: 0.45,
      w: 1.6,
      h: 1,
      sizing: { type: "contain", w: 1.6, h: 1 },
    });
  for (const sheet of sheets.slice(1)) {
    const col = sheet.rows[0]!.indexOf("TCO");
    if (col > 0) {
      const samples = sheet.rows.slice(1).map((row) =>
        Number(
          String(row[col])
            .replace(/[,٬‎‏؜]/g, "")
            .replace(/٫/g, ".")
            .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)),
        ),
      );
      if (samples.length && samples.every(Number.isFinite)) {
        page++;
        const chart = doc.addSlide();
        chart.background = { color: "F6FAF8" };
        chart.addText(
          (rtl ? "مقارنة التكلفة الكلية للملكية" : "Total cost of ownership") +
            " · TCO",
          {
            x: 0.6,
            y: 0.36,
            w: 12,
            h: 0.7,
            align,
            bold: true,
            color: "063D36",
            fontSize: 24,
          },
        );
        chart.addChart(
          doc.ChartType.bar,
          [
            {
              name: "TCO",
              labels: sheet.rows.slice(1).map((r) => String(r[0])),
              values: samples,
            },
          ],
          {
            x: 0.6,
            y: 1.45,
            w: 12,
            h: 5.15,
            barDir: "bar",
            chartColors: ["087862", "D6A84C", "154C45", "35A484"],
            showValue: true,
            dataLabelPosition: "inEnd",
            dataLabelColor: "FFFFFF",
            dataLabelFormatCode: "#,##0",
            catAxisLabelFontSize: 13,
            showLegend: false,
          },
        );
        chart.addText(String(sheets[0]?.rows[1]?.[1] ?? ""), {
          x: 0.6,
          y: 6.8,
          w: 12,
          h: 0.35,
          align,
          color: "075446",
          fontSize: 11,
        });
      }
    }

    const [head, ...body] = sheet.rows;
    for (let i = 0; i < body.length; i += 5) {
      const slide = doc.addSlide();
      slide.background = { color: "F6FAF8" };
      slide.addText(sheet.title, {
        x: 0.55,
        y: 0.3,
        w: 10,
        h: 0.8,
        fontFace: "Arial",
        bold: true,
        fontSize: 25,
        color: "063D36",
        align: rtl ? "right" : "left",
      });
      if (logo)
        slide.addImage({
          data: logo,
          x: 11.3,
          y: 0.2,
          w: 1.4,
          h: 0.9,
          sizing: { type: "contain", w: 1.4, h: 0.9 },
        });
      const rows = [head!, ...body.slice(i, i + 5)].map((r, j) => {
        const values = rtl ? [...r].reverse() : r;
        return values.map((v) => ({
          text: String(v),
          options: {
            bold: !j,
            color: j ? "123C34" : "FFFFFF",
            fill: { color: j ? "FFFFFF" : "075446" },
          },
        }));
      });
      slide.addTable(rows, {
        x: 0.55,
        y: 1.4,
        w: 12.2,
        fontFace: "Arial",
        fontSize: head!.length > 5 ? 11 : 14,
        margin: 0.11,
        border: { pt: 1, color: "C8DED7" },
        align: rtl ? "right" : "left",
        autoPage: true,
      });
      slide.addText("MUHAKI   /   E20E.Tools   /   " + ++page, {
        x: 0.55,
        y: 6.9,
        w: 11,
        h: 0.3,
        fontSize: 12,
        color: "006452",
      });
    }
  }
  await doc.writeFile({ fileName: "E20E-Lab.pptx" });
}
