import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { parseHTML } from "../tmp/i18n-tools/node_modules/linkedom/esm/index.js";

function loadPage(file, url, options = {}) {
  const { window: dom, document } = parseHTML(fs.readFileSync(file, "utf8"));
  const location = new URL(url, "https://glorystarpacking.com");
  const navigations = [];
  location.assign = (target) => navigations.push(new URL(target, location.href).href);
  document.cookie = "";
  document.referrer = "";
  const storage = options.storage || new Map();
  const sessionStorage = {
    getItem(key) { if (options.blockStorage) throw new Error("Blocked"); return storage.get(key) ?? null; },
    setItem(key, value) { if (options.blockStorage) throw new Error("Blocked"); storage.set(key, value); },
    removeItem(key) { if (options.blockStorage) throw new Error("Blocked"); storage.delete(key); },
  };
  const copied = [];
  const navigator = options.noClipboard ? {} : { clipboard: { writeText: async (text) => copied.push(text) } };
  const window = {
    location,
    Node: dom.Node,
    CustomEvent: dom.CustomEvent,
    Event: dom.Event,
    addEventListener: dom.addEventListener.bind(dom),
    innerHeight: 800,
    scrollY: 0,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: (callback) => callback(),
  };
  for (const form of document.querySelectorAll("form")) {
    form.reportValidity = () => [...form.querySelectorAll("input[required]")].every((el) => String(el.value || "").trim() !== "");
  }
  for (const input of document.querySelectorAll("input")) {
    Object.defineProperty(input, "defaultValue", { value: input.getAttribute("value") || "", configurable: true });
    input.focus = () => { input.dataset.focused = "true"; };
  }
  for (const textarea of document.querySelectorAll("textarea")) {
    textarea.focus = () => { textarea.dataset.focused = "true"; };
    textarea.select = () => { textarea.dataset.selected = "true"; };
  }
  for (const [name, value] of Object.entries(options.prefill || {})) {
    const field = document.querySelector(`[name="${name}"]`);
    if (field) field.value = value;
  }
  class FormDataStub {
    constructor(form) { this.form = form; }
    get(name) { return this.form.querySelector(`[name="${name}"]`)?.value ?? null; }
  }
  class Observer { observe() {} unobserve() {} }
  const context = vm.createContext({
    window,
    document,
    location,
    sessionStorage,
    navigator,
    URL,
    URLSearchParams,
    Intl,
    CustomEvent: dom.CustomEvent,
    Node: dom.Node,
    FormData: FormDataStub,
    IntersectionObserver: Observer,
    AbortController,
    queueMicrotask,
    setTimeout: window.setTimeout,
    clearTimeout: window.clearTimeout,
    localStorage: { getItem: () => options.consent || "granted", setItem() {} },
    fetch: async (target) => {
      assert.equal(target, "/api/health", "Never submit a real quote inquiry during tests");
      return { ok: true, json: async () => ({ services: { quoteEmail: { configured: true } } }) };
    },
  });
  vm.runInContext(fs.readFileSync("assets/site.js", "utf8"), context);
  Object.defineProperty(document, "currentScript", { value: document.querySelector("script[data-measurement-id]") });
  vm.runInContext(fs.readFileSync("assets/analytics.js", "utf8"), context);
  vm.runInContext(fs.readFileSync("assets/guide-quote-brief.js", "utf8"), context);
  vm.runInContext(fs.readFileSync("assets/perfume-insert-handoff.js", "utf8"), context);
  const setInputs = (values) => {
    const form = document.querySelector("#perfume-insert-fit-form");
    for (const [name, value] of Object.entries(values)) {
      const field = form.querySelector(`[name="${name}"]`);
      field.value = String(value);
      field.dispatchEvent(new dom.Event("input", { bubbles: true }));
    }
  };
  const click = (selector) => document.querySelector(selector).dispatchEvent(new dom.Event("click", { bubbles: true, cancelable: true }));
  const handoffEvents = () => window.dataLayer.filter((args) => args[0] === "event" && args[1] === "quote_planner_handoff");
  return { window, document, storage, navigations, copied, setInputs, click, handoffEvents };
}

// 1. Default unmodified built-in example (56x30x105) must NOT transfer as buyer input
const unmodified = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html");
unmodified.click("[data-guide-brief-send]");
assert.equal(unmodified.navigations.length, 0, "Unmodified built-in example must not navigate to quote");
assert.equal(unmodified.storage.has("glorystarpack-guide-brief-perfume-insert-v1"), false);
assert.equal(unmodified.storage.has("glorystarpack-perfume-fit-summary-v1"), false);
assert.match(unmodified.document.querySelector("[data-guide-brief-status]").textContent, /built-in 56 × 30 × 105 mm example/i);
unmodified.click("[data-guide-brief-copy]");
await Promise.resolve();
assert.equal(unmodified.copied.length, 0, "Unmodified built-in example must not copy as buyer brief");

// 2. Section 13 fixed regression: deficit cavity (52x28x110, 2/3/4 -> min 56x32x117; cavity 55x32x116)
//    + 3 designs x 500 sets (1,500 total MUST flag per-design MOQ below 1,000)
const deficitStorage = new Map();
const deficitSource = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html", { storage: deficitStorage });
deficitSource.setInputs({
  bottleLength: 52,
  bottleWidth: 28,
  bottleHeight: 110,
  sideAllowance: 2,
  baseAllowance: 3,
  topAllowance: 4,
  cavityLength: 55,
  cavityWidth: 32,
  cavityHeight: 116,
  setsPerDesign: 500,
  designCount: 3,
});
deficitSource.click("[data-guide-brief-send]");
assert.deepEqual(deficitSource.navigations, ["https://glorystarpacking.com/custom-perfume-boxes.html?planning=perfume-insert-v1#quote"]);
assert.equal(deficitSource.handoffEvents().length, 1, "Emit exactly one prepared handoff event");
assert.equal(deficitSource.handoffEvents()[0][2].action, "prepared");
assert.deepEqual(Object.keys(deficitSource.handoffEvents()[0][2]).sort(), ["action", "calculator_name", "page_path", "send_to"]);

const deficitTarget = loadPage("custom-perfume-boxes.html", "/custom-perfume-boxes.html?planning=perfume-insert-v1#quote", { storage: deficitStorage });
const deficitDetails = deficitTarget.document.querySelector('[name="details"]').value;
assert.ok(deficitDetails.includes("52 × 28 × 110 mm"));
assert.ok(deficitDetails.includes("side 2 mm/side, base 3 mm, top 4 mm"));
assert.ok(deficitDetails.includes("Minimum planning envelope (L × W × H): 56.0 × 32.0 × 117.0 mm"));
assert.ok(deficitDetails.includes("Proposed usable cavity (L × W × H): 55 × 32 × 116 mm"));
assert.ok(deficitDetails.includes("REVIEW DEFICIT — Length −1.0 mm, Width +0.0 mm, Height −1.0 mm"));
assert.ok(deficitDetails.includes("500 sets per design × 3 designs (1,500 sets total)"));
assert.ok(deficitDetails.includes("below our published 1,000 pcs per design"));
assert.ok(deficitDetails.includes("Ref: GSPK-FIT"));
assert.equal(deficitTarget.document.querySelector('[name="quantity"]').value, "500 sets/design × 3 designs (confirm per-design MOQ)");
assert.equal(deficitTarget.document.querySelector('[name="dimensions"]').value, "", "Cavity size must never overwrite finished box size");
assert.match(deficitTarget.document.querySelector("[data-guide-brief-status]").textContent, /cavity deficit.*1,000 pcs per design/i);
assert.equal(deficitTarget.handoffEvents().length, 1, "Do not double-fire imported analytics event");
assert.equal(deficitTarget.window.dataLayer.some((args) => args[1] === "generate_lead"), false);
assert.equal(deficitStorage.has("glorystarpack-perfume-fit-summary-v1"), false, "One-use consumption");

// 3. Switch to sufficient cavity (58x34x120) + 1,000 sets x 3 designs (3,000 total)
const okStorage = new Map();
const okSource = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html", { storage: okStorage });
okSource.setInputs({
  bottleLength: 52,
  bottleWidth: 28,
  bottleHeight: 110,
  sideAllowance: 2,
  baseAllowance: 3,
  topAllowance: 4,
  cavityLength: 58,
  cavityWidth: 34,
  cavityHeight: 120,
  setsPerDesign: 1000,
  designCount: 3,
});
okSource.click("[data-guide-brief-send]");
const okTarget = loadPage("custom-perfume-boxes.html", "/custom-perfume-boxes.html?planning=perfume-insert-v1#quote", { storage: okStorage });
const okDetails = okTarget.document.querySelector('[name="details"]').value;
assert.ok(okDetails.includes("No planning deficit — Length +2.0 mm, Width +2.0 mm, Height +3.0 mm"));
assert.ok(okDetails.includes("1,000 sets per design × 3 designs (3,000 sets total)"));
assert.ok(!okDetails.includes("below our published 1,000"));
assert.equal(okTarget.document.querySelector('[name="quantity"]').value, "1,000 sets/design × 3 designs (3,000 total)");

// 4. Empty input blocked
const emptySource = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html");
emptySource.setInputs({ bottleLength: "" });
emptySource.click("[data-guide-brief-send]");
assert.equal(emptySource.navigations.length, 0);

// 5. Existing buyer notes & quantity must NEVER be overwritten
const preserveStorage = new Map();
const preserveSource = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html", { storage: preserveStorage });
preserveSource.setInputs({ bottleLength: 52, bottleWidth: 28, bottleHeight: 110, setsPerDesign: 1200, designCount: 2 });
preserveSource.click("[data-guide-brief-send]");
const preserveTarget = loadPage("custom-perfume-boxes.html", "/custom-perfume-boxes.html?planning=perfume-insert-v1#quote", {
  storage: preserveStorage,
  prefill: { details: "My existing fragrance project brief", quantity: "2,000 per design" },
});
assert.equal(preserveTarget.document.querySelector('[name="details"]').value, "My existing fragrance project brief");
assert.equal(preserveTarget.document.querySelector('[name="quantity"]').value, "2,000 per design");
assert.ok(preserveTarget.document.querySelector("[data-guide-brief-text]").value.includes("52 × 28 × 110 mm"));

// 6. Storage-unavailable fallback keeps enriched brief open for manual copy
const blockedSource = loadPage("perfume-box-insert-checklist.html", "/perfume-box-insert-checklist.html", { blockStorage: true, noClipboard: true });
blockedSource.setInputs({ bottleLength: 52, bottleWidth: 28, bottleHeight: 110, sideAllowance: 2, baseAllowance: 3, topAllowance: 4, cavityLength: 55, cavityWidth: 32, cavityHeight: 116 });
blockedSource.click("[data-guide-brief-send]");
assert.equal(blockedSource.navigations.length, 0);
assert.equal(blockedSource.document.querySelector("[data-guide-brief-preview]").open, true);
assert.ok(blockedSource.document.querySelector("[data-guide-brief-text]").value.includes("REVIEW DEFICIT"));
assert.equal(blockedSource.handoffEvents().length, 1);
assert.equal(blockedSource.handoffEvents()[0][2].action, "storage_unavailable");

console.log("Perfume insert handoff regression tests passed: built-in example guard, deficit envelope handoff, sufficient refresh, per-design MOQ check, empty validation, non-overwrite, storage fallback, and single-fire privacy-safe analytics.");
