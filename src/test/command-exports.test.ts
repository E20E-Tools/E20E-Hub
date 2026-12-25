import { expect, it } from "vitest";
import { reportBlob } from "@/components/admin/command-model";
import ExcelJS from "exceljs";
it.each([true, false])(
  "round trips the bilingual command report, RTL = %s",
  async (ar) => {
    const rows = [
      [ar ? "الفترة" : "Period", "2026-12-18"],
      [ar ? "المنتج" : "Product", "Views"],
      ["Mimari", "23"],
    ];
    const csv = await reportBlob(rows, false, ar);
    expect(await csv.text()).toContain(rows[1]![0]);
    const file = await reportBlob(rows, true, ar);
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    const sheet = book.worksheets[0]!;
    expect(sheet.getCell("A2").value).toBe(rows[1]![0]);
    expect(sheet.getCell("B3").value).toBe("23");
    expect(Boolean(sheet.views[0]?.rightToLeft)).toBe(ar);
  },
);
