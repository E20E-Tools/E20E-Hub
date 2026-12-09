import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { saveFeatureFlags } from "@/lib/admin.functions";
import type { Catalog } from "@/lib/catalog";
import { featureEnabled, type FeatureFlags } from "@/lib/site-features";
import { featureStatusRows } from "@/lib/feature-status";
import { Card, SaveBar, SettingRow, useAdminCopy, useDraft } from "./ui";

export function FeatureSettings({
  catalog,
  focus,
}: {
  catalog: Catalog;
  focus: string | undefined;
}) {
  const { t, number } = useAdminCopy();
  const form = useDraft<FeatureFlags>({ ...catalog.settings.featureFlags });
  const flags = form.value ?? catalog.settings.featureFlags;
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "enabled" | "disabled">("all");
  const queryClient = useQueryClient();
  const rows = featureStatusRows(catalog.settings.featureFlags);
  const enabled = rows.filter((row) => row.enabled).length;
  const counts = { all: rows.length, enabled, disabled: rows.length - enabled };
  const visible = rows.filter(
    (row) => filter === "all" || row.enabled === (filter === "enabled"),
  );

  useEffect(() => {
    if (focus) setFilter("all");
  }, [focus]);

  const save = async () => {
    setBusy(true);
    try {
      const result = await saveFeatureFlags({ data: flags });
      if (!result.ok) return void toast.error(t(result.message));
      form.reset(flags);
      toast.success(t("saved"));
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card description={t("featuresDesc")}>
      <div
        className="settings-state-filters"
        role="group"
        aria-label={t("tabFeatureStatus")}
      >
        {(["all", "enabled", "disabled"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {t(id)} <span>{number(counts[id])}</span>
          </button>
        ))}
      </div>
      <p className="settings-filter-note">{t("fsSavedNote")}</p>
      {visible.length === 0 && <p role="status">{t("settingsFilterEmpty")}</p>}
      {visible.map(({ key, path }) => {
        const checked = featureEnabled(flags, key);
        return (
          <div className="settings-feature" key={key}>
            <SettingRow label={t(`feature_${key}`)} htmlFor={`feature-${key}`}>
              <div className="flex items-center gap-3">
                <Switch
                  id={`feature-${key}`}
                  checked={checked}
                  onCheckedChange={(value) =>
                    form.setValue((current) => ({ ...current, [key]: value }))
                  }
                />
                <span className="settings-feature-state" data-enabled={checked}>
                  {checked ? t("enabled") : t("disabled")}
                </span>
              </div>
            </SettingRow>
            <details>
              <summary>{t("settingsServiceDetails")}</summary>
              <p>{t(`featureAbout_${key}`)}</p>
              <p>
                <strong>{t("fsWhenOff")}</strong> {t(`feature_${key}Desc`)}
              </p>
              {path && (
                <a href={path} target="_blank" rel="noreferrer">
                  <bdi>{path}</bdi>{" "}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </details>
          </div>
        );
      })}
      <SaveBar
        dirty={form.dirty}
        busy={busy}
        onSave={() => void save()}
        onDiscard={form.discard}
      />
    </Card>
  );
}
