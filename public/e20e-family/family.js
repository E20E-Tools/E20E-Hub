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
    ["Muhaki", "muhaki.e20e.tools", "Digital enterprise simulator", "محاكي المؤسسة الرقمية"],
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
  function localGuidance() {
    const fields = [...document.querySelectorAll('main :is(input,select,textarea):required,form :is(input,select,textarea):required')]
      .filter(el => el.willValidate && el.validity.valueMissing && el.getClientRects().length && !el.closest('[hidden],[inert],.ef-panel'));
    const note = node("p", "ef-intro",fields.length ? t("Required fields still empty: ","حقول مطلوبة فارغة: ") + fields.length : t("No empty required fields detected in visible forms.", "لم نجد حقولًا إلزامية فارغة في النماذج الظاهرة."));
    content.append(note);
    if(fields.length && !workspace) {
      const find=node('button','ef-control',t('Go to first empty field','انتقل لأول حقل فارغ'));
      find.type='button';
      find.onclick=()=>{panel.close();requestAnimationFrame(()=>fields[0].focus())};
      content.append(find);
    }
    if('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window){
      const read=node('button','ef-control',t('Read guidance in English','استمع للإرشادات بالإنجليزية'));
      read.type='button';
      read.onclick=()=>{
        const synth=window.speechSynthesis;
        if(synth.speaking){synth.cancel();return}
        const voice=synth.getVoices().find(v=>v.localService && /^en(-|$)/i.test(v.lang));
        if(!voice){note.textContent=t('Install a local English voice to enable reading.','ثبّت صوتًا إنجليزيًا محليًا لتفعيل القراءة.');return}
        const app=applications[currentApp]||applications[0];
        const hint=journeys.find(([id])=>id===currentApp)?.[1] || 'Choose a task in the product directory.';
        const msg=new SpeechSynthesisUtterance(app[2]+'. '+hint+'. '+(fields.length?'Review the required fields before saving.':''));
        msg.lang=voice.lang;msg.voice=voice;
        read.textContent=t('Stop reading','أوقف القراءة');
        msg.onend=msg.onerror=()=>{read.textContent=t('Read guidance in English','استمع للإرشادات بالإنجليزية')};
        synth.speak(msg);
      };
      content.append(read)
    }
  }
  function experienceLink(){
    content.prepend(anchor(t("Explore seven product examples","استكشف سبعة أمثلة عملية"),currentApp===0?"/experience/":hub+"/experience/","ef-control ef-out"));
  }

  function renderContent() {
    content.replaceChildren();
    if (activeTab === "apps" || activeTab === "favorites") {
      if(activeTab==="apps")experienceLink();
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
      localGuidance();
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
      content.append(setting(t("Archi launcher","زر المساعد"),[["visible",t("Show","إظهار")],["hidden",t("Hide","إخفاء")]],state.assistant||"visible",v=>state.assistant=v),setting(t("Form and table text","نصوص الجداول والنماذج"),[["normal",t("Default","افتراضي")],["large",t("Large","كبير")]],state.reading||"normal",v=>state.reading=v));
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
    document.documentElement.dataset.eaAssistant=state.assistant==="hidden"?"hidden":"visible";
    document.documentElement.dataset.eaReading=state.reading==="large"?"large":"normal";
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
/* EA enterprise 1 */
;(()=>{
"use strict"
const app="E20E.Tools",tip="Review publishing rights, content owners and newsletter administration."
if(customElements.get("ea-governance"))return
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),today=()=>new Date().toISOString().slice(0,10)
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const hash=async s=>b64(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))))
async function crypt(text,pass,scope,opening=false){
 if(pass.length<14||pass.length>256)throw Error("Use a passphrase of 14–256 characters.")
 let salt,iv,body
 if(opening){
 const v=JSON.parse(text)
 if(v.version!==1||v.app!==app||v.scope!==scope||typeof v.body!=='string')throw Error("Wrong application, account, workspace or file type.")
 salt=un64(v.salt);iv=un64(v.iv);body=un64(v.body)
 if(salt.length!==16||iv.length!==12)throw Error()
 }else{salt=crypto.getRandomValues(new Uint8Array(16));iv=crypto.getRandomValues(new Uint8Array(12));body=enc.encode(text)}
 const material=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveKey"])
 const key=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])
 const opts={name:"AES-GCM",iv,additionalData:enc.encode(JSON.stringify([app,scope,1]))}
 if(opening)return dec.decode(await crypto.subtle.decrypt(opts,key,body))
 return JSON.stringify({version:1,app,scope,salt:b64(salt),iv:b64(iv),body:b64(new Uint8Array(await crypto.subtle.encrypt(opts,key,body)))})
}
function validate(x){
 if(!x||!Array.isArray(x.units)||x.units.length>250||!Array.isArray(x.log)||x.log.length>50||!x.log.every(l=>typeof l==='string'&&l.length<=200))throw Error()
 const ids=new Set()
 for(const u of x.units){
 if(!u||![u.name,u.owner,u.service].every(s=>typeof s==='string'&&s.trim()&&s.length<=90)||!['Internal','Restricted','Public'].includes(u.level)||!['None','Read','Write','Admin'].includes(u.role)||!['Off','Local','Server'].includes(u.ai)||!/^\d{4}-\d\d-\d\d$/.test(u.due)||new Date(u.due).toISOString().slice(0,10)!==u.due||ids.has(u.name.toLowerCase()))throw Error()
 ids.add(u.name.toLowerCase())
 }
 return x
}
function analyse(units){
 let tasks=[]
 for(const u of units){
 if(u.due<=today())tasks.push([4,u.name,'Review access with '+u.owner+' and set the next review date.'])
 if(u.level==='Restricted'&&u.role==='Admin')tasks.push([5,u.name,'Confirm privileged access is necessary. Remove unnecessary grants in the application’s user settings.'])
 if(u.role==='Write'||u.role==='Admin')tasks.push([2,u.name,'Verify that a recovery copy exists before making changes to '+u.service+'.'])
 if(units.some(x=>x!==u&&x.service.toLowerCase()===u.service.toLowerCase()&&x.owner!==u.owner))tasks.push([3,u.name,'Reconcile ownership of '+u.service+' across units.'])
 }
 return tasks.sort((a,b)=>b[0]-a[0])
}
function draftActions(text){
 const rows=String(text).split(/\r?\n/).map(s=>s.replace(/\*/g,'').trim().replace(/^(?:\d{1,2}[.)]|[-•])\s*/,'').replace(/\s*\[end of text\].*$/i,'').trim())
 const actions=[],seen=new Set()
 for(const row of rows){
 const action=row.replace(/^(?:Task|Action)(?:\s+\d+)?:\s*/i,'').trim()
 if(!/^(?:review|confirm|verify|ask|document|record|check|schedule|assign|identify|compare|ensure|validate|request|assess|list|discuss|inspect|update|evaluate|note|log|set|clarify|contact|obtain|prioritize|examine|establish|map|collect|determine|audit|organize|meet)\s/i.test(action))continue
 if(/all users|everyone|public access|bypass|disable|password|credentials/i.test(action))continue
 if(action.length<18||action.length>280||/[\d@<>]|https?:/i.test(action)||!/[.!?]$/.test(action))continue
 const key=action.toLowerCase().split(/\s+/).slice(0,3).join(' ')
 if(seen.has(key))continue
 seen.add(key);actions.push(action)
 if(actions.length===3)break
 }
 return actions
}

function rankActions(counts){
 const [w,b,v,c]=[[[0.4060731,0.6404635,-0.3734179,-0.6292336,-0.4220675,0.0748323,0.4122798,0.474879,0.0659042,0.3960905,0.0412089,-0.353999],[-0.0971157,-0.0947553,-0.2591832,0.3955205,-0.4082374,-0.4022879,-0.1065491,-0.6428133,-0.40973,0.3218357,-0.0491469,-0.3755485],[0.1219578,-0.0050415,-0.2089246,-0.6838095,-0.0665924,0.5967709,0.0112588,-0.5812805,0.2118912,0.1059067,-0.2074301,0.3608656],[-0.1933721,0.0340482,0.4359535,-0.3120059,-0.3371316,0.4353635,0.120835,0.4704875,-0.8322459,0.2293506,-0.697796,0.3924891],[-0.0221713,0.2806419,-0.0860546,0.2565728,-0.1798388,-0.0868395,-0.1925406,0.2948637,0.3632544,0.0428434,0.2944145,0.1576909],[0.035186,-0.2180177,0.1373879,0.0309269,-0.1354462,-0.2352405,-0.0843833,0.0105936,-0.2589712,-0.2761575,0.5870301,0.1693872],[0.0063555,0.2364198,-0.0919252,-0.0045546,0.316347,0.2193061,-0.5542345,-0.210725,-0.0405678,0.0484765,-0.0052595,-0.2679143],[-0.1478512,-0.125873,-0.4138912,0.4602521,0.1262225,0.2682819,-0.540728,0.208639,-0.1601557,0.6465492,-0.4750863,0.4326005]],[-0.0407708,0.033336,0.0723852,0.0681412,0.183703,-0.0503894,-0.251527,-0.0551062,0.1388422,-0.1094062,0.050778,-0.0634331],[[0.2888494,-0.0935783,0.1868611,-0.2998455,0.1362836],[0.5803863,-0.0746486,0.117865,0.2537713,0.0795278],[-0.5098421,0.0094718,-0.2938718,-0.0613971,0.1030966],[-0.3006162,0.1200213,-0.2613349,0.2466874,0.0611],[-0.6870935,-0.6761511,-0.097228,-0.3894982,-0.1592916],[-0.1230488,-0.0907715,0.2891537,0.3955508,0.0113652],[-0.1090242,-0.2221046,-0.0851124,-0.1532822,-0.2668558],[0.4548731,-0.5105268,-0.5335486,0.345468,-0.0303184],[0.1477378,-0.4795823,0.1111731,-0.6704865,0.0011232],[0.4376071,0.3456148,-0.1316222,0.1519163,-0.1498015],[0.2080496,0.2594811,-0.1606591,-0.5164976,0.0660234],[-0.0992225,-0.2770742,0.3931934,0.5776458,0.112305]],[0.2084298,0.1549882,0.2291333,0.2744502,0.1411228]]
 const [total,...n]=counts
 const x=[...n.map(k=>k/total),...n.map(k=>Number(k>0))]
 const dense=(xs,m,bias)=>bias.map((value,k)=>xs.reduce((s,z,i)=>s+z*m[i][k],value))
 const scores=dense(dense(x,w,b).map(Math.tanh),v,c)
 const actions=[
 'Ask the responsible leads to complete the reviews due and set the next dates.',
 'Verify that each administrator still needs privileged access.',
 'Check the permitted audience and retention rules for restricted information.',
 'Review restricted units with administrative access first. Ask a second reviewer to verify the need.',
 tip]
 return actions.map((label,i)=>({label,score:scores[i],count:n[i]})).filter(a=>a.count!==0).sort((a,b)=>b.score-a.score)
}

class Governance extends HTMLElement{
 static get observedAttributes(){return ['scope','device-ai']}
 attributeChangedCallback(){if(this.isConnected)this.connectedCallback()}
 disconnectedCallback(){this.reset()}
 reset(){clearTimeout(this.timer);this.run=Symbol();this.replaceChildren()}
 connectedCallback(){
 this.reset()
 const run=this.run,alive=()=>this.run===run&&this.isConnected
 const id=this.getAttribute('scope')
 if(!id||id==='undefined'||id==='null')return
 const el=(p,t,s)=>{const n=document.createElement(t);if(s)n.textContent=s;p.append(n);return n}
 const box=el(this,'details');box.dir='ltr';box.lang='en'
 el(box,'summary',app+' · Organisation, Archi & recovery')
 const root=el(box,'div'),note=el(box,'p');note.setAttribute('role','status')
 let data,secret,prev,key,busy=false,editing=-1
 const lock=()=>{if(alive())this.connectedCallback()}
 const resetClock=()=>{clearTimeout(this.timer);this.timer=setTimeout(lock,300000)}
 box.ontoggle=()=>{if(!box.open&&secret)lock()}
 box.oninput=resetClock
 const action=(p,title,fn)=>{
 const b=el(p,'button',title);b.type='button'
 b.onclick=async()=>{
 if(busy||!alive())return
 busy=true;b.disabled=true;resetClock();note.textContent='Working…'
 try{await fn();if(note.textContent==='Working…')note.textContent=''}
 catch(e){note.textContent=/^(Use a passphrase|Wrong application|Changed elsewhere|Enter |Select |Maximum |No local |File |Choose )/.test(e.message)?e.message:'Unable to complete. Check the file, passphrase and browser storage.'}
 finally{busy=false;b.disabled=false}
 };return b
 }
 const input=(p,title,type,value,options)=>{
 const l=el(p,'label',title),f=el(l,options?'select':'input')
 f.setAttribute('aria-label',title)
 if(options)for(const o of options)el(f,'option',o)
 else {f.type=type;f.autocomplete=type==='password'?'new-password':'off';if(type==='text'||type==='password')f.maxLength=type==='password'?256:90}
 if(value)f.value=value
 return f
 }
 const save=async(next,event)=>{
 next.log=[new Date().toISOString()+' · '+event,...next.log].slice(0,50)
 const sealed=await crypt(JSON.stringify(validate(next)),secret,key)
 if(!alive())return
 const commit=()=>{
 if(!alive())return
 if(localStorage.getItem(key)!==prev)throw Error("Changed elsewhere. Lock and reopen before editing.")
 if(prev!==null)localStorage.setItem(key+'.previous',prev)
 localStorage.setItem(key,sealed);prev=sealed;data=next;editing=-1;dashboard();note.textContent='Encrypted on this device.'
 }
 if(navigator.locks)await navigator.locks.request(key,commit);else commit()
 }
 const download=(content,name)=>{
 if(!alive())return
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}));a.download=app+'-'+today()+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 const dashboard=()=>{
 if(!alive())return
 root.replaceChildren()
 const tasks=analyse(data.units)
 const top=el(root,'div');action(top,'Lock',lock)
 el(top,'strong',data.units.length+' units · '+tasks.length+' checks · '+data.units.filter(u=>u.due<=today()).length+' reviews due')
 el(root,'p','This local register documents responsibilities and intended access. Change actual permissions in user settings. Auto-lock after five minutes.')
 const list=el(root,'div')
 data.units.forEach((u,i)=>{
 const line=el(list,'div');el(line,'strong',u.name+' · '+u.service);el(line,'span',u.owner+' / '+u.role+' / '+u.level+' / '+u.due)
 action(line,'Edit',()=>{editing=i;dashboard()})
 action(line,'Remove',async()=>{if(confirm('Remove this register entry only?'))await save({...data,units:data.units.filter((_,j)=>i!==j)},'Removed '+u.name)})
 })
 el(root,'h3',editing<0?'Register a business unit':'Edit business unit')
 const u=data.units[editing]||{},form=el(root,'div');form.className='eg-grid'
 const fields={name:input(form,'Business unit','text',u.name),owner:input(form,'Responsible lead','text',u.owner),service:input(form,'Service or asset','text',u.service),due:input(form,'Review date','date',u.due),level:input(form,'Data class','',u.level,['Internal','Restricted','Public']),role:input(form,'Access to review','',u.role,['None','Read','Write','Admin']),ai:input(form,'Review AI','',u.ai,['Off','Local','Server'])}
 action(root,'Save unit',async()=>{
 const entry=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.value.trim()]))
 if(Object.values(entry).some(v=>!v)||data.units.some((v,i)=>i!==editing&&v.name.toLowerCase()===entry.name.toLowerCase()))throw Error('Enter all fields and a unique unit name.')
 const units=data.units.slice();units[editing<0?units.length:editing]=entry
 await save({...data,units},(editing<0?'Added ':'Edited ')+entry.name)
 })
 if(editing>=0)action(root,'Cancel edit',()=>{editing=-1;dashboard()})
 el(root,'h3','Archi · Review priorities')
 el(root,'p',tip)
 const result=el(root,'div')
 for(const [,name,advice] of tasks.slice(0,15))el(result,'p',name+' — '+advice)
 if(!tasks.length)el(result,'p',data.units.length?'No flags from the local checks.':'Add a unit to check access, dates and overlapping responsibilities.')
 if(this.getAttribute('device-ai')==='on'){
 const totals=allowed=>[allowed.length,allowed.filter(u=>u.due<=today()).length,allowed.filter(u=>u.role==='Admin').length,allowed.filter(u=>u.level==='Restricted').length,allowed.filter(u=>u.level==='Restricted'&&u.role==='Admin').length]
 const remote=data.units.filter(u=>u.ai==='Server')
 el(root,'p','Select Server under Review AI to request Qwen 3.5 Flash. Only five counts for Server units go to Vercel AI Gateway and the model provider. Local units stay on this device.')
 if(remote.length){
 const counts=totals(remote)
 el(root,'p','Server units · '+counts[0]+' total, '+counts[1]+' due, '+counts[2]+' admin, '+counts[3]+' restricted, '+counts[4]+' both admin and restricted.')
 const output=el(root,'div'); output.setAttribute('aria-live','polite')
 action(root,'Ask Qwen on server',async()=>{
 const active=()=>alive()&&output.isConnected
 output.textContent='Archi is preparing your review…'
 try{
 let answer
 if(app==='Manhaji'){
 const org=cloud.conf.org,token=await cloudToken()
 if(!active()||org!==cloud.conf.org)return
 const res=await fetch('/api/qwen-review',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({org,counts})})
 if(!res.ok)throw Error()
 answer=(await res.json()).answer
 }else answer=await this.askQwen(counts)
 if(!active())return
 const lines=draftActions(answer)
 if(!lines.length)throw Error()
 output.replaceChildren();el(output,'strong','Qwen · Verify this draft before acting.')
 const draft=el(output,'ul');draft.className='eg-draft'
 for(const line of lines)el(draft,'li',line)
 }catch{if(active())output.textContent='No Qwen draft available. Check your access or retry in a minute.'}
 })
 }
 const local=data.units.filter(u=>u.ai==='Local')
 if(local.length){
 const plan=el(root,'div');plan.setAttribute('aria-live','polite')
 action(root,'Draft local review plan',async()=>{
 const counts=totals(local)
 plan.replaceChildren()
 el(plan,'strong','Local priority model · '+counts[0]+' units in scope')
 const list=el(plan,'ol')
 for(const item of rankActions(counts))el(list,'li',item.label+(item.count?' ('+item.count+')':''))
 el(plan,'p','Advisory only. Check the findings before making changes.')
 })
 }
 }
 el(root,'h3','Recovery')
 el(root,'p','Export the register or encrypt a JSON backup created by this application. Keep the passphrase separately. Decrypting a file never changes production data.')
 action(root,'Download encrypted register',()=>download(prev,'.register.ea'))
 const manhaji=app==='Manhaji'&&typeof backupData==='function'
 if(manhaji||typeof this.exportNative==='function'){
 el(root,'p',app==='E20E.Tools'?'Public directory reference snapshot only. Use Settings history for live rollback.':manhaji?'Assessment JSON only. Archive evidence attachments separately with the full backup.':'Uses this application’s existing export. Only data included in that export is protected.')
 action(root,'Download encrypted application copy',async()=>{
 if(!alive())return
 if(manhaji&&(!cloudCanWrite()||!cloud.user?.id||!cloud.conf.org||!/(^|,)\s*owner\s*(,|$)/.test(cloud.role)||JSON.stringify([cloud.user.id,cloud.conf.org])!==id))throw Error()
 const raw=manhaji?backupData():await this.exportNative()
 if(!alive())return
 if(typeof raw!=='string'||enc.encode(raw).length>12582912)throw Error('File exceeds 12 MB. Use the original backup tool.')
 JSON.parse(raw)
 download(await crypt(raw,secret,key+':native'),'.json.ea')
 })
 }
 const last=localStorage.getItem(key+'.previous')
 if(last)action(root,'Download previous revision',()=>download(last,'.previous.register.ea'))
 const file=input(root,'Register or application file','file')
 const readFile=async(max)=>{const f=file.files[0];if(!f||f.size>max)throw Error('Choose a file under '+Math.round(max/1048576)+' MB.');return f.text()}
 const preview=el(root,'div');file.onchange=()=>preview.replaceChildren()
 action(root,'Preview register',async()=>{
 preview.replaceChildren()
 const x=validate(JSON.parse(await crypt(await readFile(1048576),secret,key,true)))
 if(!alive())return
 el(preview,'p','Replace '+data.units.length+' saved entries with '+x.units.length+' entries: '+x.units.map(v=>v.name).join(', '))
 action(preview,'Confirm replacement',async()=>{if(confirm('Replace this local register? Download the current copy first if needed.'))await save({units:x.units,log:data.log},'Restored register')})
 })
 action(root,'Encrypt application JSON',async()=>{
 const raw=await readFile(12*1048576)
 const parsed=JSON.parse(raw)
 if(!parsed||typeof parsed!=='object')throw Error('File must contain JSON data.')
 download(await crypt(raw,secret,key+':native'),'.json.ea')
 })
 action(root,'Verify encrypted JSON',async()=>{
 preview.replaceChildren()
 const raw=await crypt(await readFile(17*1048576),secret,key+':native',true)
 const decoded=JSON.parse(raw)
 if(!alive())return
 el(preview,'p','Authenticated file · '+Object.keys(decoded).length+' top-level entries. Use the original restore tool to validate the schema and permissions.')
 action(preview,'Download decrypted JSON',()=>{if(confirm('Save an unencrypted file on this device?'))download(raw,'.json')})
 })
 const log=el(root,'details');el(log,'summary','Local change history');for(const l of data.log)el(log,'p',l)
 }
 const init=async()=>{
 key='ea.v1.'+await hash(JSON.stringify([location.origin,app,id]))
 if(!alive())return
 prev=localStorage.getItem(key)
 el(root,'p','Private to this administrator and workspace in this browser. Use a unique passphrase. Lost passphrases cannot be recovered. Export a copy before clearing browser storage.')
 const pw=input(root,'Passphrase','password'),repeat=prev===null?input(root,'Repeat passphrase','password'):null
 action(root,repeat?'Create encrypted register':'Unlock',async()=>{
 if(repeat&&pw.value!==repeat.value)throw Error('Enter matching passphrases.')
 secret=pw.value
 if(repeat)await save({units:[],log:[]},'Created register')
 else{data=validate(JSON.parse(await crypt(prev,secret,key,true)));dashboard()}
 })
 }
 init().catch(()=>note.textContent='Secure storage unavailable.')
 }
}
customElements.define('ea-governance',Governance)
})()
