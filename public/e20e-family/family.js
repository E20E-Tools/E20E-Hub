(() => {
  const selector = "ea-companion[data-ea-3d-src]";
  const load = (element) => {
    if (!element.isConnected || customElements.get("ea-companion") || document.querySelector("script[data-ea-cast]")) return;
    const src = element.getAttribute("data-ea-3d-src");
    if (!src) return;
    const url = new URL(src, location.href);
    if (url.origin !== location.origin || !url.pathname.endsWith("/robots-3d.js")) return;
    const script = document.createElement("script");
    script.src = url.href;
    script.async = true;
    script.dataset.eaCast = "1";
    script.addEventListener("error", () => script.remove(), { once: true });
    script.addEventListener("load", () => {
      if (!customElements.get("ea-companion")) return;
      changes.disconnect();
      intersection?.disconnect();
      near.clear();
    }, { once: true });
    document.head.append(script);
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const near = new Set();
  let queued = false;
  const allowed = () => !reduced.matches && !navigator.connection?.saveData && !document.hidden &&
    document.documentElement.dataset.e20eMotion !== "off";
  function schedule() {
    if (queued || !allowed() || !near.size || customElements.get("ea-companion")) return;
    queued = true;
    const next = () => {
      queued = false;
      if (!allowed()) return;
      const candidate = [...near].find(element => element.isConnected && !element.hasAttribute("paused"));
      if (candidate) load(candidate);
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(next, { timeout: 1800 });
    else setTimeout(next, 300);
  }
  const intersection = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) near.add(entry.target);
      else near.delete(entry.target);
    }
    schedule();
  }, { rootMargin: "120px" }) : undefined;
  function scan(root) {
    if (!(root instanceof Element) && root !== document) return;
    for (const element of root.querySelectorAll(selector)) intersection?.observe(element);
    if (root instanceof Element && root.matches(selector)) intersection?.observe(root);
  }
  const changes = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "attributes") { schedule(); continue; }
      for (const node of record.addedNodes) scan(node);
      for (const element of near) if (!element.isConnected) { near.delete(element); intersection?.unobserve(element); }
    }
  });
  changes.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["paused","data-e20e-motion"] });
  scan(document);
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
  function request(event) {
    const target = event.target instanceof Element ? event.target.closest(selector) : null;
    if (!target) return;
    if (event.type === "keydown" && !["ArrowLeft","ArrowRight","Home","Enter"].includes(event.key)) return;
    if (!allowed() && !target.hasAttribute("rotate")) return;
    load(target);
  }
  document.addEventListener("pointerdown", request, { passive:true });
  document.addEventListener("keydown", request);
})();

(() => {
  "use strict";
  if (window.self !== window.top) return;
  const applications = [
    ["E20E.Tools", "www.e20e.tools", "Product directory", "دليل المنتجات"],
    ["Nouri", "e20e-nouri.vercel.app", "Enterprise architecture", "البنية المؤسسية"],
    ["Mimari", "mimari.e20e.tools", "Modeling and diagrams", "النمذجة والمخططات"],
    ["Marsadi", "marsadi.e20e.tools", "Technology radar", "رادار التقنية"],
    ["Marji", "marji.e20e.tools", "Application portfolio", "محفظة التطبيقات"],
    ["Mizani", "e20e-mizani.vercel.app", "IT financial management", "الإدارة المالية للتقنية"],
    ["Mulhimi", "e20e-mulhimi.vercel.app", "Innovation management", "إدارة الابتكار"],
    ["Manhaji", "manhaji.e20e.tools", "Frameworks and methods", "الأطر والمنهجيات"],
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
  const workflow = [
    ["Architecture", "البنية المؤسسية", 1], ["Models", "النمذجة", 2],
    ["Technology", "التقنية", 3], ["Portfolio", "المحفظة", 4],
    ["Costs", "التكلفة", 5], ["Innovation", "الابتكار", 6],
    ["Frameworks", "الأطر", 7], ["Delivery", "التنفيذ", 8],
  ];
  // Drop legacy transfers instead of applying them or keeping them in the address bar.
  if (location.hash.startsWith("#e20e-")) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  try { sessionStorage.removeItem("e20e.pending-search.v1"); } catch { /* Storage disabled. */ }
  const initialTab = state.stage ? "work" : location.hash === "#updates" ? "updates" : "apps";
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
    element.referrerPolicy = "no-referrer";
    return element;
  }
  function destination(index) {
    return "https://" + applications[index][1] + "/";
  }
  function renderWorkspace() {
    const group = node("div", "ef-workflow");
    group.append(setting(t("Current work stage", "مرحلة العمل الحالية"), workflow.map(([en,ar,index]) => [String(index),t(en,ar)]),
      String(state.stage || 1), value => { state.stage = Number(value); renderContent(); }));
    const next = Math.min((state.stage || 1) + 1, 8);
    group.append(row(state.stage || 1, t("Continue this stage", "تابع هذه المرحلة")));
    if (next !== (state.stage || 1)) group.append(row(next, t("Open the next stage", "افتح المرحلة التالية")));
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
  function currentHelp() {
    const route = location.pathname.toLowerCase();
    const section = location.hash.split("/")[0].toLowerCase();
    if (/\/(?:login|auth|sign-in)(?:\/|$)/.test(route)) {
      return [t("Signing in", "تسجيل الدخول"), t("Use your account for this application. Once signed in, start from the navigation or use the app's own search.", "استخدم حسابك لهذا التطبيق. بعد الدخول، ابدأ من قائمة التنقل أو استخدم البحث داخل التطبيق.")];
    }
    if (route.includes("reports") || section === "#reports") {
      return [t("Working with reports", "استخدام التقارير"), t("Choose the period and filters before printing or exporting. The exported rows reflect the report you selected.", "اختر الفترة وعوامل التصفية قبل الطباعة أو التصدير. يعكس الملف التقرير الذي اخترته.")];
    }
    if (/\/(?:settings|admin|manage)(?:\/|$)/.test(route)) {
      return [t("Changing settings", "تعديل الإعدادات"), t("Review changes before saving. The settings available to you depend on your role here.", "راجع التغييرات قبل الحفظ. الإعدادات المتاحة تعتمد على دورك في هذا التطبيق.")];
    }
    const guidance = [
      ["Choose a product by the work you need to do. Each product has its own account and help.", "اختر المنتج حسب المهمة المطلوبة. لكل منتج حساب وإرشادات خاصة به."],
      ["Start with a capability or an initiative. Link the applications that support it once the platform is available.", "ابدأ بقدرة أو مبادرة. اربط التطبيقات الداعمة لها عند إتاحة المنصة."],
      ["Start with the model when you need to find an object. Open a diagram to see its relationships.", "ابدأ بالنموذج للعثور على عنصر، وافتح المخطط لرؤية العلاقات."],
      ["Filter the radar by ring and category. Open a technology to review its assessment.", "صفِّ المرصد حسب الحلقة والفئة. افتح التقنية لمراجعة تقييمها."],
      ["Use the portfolio filters to narrow the application list. Open a record to review lifecycle and ownership.", "استخدم عوامل تصفية المحفظة لتضييق قائمة التطبيقات، ثم افتح السجل لمراجعة دورة الحياة والملكية."],
      ["Prepare the costs and the period you want to compare. The upcoming product page explains the planned workflow.", "جهّز التكاليف والفترة التي تريد مقارنتها. صفحة المنتج القادم توضّح سير العمل المخطط."],
      ["Write the problem and define how you would measure improvement before comparing ideas.", "سجّل المشكلة وحدّد كيف ستقيس التحسن قبل مقارنة الأفكار."],
      ["Start with the relevant framework or assessment stage. Use the atlas search to find criteria and templates.", "ابدأ بالإطار أو مرحلة التقييم المناسبة. استخدم بحث الأطلس للعثور على المعايير والقوالب."],
      ["Filter requests by project or status. Open an item to see its details and the next action.", "صفِّ الطلبات حسب المشروع أو الحالة. افتح العنصر لعرض التفاصيل والخطوة التالية."],
    ];
    return [t("On this screen", "في هذه الشاشة"), t(...(guidance[currentApp] || guidance[0]))];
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
    if (activeTab === "work") renderWorkspace();
    if (activeTab === "journey") {
      content.append(node("p", "ef-intro", t("Follow a change from architecture and ideas through delivery.", "تابع التغيير من البنية والأفكار حتى التنفيذ.")));
      for (const [index, en, ar] of journeys) content.append(row(index, t(en, ar)));
    }
    if (activeTab === "help") {
      const suggestion = journeys.find(([index]) => index === (state.stage || currentApp)) || journeys[1];
      const [title, tip] = currentHelp();
      const context = node("div", "ef-context");
      context.append(node("h2", "", title), node("p", "", tip));
      content.append(node("h2", "", "Archi"), context,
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
        ["Shared footer", "التذييل المشترك", "Credit and license information on each site.", "معلومات الحقوق والرخصة على كل موقع."],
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
    ["apps", "Apps", "التطبيقات"], ["work", "My workspace", "مساحة عملي"], ["favorites", "Favorites", "المفضلة"],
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
    input.hidden = !["apps","favorites"].includes(activeTab);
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
    if (event.key === "Enter") content.querySelector(".ef-link")?.click();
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