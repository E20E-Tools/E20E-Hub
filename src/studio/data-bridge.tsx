import { useState } from "react";
import { matrix, csv, keys, names, mapping, convert } from "@/lib/lab-map";
import { download } from "@/lib/lab-files";
import type { Context } from "./muhaki";
import type { App } from "@/lib/lab-study";
export function DataBridge({
  s,
  portfolio,
  t,
}: Pick<Context, "s" | "t"> & { portfolio: (data: App[]) => void }) {
  const [data, set] = useState<string[][]>([]),
    [map, assign] = useState<number[]>([]),
    [error, warn] = useState("");
  return (
    <>
      <h3>Excel · CSV</h3>
      <p>
        {t(
          "اختر ملفًا بحقولك الخاصة. الاسم والتكلفة إلزاميان. حد أقصى ٥٠٠ تطبيق. التصدير يتضمن الأسماء الأصلية.",
          "Map custom columns. Name and cost required. Up to 500 apps. Raw CSV includes original names.",
        )}
      </p>
      <input
        type="file"
        accept=".xlsx,.csv"
        aria-label="Excel CSV"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          e.target.value = "";
          warn("");
          set([]);
          try {
            const rows = await matrix(f);
            set(rows);
            assign(mapping(rows[0]!));
          } catch {
            warn(
              t(
                "راجع الحجم والصيغة واحذف المعادلات",
                "Check size and format. Remove formulas.",
              ),
            );
          }
        }}
      />
      <button
        disabled={!s.rows.length}
        onClick={() =>
          download(
            new Blob([csv(s.rows)], { type: "text/csv;charset=utf-8" }),
            "Portfolio.csv",
          )
        }
      >
        {t("تصدير سجل التطبيقات", "Export inventory")} CSV
      </button>
      {data.length > 0 && (
        <>
          <div className="dl-fields">
            {keys.map((k, i) => (
              <label key={k}>
                {t(names[i]!, k)}
                {i < 2 ? " *" : ""}
                <select
                  value={map[i]}
                  onChange={(e) =>
                    assign(map.map((n, j) => (i === j ? +e.target.value : n)))
                  }
                >
                  <option value="-1">—</option>
                  {data[0]!.map((v, j) => (
                    <option key={j} value={j}>
                      {v} · {data[1]?.[j]?.slice(0, 30)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            onClick={() => {
              try {
                portfolio(convert(data, map));
                set([]);
                warn("");
              } catch (e) {
                const msg =
                  e instanceof Error && /^[0-9, ]+$/.test(e.message)
                    ? e.message
                    : "";
                warn(
                  t(
                    "تحقق من الأعمدة والتكرارات والأرقام والاعتماديات. صفوف",
                    "Check mappings, duplicates, numbers and dependencies. Rows",
                  ) +
                    " " +
                    msg,
                );
              }
            }}
          >
            {t("استيراد", "Import")} · {data.length - 1}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
