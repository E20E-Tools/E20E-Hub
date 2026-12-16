import { appSchema, portfolioSchema, type App } from "./lab-study";
export const keys = [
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
  "business",
  "technical",
] as const;
export const names = [
  "التطبيق",
  "التكلفة",
  "المستخدمون",
  "حرج",
  "الحالة",
  "الهدف",
  "القدرة",
  "العملية",
  "البيانات",
  "التقنية",
  "يعتمد على",
  "قيمة الأعمال",
  "التقييم التقني",
];
export function csv(rows: App[]) {
  const cell = (v: unknown) =>
    '"' +
    String(v ?? "")
      .replace(/^(\s*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  return (
    "\ufeff" +
    [
      keys.join(","),
      ...rows.map((a) => keys.map((k) => cell(a[k])).join(",")),
    ].join("\r\n")
  );
}
export function parseCSV(raw: string) {
  const s = raw.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const delim = s.split("\n")[0]!.includes(",") ? "," : ";";
  let value = "",
    quoted = false,
    row: string[] = [];
  const data: string[][] = [];
  for (let i = 0; i < s.length; i++) {
    const char = s[i]!;
    if (char === '"') {
      if (quoted && s[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (char === delim || char === "\n")) {
      row.push(value);
      value = "";
      if (row.length > 60) throw Error();
      if (char === "\n") {
        if (row.some(Boolean)) data.push(row);
        row = [];
        if (data.length > 501) throw Error();
      }
    } else value += char;
  }
  if (quoted) throw Error();
  if (value || row.length) data.push([...row, value]);
  return data;
}
export async function matrix(file: File) {
  if (file.size > 3000000) throw Error();
  let rows: string[][] = [];
  if (/\.csv$/i.test(file.name)) rows = parseCSV(await file.text());
  else {
    const X = (await import("exceljs")).default,
      w = new X.Workbook();
    await w.xlsx.load(await file.arrayBuffer());
    const sheet = w.worksheets[0];
    if (!sheet || sheet.rowCount > 501 || sheet.columnCount > 60) throw Error();
    sheet.eachRow((r) => {
      const row = Array.from({ length: sheet.columnCount }, (_, j) => {
        const v = r.getCell(j + 1).value;
        if (v !== null && typeof v === "object") throw Error();
        return String(v ?? "");
      });
      rows.push(row);
    });
  }
  if (rows.length < 2 || rows.length > 501 || rows.some((r) => r.length > 60))
    throw Error();
  return rows;
}
export function mapping(head: string[]) {
  const clean = (v: string) => v.toLowerCase().replace(/[\s_-]/g, "");
  return keys.map((k, i) =>
    head.findIndex((h) =>
      [
        k,
        names[i]!,
        ...([
          [
            "application",
            "app",
            "applicationname",
            "اسم التطبيق",
            "اسم النظام",
          ],
          ["annualcost", "expense", "التكلفة السنوية"],
          ["usercount", "عدد المستخدمين"],
        ][i] ?? []),
      ]
        .map(clean)
        .includes(clean(h)),
    ),
  );
}
export function convert(data: string[][], map: number[]) {
  const seen = new Set<string>(),
    errors: number[] = [];
  const indices = map.filter((n) => n >= 0);
  if (
    map[0] === -1 ||
    map[1] === -1 ||
    indices.length !== new Set(indices).size
  )
    throw Error();
  const rows = data.slice(1).map((row, i) => {
    const v = map.map((n) => (row[n] ?? "").trim());
    const num = (value: string) =>
      Number(
        value
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
          .replace(/٫/g, ".")
          .replace(/[٬,]/g, ""),
      );
    const name = v[0]!.toLowerCase(),
      flag = v[3]!.toLowerCase(),
      status = v[4]!.toLowerCase();
    const a = appSchema.safeParse({
      name: v[0],
      cost: v[1] ? num(v[1]) : NaN,
      users: num(v[2]!),
      critical: ["true", "yes", "1", "نعم"].includes(flag),
      status:
        status === "قديم"
          ? "legacy"
          : status === "مكرر"
            ? "duplicate"
            : !status || status === "حالي"
              ? "current"
              : status,
      goal: v[5],
      capability: v[6],
      process: v[7],
      data: v[8],
      tech: v[9],
      depends: v[10],
      business: v[11] ? num(v[11]) : undefined,
      technical: v[12] ? num(v[12]) : undefined,
    });
    if (
      !a.success ||
      seen.has(name) ||
      !["true", "false", "نعم", "لا", "yes", "no", "0", "1", ""].includes(flag)
    )
      errors.push(i + 2);
    seen.add(name);
    return a.data;
  });
  if (errors.length) throw Error(errors.slice(0, 10).join(", "));
  return portfolioSchema.parse(rows);
}
