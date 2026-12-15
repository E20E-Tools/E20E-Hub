(() => {
  "use strict";
  if (window.self !== window.top) return;
  const applications = [
    ["E20E.Tools", "www.e20e.tools", "Product directory", "دليل المنتجات"],
    ["Nouri", "e20e-nouri.vercel.app", "Enterprise architecture", "البنية المؤسسية"],
    ["Mimari", "rasmi.e20e.tools", "Modeling and diagrams", "النمذجة والمخططات"],
    ["Marsadi", "radar.e20e.tools", "Technology radar", "رادار التقنية"],
    ["Marji", "apm.e20e.tools", "Application portfolio", "محفظة التطبيقات"],
    ["Mizani", "e20e-mizani.vercel.app", "IT financial management", "الإدارة المالية للتقنية"],
    ["Mulhimi", "e20e-mulhimi.vercel.app", "Innovation management", "إدارة الابتكار"],
    ["Manhaji", "itari.e20e.tools", "Frameworks and methods", "الأطر والمنهجيات"],
    ["Bani", "bani.e20e.tools", "Development tracking", "متابعة التطوير"],
  ];
  const hub = "https://www.e20e.tools";
  const workspace = document.body.hasAttribute("data-family-workspace");
  const journeys = [
    [5, "Estimate the cost of a proposed change", "قدّر تكلفة التغيير المقترح"],
    [2, "Map the services and their integrations", "ارسم الخدمات ونقاط التكامل"],
    [3, "Evaluate a technology before adoption", "قيّم التقنية قبل اعتمادها"],
    [4, "Review the supporting application portfolio", "راجع محفظة التطبيقات الداعمة"],
    [6, "Collect and prioritize improvements", "اجمع التحسينات ورتب أولوياتها"],
    [7, "Review the relevant framework", "راجع الإطار المعماري المناسب"],
    [8, "Track delivery and release progress", "تابع التنفيذ والإصدار"],
    [1, "Review the impact across the enterprise", "راجع الأثر على مستوى المؤسسة"],
  ];
  const storage = "e20e-family-v1";
  function readState() {
    try { return JSON.parse(localStorage.getItem(storage)) || {}; } catch { return {}; }
  }
  const state = readState();
  const modeValues = ["system", "light", "dark", "executive", "contrast"];
  const pins = new Set(Array.isArray(state.pins) ? state.pins.filter(index => applications[index]) : []);
  const currentApp = Number(document.querySelector('meta[name="e20e-application"]')?.content || "0");
  const pendingSearch = "e20e.pending-search.v1";
  const nativeSearchApps = [2, 3, 4, 7, 8];
  const transfer = new URLSearchParams(location.hash.startsWith("#e20e-") ? location.hash.slice(1) : "");
  const requestedTerm = (transfer.get("e20e-search") || "").trim();
  const workflow = [
    ["Architecture", "البنية المؤسسية", 1], ["Models", "النمذجة", 2],
    ["Technology", "التقنية", 3], ["Portfolio", "المحفظة", 4],
    ["Costs", "التكلفة", 5], ["Innovation", "الابتكار", 6],
    ["Frameworks", "الأطر", 7], ["Delivery", "التنفيذ", 8],
  ];
  if (transfer.has("e20e-search") || transfer.has("e20e-profile") || transfer.has("e20e-stage")) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  if (nativeSearchApps.includes(currentApp) && requestedTerm.length >= 2 && requestedTerm.length <= 120) {
    try {
      sessionStorage.setItem(pendingSearch, JSON.stringify({term: requestedTerm, expiresAt: Date.now() + 600000}));
    } catch { /* The app's normal search remains available. */ }
    window.dispatchEvent(new Event("e20e:native-search"));
  }
  const stage = transfer.get("e20e-stage");
  if (/^[1-8]$/.test(stage || "")) { state.stage = Number(stage); persist(); }
  const profile = transfer.get("e20e-profile");
  let offeredProfile;
  if (profile && profile.length <= 250) {
    try {
      const parsed = JSON.parse(profile);
      if (parsed && Array.isArray(parsed.pins) && parsed.pins.length <= 9) offeredProfile = parsed;
    } catch { /* Ignore an invalid profile. */ }
  }
  const initialTab = offeredProfile || state.stage ? "work" : location.hash === "#updates" ? "updates" : "apps";
  let activeTab = initialTab;
  let query = "";
  let activeTrigger;
  function persist() {
    try { localStorage.setItem(storage, JSON.stringify({ ...state, pins: [...pins] })); } catch { /* storage disabled */ }
  }
  function node(tag, className, label) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (label) element.textContent = label;
    return element;
  }
  const rtl = () => state.language ? state.language === "ar" : document.documentElement.lang.startsWith("ar");
  const t = (english, arabic) => rtl() ? arabic : english;
  const trigger = node("button", "ef-launch");
  trigger.type = "button";
  trigger.append(node("span", "ef-icon", "∞"), node("span", "", "E20E"));
  trigger.setAttribute("aria-haspopup", "dialog");
  const panel = node(workspace ? "section" : "dialog", "ef-panel");
  const heading = node("h1", "ef-wordmark", "E20E.Tools");
  heading.id = "ef-heading";
  panel.setAttribute("aria-labelledby", heading.id);
  const content = node("div", "ef-content");
  const input = node("input", "ef-search");
  input.type = "search";
  input.autocomplete = "off";
  const tabs = node("nav", "ef-tabs");
  const header = node("header", "ef-header");
  const close = node("button", "ef-control ef-close", "×");
  close.type = "button";
  header.append(heading, close);
  panel.append(header, tabs, input, content);
  if (workspace) {
    document.querySelector("main").append(panel);
    close.hidden = true;
  } else {
    document.body.append(trigger, panel);
    trigger.addEventListener("click", () => open(initialTab));
    close.addEventListener("click", () => panel.close());
    panel.addEventListener("close", () => activeTrigger?.focus());
  }
  function button(label, action, className = "ef-control") {
    const element = node("button", className, label);
    element.type = "button";
    element.addEventListener("click", action);
    return element;
  }
  function anchor(label, href, className) {
    const element = node("a", className, label);
    element.href = href;
    return element;
  }
  function destination(index, term) {
    const url = new URL("https://" + applications[index][1]);
    if (term) url.hash = new URLSearchParams({ "e20e-search": term });
    else if (state.stage) url.hash = new URLSearchParams({ "e20e-stage": String(state.stage) });
    return url.href;
  }
  function openNativeSearch(index, term) {
    if (index !== currentApp || workspace) return;
    try {
      sessionStorage.setItem(pendingSearch, JSON.stringify({term, expiresAt: Date.now() + 600000}));
    } catch { return; }
    window.dispatchEvent(new Event("e20e:native-search"));
    if (!sessionStorage.getItem(pendingSearch)) {
      panel.close();
      return;
    }
    if (!content.querySelector(".ef-pending")) {
      const status = node("p", "ef-intro ef-pending", t(
        "Sign in and open the app's search if available. This search term expires in ten minutes.",
        "سجّل الدخول وافتح البحث داخل التطبيق عند توفره. تنتهي صلاحية عبارة البحث بعد عشر دقائق."
      ));
      status.setAttribute("role", "status");
      content.append(status);
    }
  }
  function renderSearch() {
    const term = query.trim();
    content.append(node("p", "ef-intro", t(
      "Choose an application to use its own search and current access. Results open inside that application.",
      "اختر تطبيقًا للبحث فيه باستخدام جلستك وصلاحياتك الحالية. تظهر النتائج داخل التطبيق المختار."
    )));
    if (term.length < 2 || term.length > 120) return;
    const links = node("div", "ef-handoff");
    for (const index of nativeSearchApps) {
      const label = t("Search in ", "ابحث في ") + applications[index][0];
      if (index === currentApp && !workspace) links.append(button(label, () => openNativeSearch(index, term)));
      else links.append(anchor(label, destination(index, term), "ef-control ef-out"));
    }
    content.append(links);
  }
  function renderWorkspace() {
    const group = node("div", "ef-workflow");
    group.append(setting(t("Current work stage", "مرحلة العمل الحالية"), workflow.map(([en,ar,index]) => [String(index),t(en,ar)]),
      String(state.stage || 1), value => { state.stage = Number(value); renderContent(); }));
    const next = Math.min((state.stage || 1) + 1, 8);
    group.append(row(state.stage || 1, t("Continue this stage", "تابع هذه المرحلة")));
    if (next !== (state.stage || 1)) group.append(row(next, t("Open the next stage", "افتح المرحلة التالية")));
    const prefs = JSON.stringify({mode: state.mode, density: state.density, motion: state.motion, language: state.language, stage: state.stage, pins: [...pins]});
    const target = new URL(hub + "/e20e-family/workspace.html");
    target.hash = new URLSearchParams({ "e20e-profile": prefs });
    if (!workspace) group.append(anchor(t("Open workspace with these preferences", "افتح مساحة العمل بهذه التفضيلات"), target.href, "ef-control ef-out"));
    if (offeredProfile) {
      group.append(button(t("Apply transferred preferences", "طبّق التفضيلات المنقولة"), () => {
        const {mode, density, motion, language, stage, pins: offeredPins} = offeredProfile;
        state.mode = modeValues.includes(mode) ? mode : "system";
        state.density = density === "compact" ? "compact" : "comfortable";
        state.motion = motion === "off" ? "off" : "system";
        state.language = ["ar","en"].includes(language) ? language : "";
        if (Number.isInteger(stage) && stage >= 1 && stage <= 8) state.stage = stage;
        for (const index of offeredPins) if (Number.isInteger(index) && applications[index]) pins.add(index);
        offeredProfile = undefined;
        persist();
        applyPreferences();
        render();
      }));
    }
    content.append(group);
  }
  function row(index, description) {
    const [name, host, english, arabic] = applications[index];
    const wrapper = node("div", "ef-row");
    const link = anchor("", destination(index), "ef-link");
    const mark = node("img", "ef-mark");
    mark.alt = "";
    if (index === 8) link.append(node("span", "ef-mark ef-bani", "b"));
    else {
      mark.src = "/e20e-family/mark-" + index + ".svg";
      link.append(mark);
    }
    const text = node("span", "ef-text");
    const title = node("strong", "", name);
    title.style.unicodeBidi = "isolate";
    text.append(title, node("small", "", description || t(english, arabic)));
    link.append(text);
    if (index === currentApp && !workspace) link.setAttribute("aria-current", "true");
    const pin = button(pins.has(index) ? "★" : "☆", () => {
      if (pins.has(index)) pins.delete(index);
      else pins.add(index);
      persist();
      renderContent();
      const replacement = content.querySelector('[data-pin="' + index + '"]');
      if (replacement) replacement.focus();
    }, "ef-control ef-pin");
    pin.dataset.pin = String(index);
    pin.setAttribute("aria-label", t("Pin " + name, "تثبيت " + name));
    pin.setAttribute("aria-pressed", String(pins.has(index)));
    wrapper.append(link, pin);
    return wrapper;
  }
  function setting(title, options, value, action) {
    const label = node("label", "ef-setting");
    label.append(node("span", "", title));
    const select = node("select", "ef-control");
    for (const [key, caption] of options) {
      const option = node("option", "", caption);
      option.value = key;
      select.append(option);
    }
    select.value = value;
    select.addEventListener("change", () => {
      action(select.value);
      persist();
      applyPreferences();

    });
    label.append(select);
    return label;
  }
  function renderContent() {
    content.replaceChildren();
    if (activeTab === "apps" || activeTab === "favorites") {
      const needle = query.trim().toLowerCase();
      const matches = applications.map((app, index) => ({ app, index }))
        .filter(({ app, index }) => (activeTab !== "favorites" || pins.has(index)) &&
          app.join(" ").toLowerCase().includes(needle))
        .sort((a, b) => Number(pins.has(b.index)) - Number(pins.has(a.index)));
      for (const { index } of matches) content.append(row(index));
      if (!matches.length) content.append(node("p", "ef-empty", t("No applications found.", "لا توجد تطبيقات مطابقة.")));
    }
    if (activeTab === "native") renderSearch();
    if (activeTab === "work") renderWorkspace();
    if (activeTab === "journey") {
      content.append(node("p", "ef-intro", t("Follow a change from architecture and ideas through delivery.", "تابع التغيير من البنية والأفكار حتى التنفيذ.")));
      for (const [index, en, ar] of journeys) content.append(row(index, t(en, ar)));
    }
    if (activeTab === "help") {
      const suggestion = journeys.find(([index]) => index === (state.stage || currentApp)) || journeys[1];
      content.append(node("h2", "", "Archi"),
        node("p", "ef-intro", t("Open Ctrl+Shift+K or ⌘+Shift+K for the application directory. Pin frequent apps, then find them under Favorites.", "استخدم Ctrl+Shift+K أو ⌘+Shift+K لفتح دليل التطبيقات. ثبّت التطبيقات المتكررة لتجدها في المفضلة.")),
        row(suggestion[0], t(suggestion[1], suggestion[2])),
        anchor(t("Product videos and guides", "فيديوهات المنتجات والأدلة"), hub + "/", "ef-control ef-out"));
    }
    if (activeTab === "help" && !workspace) {
      const launcher = document.querySelector("[data-e20e-archi]");
      if (launcher?.getClientRects().length) {
        content.append(button(t("Open this app's Archi", "افتح Archi في هذا التطبيق"), () => {
          panel.close();
          if (launcher.getAttribute("aria-expanded") !== "true") launcher.click();
        }));
      }
      if (currentApp === 2) content.append(anchor(t("Ask the model", "اسأل عن النموذج"), "/ask", "ef-control ef-out"));
    }
    if (activeTab === "updates") {
      const list = [
        ["Shared design", "الهوية المشتركة", "Common typography, display modes and controls.", "خطوط وأوضاع عرض وأدوات تحكم مشتركة."],
        ["Applications and favorites", "التطبيقات والمفضلة", "Jump between products from any site.", "انتقل بين المنتجات من أي موقع."],
        ["Shared footer", "التذييل المشترك", "Credit and license copy managed on E20E.Tools.", "نصوص الحقوق والرخصة تُدار في E20E.Tools."],
      ];
      for (const [name, arabic, en, ar] of list) {
        const item = node("article", "ef-update");
        item.append(node("h2", "", t(name, arabic)), node("p", "", t(en, ar)));
        content.append(item);
      }
    }
    if (activeTab === "settings") {
      content.append(setting(t("Appearance", "المظهر"), [
        ["system", t("System", "النظام")], ["light", t("Light", "فاتح")], ["dark", t("Dark", "داكن")],
        ["executive", t("Executive", "تنفيذي")], ["contrast", t("High contrast", "تباين عالٍ")],
      ], state.mode || "system", value => { state.mode = value; }));
      content.append(setting(t("Density", "كثافة العرض"), [
        ["comfortable", t("Comfortable", "مريح")], ["compact", t("Compact", "مكثّف")],
      ], state.density || "comfortable", value => { state.density = value; }));
      content.append(setting(t("Motion", "الحركة"), [
        ["system", t("System", "النظام")], ["off", t("Reduce motion", "تقليل الحركة")],
      ], state.motion || "system", value => { state.motion = value; }));
      content.append(setting(t("Language", "اللغة"), [
        ["", t("Follow the page", "حسب الصفحة")], ["en", "English"], ["ar", "العربية"],
      ], state.language || "", value => { state.language = value; render(); }));
      content.append(node("p", "ef-intro", t("Settings and favorites are saved in this browser for this site.", "تُحفظ الإعدادات والمفضلة في هذا المتصفح لهذا الموقع.")));
    }
    if (workspace && activeTab === "settings") content.append(anchor(t("Site identity and design settings", "إعدادات الهوية والتصميم"), hub + "/admin?section=settings", "ef-control ef-out"));
    if (!workspace && activeTab !== "settings") {
      content.append(anchor(t("Open E20E workspace", "افتح مساحة عمل E20E"), hub + "/e20e-family/workspace.html", "ef-control ef-out"));
    }
  }
  const tabList = [
    ["apps", "Apps", "التطبيقات"], ["native", "Data search", "البحث في البيانات"], ["work", "My workspace", "مساحة عملي"], ["favorites", "Favorites", "المفضلة"],
    ["journey", "Journey", "رحلة العمل"], ["help", "Archi", "Archi"],
    ["updates", "Updates", "التحديثات"], ["settings", "Settings", "الإعدادات"],
  ];
  function render() {
    panel.dir = rtl() ? "rtl" : "ltr";
    panel.lang = rtl() ? "ar" : "en";
    trigger.setAttribute("aria-label", t("E20E workspace", "مساحة عمل E20E"));
    close.setAttribute("aria-label", t("Close", "إغلاق"));
    input.placeholder = t("Search applications", "ابحث عن تطبيق");
    input.setAttribute("aria-label", input.placeholder);
    input.hidden = !["apps","favorites","native"].includes(activeTab);
    if (activeTab === "native") { input.placeholder = t("Search application records", "ابحث في سجلات التطبيقات"); input.setAttribute("aria-label", input.placeholder); }
    input.value = query;
    tabs.replaceChildren();
    for (const [key, en, ar] of tabList) {
      const tab = button(t(en, ar), () => {
        activeTab = key;
        query = "";
        render();
        tabs.querySelector('[aria-pressed="true"]').focus();
      });
      tab.setAttribute("aria-pressed", String(key === activeTab));
      tabs.append(tab);
    }
    renderContent();
  }
  function applyPreferences() {
    const root = document.documentElement;
    root.dataset.e20eMode = modeValues.includes(state.mode) ? state.mode : "system";
    root.dataset.e20eDensity = state.density === "compact" ? "compact" : "comfortable";
    root.dataset.e20eMotion = state.motion === "off" ? "off" : "system";
  }
  function open(tab) {
    if (!workspace && !panel.open) {
      activeTrigger = document.activeElement;
      panel.showModal();
    }
    activeTab = tab;
    query = "";
    render();
    input.focus();
  }
  input.addEventListener("input", () => { query = input.value; renderContent(); });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && activeTab !== "native") content.querySelector(".ef-link")?.click();
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "k" && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      open("apps");
    }
  }, { capture: true });
  applyPreferences();
  render();
})();