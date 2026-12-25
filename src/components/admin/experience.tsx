import { adminAr } from "@/lib/admin-workspace-copy";
import { lazy, Suspense, useState, useRef } from "react";
import {
  captions,
  cases,
  goals,
  names,
  routes,
  switches,
  type Experience,
  type Robot,
  type Pair,
} from "@/lib/experience";
import type { Catalog } from "@/lib/catalog";
import type { DesignThemeSetting } from "@/lib/design-themes";
import { storyFor } from "@/themes/legacy-to-digital/family-stories";
const Stage = lazy(() => import("@/themes/legacy-to-digital/stage"));
const labels = [
  adminAr.experienceLabel,
  adminAr.experienceLabel2,
  adminAr.experienceLabel3,
  adminAr.experienceLabel4,
  adminAr.experienceLabel5,
  adminAr.experienceLabel6,
  adminAr.experienceLabel7,
  adminAr.experienceLabel8,
  adminAr.experienceLabel9,
  adminAr.experienceLabel10,
  adminAr.experienceLabel11,
  adminAr.experienceLabel12,
  adminAr.experienceLabel13,
  adminAr.experienceLabel14,
  adminAr.experienceLabel15,
  adminAr.experienceLabel16,
];
export function ExperienceSettings({
  catalog,
  theme,
  ar,
  change,
}: {
  catalog: Catalog;
  theme: DesignThemeSetting;
  ar: boolean;
  change: (c: Experience) => void;
}) {
  const config = theme.experience ?? {};
  const t = (a: string, b: string) => (ar ? a : b);
  const patch = (v: Experience) => change({ ...config, ...v });
  const [preview, setPreview] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const order = config.order ?? [...names],
    flows = config.cases ?? cases,
    lines = config.captions ?? captions,
    recs = config.routes ?? routes;
  const swap = (i: number, j: number) => {
    const a = [...order];
    a[i] = order[j]!;
    a[j] = order[i]!;
    patch({ order: a });
  };
  const input = (v: Pair, set: (v: Pair) => void) => (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
      {v.map((s, i) => (
        <input
          required
          key={i}
          className="rounded border p-2"
          dir={i ? "ltr" : "rtl"}
          aria-label={i ? "English" : "العربية"}
          value={s}
          maxLength={i ? 100 : 84}
          onChange={(e) =>
            set(i ? [v[0], e.target.value] : [e.target.value, v[1]])
          }
        />
      ))}
    </div>
  );
  const sequence = (items: Robot[], set: (a: Robot[]) => void) => (
    <div className="my-2 flex flex-wrap gap-2" dir="ltr">
      {names.map((n) => (
        <button
          key={n}
          type="button"
          className="rounded border p-2 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          aria-pressed={items.includes(n)}
          disabled={items.includes(n) ? items.length === 2 : items.length === 5}
          onClick={() =>
            set(
              items.includes(n) ? items.filter((x) => x !== n) : [...items, n],
            )
          }
        >
          {items.includes(n) ? items.indexOf(n) + 1 + " · " : ""}
          {n}
        </button>
      ))}
    </div>
  );
  return (
    <details className="my-4 rounded-xl border p-4">
      <summary className="cursor-pointer font-bold">
        {t(adminAr.Homepage_controls, "Homepage controls")}
      </summary>
      <div className="my-4 grid gap-4">
        <div className="grid grid-cols-2 gap-2">
          {switches.map((k, i) => (
            <label key={k} className="flex gap-2 capitalize">
              <input
                type="checkbox"
                checked={!config.off?.includes(k)}
                onChange={(e) =>
                  patch({
                    off: e.target.checked
                      ? (config.off ?? []).filter((x) => x !== k)
                      : [...(config.off ?? []), k],
                  })
                }
              />
              {ar ? labels[i] : k}
            </label>
          ))}
        </div>
        <label>
          {t(adminAr.Glow, "Glow")} {config.glow ?? 65}%{" "}
          <input
            type="range"
            min="0"
            max="100"
            value={config.glow ?? 65}
            onChange={(e) => patch({ glow: +e.target.value })}
          />
        </label>
        <label>
          {t(adminAr.Connections, "Connections")}{" "}
          <select
            value={config.wire ?? "arc"}
            onChange={(e) =>
              patch({ wire: e.target.value as Experience["wire"] })
            }
          >
            <option value="arc">{t(adminAr.Curved, "Curved")}</option>
            <option value="direct">{t(adminAr.Direct, "Direct")}</option>
            <option value="circuit">{t(adminAr.Circuit, "Circuit")}</option>
          </select>
        </label>
        <strong>
          {t(adminAr.Product_order_and_motion, "Product order and motion")}
        </strong>
        <div className="grid gap-2 md:grid-cols-2">
          {order.map((n, i) => (
            <div
              key={n}
              className="flex items-center justify-between gap-2 rounded border p-2"
              dir="ltr"
            >
              <label>
                <input
                  type="checkbox"
                  checked={!config.still?.includes(n)}
                  onChange={(e) =>
                    patch({
                      still: e.target.checked
                        ? (config.still ?? []).filter((x) => x !== n)
                        : [...(config.still ?? []), n],
                    })
                  }
                />{" "}
                {i + 1} · {n}
              </label>
              <div>
                <button
                  type="button"
                  aria-label={t(adminAr.Move_up, "Earlier") + " " + n}
                  className="p-2"
                  disabled={!i}
                  onClick={() => swap(i, i - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="p-2"
                  aria-label={t(adminAr.Later, "Later") + " " + n}
                  disabled={i === 7}
                  onClick={() => swap(i, i + 1)}
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>
        <details>
          <summary>{t(adminAr.Transformation_captions, "Transformation captions")}</summary>
          {lines.map((line, i) => (
            <div key={i}>
              {i * 25}%
              {input(line, (v) =>
                patch({ captions: lines.map((a, j) => (i === j ? v : a)) }),
              )}
            </div>
          ))}
        </details>
        <details>
          <summary>
            {t(adminAr.Recommendations_by_challenge, "Recommendations by challenge")}
          </summary>
          {recs.map((r, i) => (
            <div key={i}>
              {goals[i]?.[ar ? 0 : 1]}
              {sequence(r, (v) =>
                patch({ routes: recs.map((a, j) => (i === j ? v : a)) }),
              )}
            </div>
          ))}
        </details>
        <details>
          <summary>{t(adminAr.Scenarios, "Scenarios")}</summary>
          {flows.map((f, i) => (
            <div key={i} className="my-3 rounded border p-2">
              {input(f.title, (title) =>
                patch({
                  cases: flows.map((a, j) => (i === j ? { ...a, title } : a)),
                }),
              )}
              {sequence(f.tools, (tools) =>
                patch({
                  cases: flows.map((a, j) => (i === j ? { ...a, tools } : a)),
                }),
              )}
              <button
                type="button"
                disabled={flows.length === 1}
                onClick={() =>
                  patch({ cases: flows.filter((_, j) => i !== j) })
                }
              >
                {t(adminAr.Remove, "Remove")}
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={flows.length === 6}
            onClick={() =>
              patch({
                cases: [
                  ...flows,
                  {
                    title: [adminAr.experienceLabel17, "New scenario"],
                    tools: ["Marji", "Mimari"],
                  },
                ],
              })
            }
          >
            {t(adminAr.Add_scenario, "Add scenario")}
          </button>
        </details>
        <button
          type="button"
          className="rounded border p-2"
          onClick={() => {
            setPreview(true);
            modal.current?.showModal();
          }}
        >
          {t(adminAr.Preview_board_before_saving, "Preview board before saving")}
        </button>
        <dialog
          className="fixed inset-0 m-auto w-[96vw] rounded-xl bg-background p-2"
          ref={modal}
          onClose={() => setPreview(false)}
        >
          <button
            type="button"
            className="mb-2 p-2"
            onClick={() => modal.current?.close()}
          >
            {t(adminAr.Close, "Close")}
          </button>
          {preview && (
            <div className="s-home" data-surface="site">
              <Suspense fallback="…">
                <Stage
                  products={order.flatMap((n) =>
                    catalog.products.filter((p) => storyFor(p.id)?.name === n),
                  )}
                  settings={{
                    ...catalog.settings,
                    designTheme: { ...theme, theme: "classic" },
                  }}
                />
              </Suspense>
            </div>
          )}
        </dialog>
      </div>
    </details>
  );
}
