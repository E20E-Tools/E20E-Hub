import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  Bot,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contact,
  FileText,
  History,
  LayoutGrid,
  MessageSquareQuote,
  MonitorCog,
  Network,
  Palette,
  PanelsTopLeft,
  Search,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Waypoints,
  X,
} from "lucide-react";
import "./settings-workspace.css";
import { searchSettings } from "@/lib/settings-search.shared";
import {
  ApplicationHealth,
  SettingsHistory,
  RetentionManagement,
} from "./operations";
import { JourneyOverview } from "./journey";
import type { AdminTab } from "@/lib/admin-sections";
import { SETTINGS_GROUPS, TAB_LABELS } from "@/lib/admin-sections";

import type { AdminCopyKey } from "@/lib/admin-copy";
import type { Catalog } from "@/lib/catalog";
import type { DesignThemeId } from "@/lib/design-themes";

import { AiSettings } from "./settings-ai";
import { ArchySettings } from "./settings-archy";
import { AppearanceSettings } from "./settings-appearance";
import { ContactSettings } from "./settings-contact";
import { CustomizeSettings } from "./settings-customize";
import { TermsSettings } from "./settings-terms";
import { FeatureSettings } from "./settings-features";
import { SelfhostStatus } from "@/selfhost/ui/selfhost-status";
import { GeneralSettings } from "./settings-general";
import { NavigationSettings } from "./settings-navigation";
import { TestimonialsSettings } from "./settings-testimonials";
import { LoadingBlock, useAdminCopy } from "./ui";

// Lazy: the diagram assets and the Mermaid renderer load only when this tab opens.
const ArchitectureOverview = lazy(async () => ({
  default: (await import("./settings-architecture")).ArchitectureOverview,
}));
const CodeMapOverview = lazy(async () => ({
  default: (await import("./settings-code-map")).CodeMapOverview,
}));
const DESCRIPTIONS: Partial<Record<AdminTab, AdminCopyKey>> = {
  general: "tabGeneralDesc",
  terms: "settingsTermsSummary",
  health: "opsHealthHint",
  history: "opsHistoryHint",
  retention: "opsRetentionHint",
  journey: "journeyMetricsHint",
  architecture: "tabArchitectureDesc",
  codemap: "tabCodeMapDesc",
  appearance: "tabAppearanceDesc",
  customize: "tabCustomizeDesc",
  testimonials: "tabTestimonialsDesc",
  navigation: "tabNavigationDesc",
  features: "tabFeaturesDesc",
  contact: "tabContactDesc",
  ai: "tabAiDesc",
  archy: "tabArchyDesc",
};

const icons = {
  general: PanelsTopLeft,
  appearance: Palette,
  customize: SlidersHorizontal,
  navigation: Compass,
  testimonials: MessageSquareQuote,
  features: Settings2,
  terms: FileText,
  contact: Contact,
  ai: Sparkles,
  archy: Bot,
  health: MonitorCog,
  history: History,
  retention: Trash2,
  journey: ChartNoAxesCombined,
  architecture: Network,
  codemap: Waypoints,
};
type WorkspaceTab = keyof typeof icons;

export function SettingsSection({
  catalog,
  tab,
  onTab,
}: {
  catalog: Catalog;
  tab: AdminTab | undefined;
  onTab: (tab: AdminTab) => void;
}) {
  const { t, dir, language } = useAdminCopy();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    focus?: string;
    tab?: string;
  };
  const field =
    search.focus ??
    (search.tab === "notifications" ? "settings-notifications" : undefined);
  const [query, setQuery] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const resultsList = useRef<HTMLUListElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [customizeTheme, setCustomizeTheme] = useState<DesignThemeId>();
  const current =
    tab && Object.hasOwn(icons, tab) ? (tab as WorkspaceTab) : "overview";
  const matches = searchSettings(query);
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const searching = Boolean(query.trim());

  useEffect(() => {
    setQuery("");
  }, [current, field]);

  useEffect(() => {
    const container = body.current;
    if (!container || !field || searching) return;
    const target = field;
    let highlighted: HTMLElement | undefined;
    function focusField() {
      const node = document.getElementById(target);
      if (!node || !container?.contains(node)) return false;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: "center", behavior: "instant" });
      node.classList.add("settings-field-focus");
      highlighted = node;
      return true;
    }
    const observer = new MutationObserver(() => {
      if (focusField()) observer.disconnect();
    });
    if (!focusField())
      observer.observe(container, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      highlighted?.classList.remove("settings-field-focus");
    };
  }, [current, field, searching]);
  const open = (id: AdminTab, focus?: string) => {
    if (current === id && (field === focus || !focus)) {
      setQuery("");
      requestAnimationFrame(
        () => focus && document.getElementById(focus)?.focus(),
      );
    } else if (focus) {
      void navigate({
        to: "/admin",
        search: { section: "settings", tab: id, focus },
      });
    } else {
      onTab(id);
    }
  };
  const openCustomize = (theme: DesignThemeId) => {
    setCustomizeTheme(theme);
    open("customize");
  };
  const formBody = (
    <div className="settings-form-body" ref={body}>
      {current === "general" ? <GeneralSettings catalog={catalog} /> : null}
      {current === "appearance" ? (
        <AppearanceSettings catalog={catalog} onCustomize={openCustomize} />
      ) : null}
      {current === "customize" && (
        <CustomizeSettings catalog={catalog} initialTheme={customizeTheme} />
      )}
      {current === "terms" && <TermsSettings catalog={catalog} />}
      {current === "testimonials" ? <TestimonialsSettings /> : null}
      {current === "navigation" ? (
        <NavigationSettings catalog={catalog} />
      ) : null}
      {current === "features" && (
        <FeatureSettings
          catalog={catalog}
          focus={searching ? undefined : field}
        />
      )}
      {current === "contact" && <ContactSettings catalog={catalog} />}
      {current === "ai" ? <AiSettings /> : null}
      {current === "archy" ? <ArchySettings catalog={catalog} /> : null}
      {current === "health" ? <ApplicationHealth /> : null}
      {current === "health" ? <SelfhostStatus /> : null}
      {current === "history" ? <SettingsHistory /> : null}
      {current === "retention" ? <RetentionManagement /> : null}
      {current === "journey" ? <JourneyOverview /> : null}
      {current === "architecture" ? (
        <Suspense fallback={<LoadingBlock />}>
          <ArchitectureOverview />
        </Suspense>
      ) : null}
      {current === "codemap" ? (
        <Suspense fallback={<LoadingBlock />}>
          <CodeMapOverview />
        </Suspense>
      ) : null}
    </div>
  );
  return (
    <div className="settings-workspace">
      <header className="settings-head">
        <div className="settings-heading-row">
          <div>
            <h1>
              {current === "overview"
                ? t("navSettings")
                : t(TAB_LABELS[current])}
            </h1>
            <p>
              {current === "overview"
                ? t("navSettingsDesc")
                : t(DESCRIPTIONS[current]!)}
            </p>
          </div>
          <div className="settings-finder" role="search">
            <Search size={17} aria-hidden="true" />
            <input
              ref={searchInput}
              type="search"
              aria-label={t("opsSettingsSearch")}
              placeholder={t("settingsLookup")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && matches.length) {
                  e.preventDefault();
                  resultsList.current?.querySelector("button")?.focus();
                }
                const first = matches[0];
                if (e.key === "Enter" && first && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  open(
                    first.tab,
                    first.control?.replace(/-ar$/, "-" + language),
                  );
                }
                if (e.key === "Escape") setQuery("");
              }}
            />
            {query && (
              <button
                type="button"
                aria-label={t("settingsSearchClear")}
                onClick={() => {
                  setQuery("");
                  searchInput.current?.focus();
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </header>
      {searching && (
        <section
          className="settings-results"
          aria-label={t("opsSettingsSearch")}
        >
          {matches.length > 0 && (
            <p role="status">
              {t("searchSettingsResults")} · {matches.length}
            </p>
          )}
          <ul
            ref={resultsList}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                searchInput.current?.focus();
              }
            }}
          >
            {matches.map((m) => (
              <li key={m.tab + "-" + (m.control ?? "")}>
                <button
                  type="button"
                  onClick={() =>
                    open(m.tab, m.control?.replace(/-ar$/, "-" + language))
                  }
                >
                  <span>
                    {t(m.label)}
                    {m.control && <small>{t(TAB_LABELS[m.tab])}</small>}
                  </span>
                  <Next size={17} />
                </button>
              </li>
            ))}
          </ul>
          {!matches.length && <p role="status">{t("opsSearchEmpty")}</p>}
        </section>
      )}
      {current === "overview" ? (
        <nav
          className="settings-directory"
          aria-label={t("settingsNav")}
          hidden={searching}
        >
          {SETTINGS_GROUPS.map((group) => (
            <section key={group.label} className="settings-domain">
              <h2>{t(group.label)}</h2>
              <ul>
                {group.tabs.map((id) => {
                  const Icon = icons[id];
                  return (
                    <li key={id}>
                      <button type="button" onClick={() => open(id)}>
                        <Icon size={19} aria-hidden="true" />
                        <span>
                          {t(TAB_LABELS[id])}
                          <small>{t(DESCRIPTIONS[id]!)}</small>
                        </span>
                        <Next size={16} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
      ) : (
        <div className="settings-editor" hidden={searching}>
          <nav className="settings-sidebar" aria-label={t("settingsNav")}>
            <button
              type="button"
              className="settings-overview-link"
              onClick={() => open("overview")}
            >
              <LayoutGrid size={16} aria-hidden="true" />
              {t("settingsBack")}
            </button>
            {SETTINGS_GROUPS.map((group) => (
              <section key={group.label}>
                <h2>{t(group.label)}</h2>
                <ul>
                  {group.tabs.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        aria-current={id === current ? "page" : undefined}
                        onClick={() => open(id)}
                      >
                        {t(TAB_LABELS[id])}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
          <label className="settings-jump">
            <span>{t("settingsNav")}</span>
            <select
              value={current}
              onChange={(event) =>
                open(event.target.value as WorkspaceTab | "overview")
              }
            >
              <option value="overview">{t("settingsBack")}</option>
              {SETTINGS_GROUPS.map((group) => (
                <optgroup key={group.label} label={t(group.label)}>
                  {group.tabs.map((id) => (
                    <option key={id} value={id}>
                      {t(TAB_LABELS[id])}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {formBody}
        </div>
      )}
    </div>
  );
}
