(() => {
  const storageKey = "glorystarpack-perfume-fit-summary-v1";
  const lifetime = 30 * 60 * 1000;
  const publishedBoxMoq = 1000;
  const dimensionRules = [
    ["bottleLength", 1],
    ["bottleWidth", 1],
    ["bottleHeight", 1],
    ["sideAllowance", 0],
    ["baseAllowance", 0],
    ["topAllowance", 0],
    ["cavityLength", 1],
    ["cavityWidth", 1],
    ["cavityHeight", 1],
  ];

  const formatNumber = (value, digits = 1) => Number(value).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const formatExact = (value) => Number(value).toLocaleString("en-US", { maximumFractionDigits: 3 });
  const formatWhole = (value) => Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 });
  const formatSigned = (value) => `${value >= 0 ? "+" : "−"}${formatNumber(Math.abs(value))} mm`;

  const isValidPositiveInt = (value) => typeof value === "number"
    && Number.isSafeInteger(value)
    && value >= 1
    && value <= 10000000;

  const validatePayload = (values) => {
    if (!values || typeof values !== "object") return false;
    for (const [name, min] of dimensionRules) {
      const value = values[name];
      if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > 10000000) {
        return false;
      }
    }
    if (values.setsPerDesign !== null && !isValidPositiveInt(values.setsPerDesign)) return false;
    if (values.designCount !== null && !isValidPositiveInt(values.designCount)) return false;
    return true;
  };

  const evaluateFit = (values) => {
    const minLength = values.bottleLength + values.sideAllowance * 2;
    const minWidth = values.bottleWidth + values.sideAllowance * 2;
    const minHeight = values.bottleHeight + values.baseAllowance + values.topAllowance;
    const lengthGap = values.cavityLength - minLength;
    const widthGap = values.cavityWidth - minWidth;
    const heightGap = values.cavityHeight - minHeight;
    const deficitAxes = [];
    if (lengthGap < 0) deficitAxes.push(`Length ${formatSigned(lengthGap)}`);
    if (widthGap < 0) deficitAxes.push(`Width ${formatSigned(widthGap)}`);
    if (heightGap < 0) deficitAxes.push(`Height ${formatSigned(heightGap)}`);
    return {
      minLength,
      minWidth,
      minHeight,
      lengthGap,
      widthGap,
      heightGap,
      hasDeficit: deficitAxes.length > 0,
      deficitAxes,
    };
  };

  const buildQuantityLine = (values) => {
    const sets = values.setsPerDesign;
    const designs = values.designCount;
    if (sets !== null && designs !== null) {
      const total = sets * designs;
      const base = `${formatWhole(sets)} sets/design × ${formatWhole(designs)} ${designs === 1 ? "design" : "designs"}`;
      if (sets < publishedBoxMoq) {
        return `${base} (confirm per-design MOQ)`.slice(0, 80);
      }
      return `${base} (${formatWhole(total)} total)`.slice(0, 80);
    }
    if (sets !== null) {
      return (sets < publishedBoxMoq
        ? `${formatWhole(sets)} sets/design (confirm per-design MOQ)`
        : `${formatWhole(sets)} sets/design`).slice(0, 80);
    }
    return "";
  };

  const buildBrief = (values) => {
    const fit = evaluateFit(values);
    const lines = [
      "Perfume box & insert planning brief (Ref: GSPK-FIT)",
      `Assembled bottle (L × W × H, with cap): ${formatExact(values.bottleLength)} × ${formatExact(values.bottleWidth)} × ${formatExact(values.bottleHeight)} mm`,
      `Planning allowances: side ${formatExact(values.sideAllowance)} mm/side, base ${formatExact(values.baseAllowance)} mm, top ${formatExact(values.topAllowance)} mm`,
      `Minimum planning envelope (L × W × H): ${formatNumber(fit.minLength)} × ${formatNumber(fit.minWidth)} × ${formatNumber(fit.minHeight)} mm`,
      `Proposed usable cavity (L × W × H): ${formatExact(values.cavityLength)} × ${formatExact(values.cavityWidth)} × ${formatExact(values.cavityHeight)} mm`,
      fit.hasDeficit
        ? `Dimensional check: REVIEW DEFICIT — Length ${formatSigned(fit.lengthGap)}, Width ${formatSigned(fit.widthGap)}, Height ${formatSigned(fit.heightGap)}. Revise cavity or box structure before sampling.`
        : `Dimensional check: No planning deficit — Length ${formatSigned(fit.lengthGap)}, Width ${formatSigned(fit.widthGap)}, Height ${formatSigned(fit.heightGap)}.`,
    ];

    if (values.setsPerDesign !== null && values.designCount !== null) {
      const total = values.setsPerDesign * values.designCount;
      lines.push(`Requested quantity by design: ${formatWhole(values.setsPerDesign)} sets per design × ${formatWhole(values.designCount)} ${values.designCount === 1 ? "design" : "designs"} (${formatWhole(total)} sets total)`);
      if (values.setsPerDesign < publishedBoxMoq) {
        lines.push(`MOQ note: ${formatWhole(values.setsPerDesign)} sets per design is below our published 1,000 pcs per design custom paper box MOQ (combined total across designs does not replace per-design MOQ). Confirm feasibility and setup per artwork version.`);
      } else {
        lines.push("MOQ note: Please separate box, insert, print setup, tooling and finishing costs for each design version.");
      }
    } else if (values.setsPerDesign !== null) {
      lines.push(`Requested quantity per design: ${formatWhole(values.setsPerDesign)} sets per design (confirm number of artwork designs below)`);
      if (values.setsPerDesign < publishedBoxMoq) {
        lines.push(`MOQ note: ${formatWhole(values.setsPerDesign)} sets per design is below our published 1,000 pcs per design custom paper box MOQ. Confirm feasibility and setup separately.`);
      }
    } else if (values.designCount !== null) {
      lines.push(`Artwork designs / versions: ${formatWhole(values.designCount)} ${values.designCount === 1 ? "design" : "designs"} (add sets per design below; published custom paper box MOQ is 1,000 pcs per design)`);
    } else {
      lines.push("Order quantity by design: [add sets per design × number of designs; published custom paper box MOQ is 1,000 pcs per design]");
    }

    lines.push("Buyer-entered rectangular planning screen only. Not finished box outside dimensions, a cutting file, or a drop-test approval. Confirm filled weight, support, removal and pump clearance with physical samples before production.");
    lines.push("https://glorystarpacking.com/perfume-box-insert-checklist.html");
    return { brief: lines.join("\n"), fit };
  };

  const emitHandoff = (action) => document.dispatchEvent(new CustomEvent("glorystarpack:guide-brief", {
    detail: { calculator: "perfume_bottle_insert_fit", action },
  }));

  if (location.pathname === "/perfume-box-insert-checklist.html") {
    const form = document.getElementById("perfume-insert-fit-form");
    const panel = form?.querySelector("[data-guide-brief]");
    const oldSendButton = panel?.querySelector("[data-guide-brief-send]");
    const oldCopyButton = panel?.querySelector("[data-guide-brief-copy]");
    const preview = panel?.querySelector("[data-guide-brief-text]");
    const status = panel?.querySelector("[data-guide-brief-status]");
    if (!form || !panel || !oldSendButton || !oldCopyButton || !preview || !status) return;

    // Replace the base click listeners with the perfume-specific validated handoff
    // so built-in example values cannot bypass the guard in any event phase.
    const sendButton = oldSendButton.cloneNode(true);
    const copyButton = oldCopyButton.cloneNode(true);
    oldSendButton.replaceWith(sendButton);
    oldCopyButton.replaceWith(copyButton);
    sendButton.hidden = false;
    const previewWrap = panel.querySelector("details");
    if (previewWrap) previewWrap.hidden = false;

    const defaults = Object.fromEntries(dimensionRules.map(([name]) => {
      const input = form.querySelector(`[name="${name}"]`);
      return [name, Number(input?.defaultValue ?? input?.value ?? NaN)];
    }));

    let userEdited = false;

    const readOptionalInt = (name) => {
      const raw = (form.querySelector(`[name="${name}"]`)?.value || "").trim();
      if (!raw) return { ok: true, value: null };
      const parsed = Number(raw);
      return isValidPositiveInt(parsed) ? { ok: true, value: parsed } : { ok: false, value: NaN };
    };

    const readAllValues = () => {
      const values = {};
      for (const [name] of dimensionRules) {
        const raw = (form.querySelector(`[name="${name}"]`)?.value || "").trim();
        values[name] = raw ? Number(raw) : NaN;
      }
      const sets = readOptionalInt("setsPerDesign");
      const designs = readOptionalInt("designCount");
      values.setsPerDesign = sets.value;
      values.designCount = designs.value;
      return { values, optionalValid: sets.ok && designs.ok };
    };

    const matchesBuiltInExample = (values) => {
      if (values.setsPerDesign !== null || values.designCount !== null) return false;
      return dimensionRules.every(([name]) => values[name] === defaults[name]);
    };

    const refreshPreview = () => {
      const { values, optionalValid } = readAllValues();
      if (!optionalValid || !validatePayload(values)) {
        preview.value = "";
        return { valid: false, values };
      }
      const { brief } = buildBrief(values);
      preview.value = !userEdited && matchesBuiltInExample(values)
        ? `Built-in example only — replace with your assembled bottle dimensions before requesting a quote.\n\n${brief}`
        : brief;
      return { valid: true, values, brief };
    };

    refreshPreview();

    form.addEventListener("input", () => {
      userEdited = true;
      status.textContent = "";
      const result = refreshPreview();
      if (!result.valid) {
        status.textContent = "Check all planner inputs (enter whole numbers for optional sets per design and designs) before continuing.";
      }
    });

    sendButton.addEventListener("click", () => {
      const { values, optionalValid } = readAllValues();
      if (!userEdited && matchesBuiltInExample(values)) {
        status.textContent = "The planner still shows the built-in 56 × 30 × 105 mm example. Enter your own assembled bottle dimensions before carrying inputs into your quote, or open the blank perfume box quote form.";
        form.querySelector('[name="bottleLength"]')?.focus();
        return;
      }
      if (!form.reportValidity() || !optionalValid || !validatePayload(values)) {
        preview.value = "";
        status.textContent = "Check all planner inputs (enter whole numbers for optional sets per design and designs) before continuing.";
        return;
      }
      const { brief } = buildBrief(values);
      preview.value = brief;
      const now = Date.now();
      const baseValues = Object.fromEntries(dimensionRules.map(([name]) => [name, values[name]]));
      try {
        sessionStorage.setItem("glorystarpack-guide-brief-perfume-insert-v1", JSON.stringify({
          version: 1,
          createdAt: now,
          targetPath: "/custom-perfume-boxes.html",
          values: baseValues,
        }));
        sessionStorage.setItem(storageKey, JSON.stringify({
          version: 1,
          createdAt: now,
          targetPath: "/custom-perfume-boxes.html",
          values,
        }));
        emitHandoff("prepared");
        location.assign("/custom-perfume-boxes.html?planning=perfume-insert-v1#quote");
      } catch {
        if (previewWrap) previewWrap.open = true;
        status.textContent = "Automatic transfer is unavailable. Copy these inputs, then open the quote form.";
        emitHandoff("storage_unavailable");
      }
    });

    copyButton.addEventListener("click", async () => {
      const { values, optionalValid } = readAllValues();
      if (!userEdited && matchesBuiltInExample(values)) {
        status.textContent = "Replace the built-in 56 × 30 × 105 mm example with your own bottle dimensions before copying.";
        form.querySelector('[name="bottleLength"]')?.focus();
        return;
      }
      if (!form.reportValidity() || !optionalValid || !validatePayload(values)) {
        preview.value = "";
        status.textContent = "Check all planner inputs before copying.";
        return;
      }
      const { brief } = buildBrief(values);
      preview.value = brief;
      try {
        await navigator.clipboard.writeText(brief);
        status.textContent = "Planning brief copied. Paste it into your project details if needed.";
        emitHandoff("copied");
      } catch {
        if (previewWrap) previewWrap.open = true;
        preview.focus();
        preview.select();
        status.textContent = "Select and copy the planning brief, then paste it into your project details.";
        emitHandoff("manual_copy");
      }
    });
    return;
  }

  if (location.pathname !== "/custom-perfume-boxes.html") return;
  if (new URLSearchParams(location.search).get("planning") !== "perfume-insert-v1") return;

  const form = document.querySelector(".quote-form");
  const panel = form?.querySelector("[data-guide-brief]");
  const details = form?.querySelector('[name="details"]');
  const quantity = form?.querySelector('[name="quantity"]');
  const preview = panel?.querySelector("[data-guide-brief-text]");
  const status = panel?.querySelector("[data-guide-brief-status]");
  if (!form || !panel || !details || !preview || !status) return;

  let saved = null;
  try {
    const raw = sessionStorage.getItem(storageKey);
    sessionStorage.removeItem(storageKey);
    if (raw && raw.length <= 4096) saved = JSON.parse(raw);
  } catch {
    return;
  }

  const age = Date.now() - saved?.createdAt;
  if (!saved || saved.version !== 1 || saved.targetPath !== location.pathname
    || typeof saved.createdAt !== "number" || !Number.isFinite(age) || age < 0 || age > lifetime
    || !validatePayload(saved.values)) {
    return;
  }

  const { brief, fit } = buildBrief(saved.values);
  const maximum = Number(details.getAttribute("maxlength")) || 3000;
  const importedByBase = details.value.startsWith("Perfume insert planning inputs\n")
    && details.value.trimEnd().endsWith("https://glorystarpacking.com/perfume-box-insert-checklist.html");
  const canUpgradeDetails = (importedByBase || !details.value.trim()) && brief.length <= maximum;

  panel.hidden = false;
  preview.value = brief;
  const previewWrap = panel.querySelector("details");
  if (previewWrap) previewWrap.hidden = false;

  if (canUpgradeDetails) {
    details.value = brief;
    const quantitySummary = buildQuantityLine(saved.values);
    if (quantity && !quantity.value.trim() && quantitySummary) {
      quantity.value = quantitySummary;
    }
    const optional = details.closest("details");
    if (optional) optional.open = true;

    const belowMoq = saved.values.setsPerDesign !== null && saved.values.setsPerDesign < publishedBoxMoq;
    if (fit.hasDeficit && belowMoq) {
      status.textContent = "Planning inputs added to your project details. Review the flagged cavity deficit and confirm quantity per design (published custom paper box MOQ is 1,000 pcs per design) before sending.";
    } else if (fit.hasDeficit) {
      status.textContent = "Planning inputs added to your project details with a flagged cavity deficit. Review the envelope, add or confirm quantity per design, and edit before sending.";
    } else if (belowMoq) {
      status.textContent = "Planning inputs added to your project details. Confirm your per-design quantity (published custom paper box MOQ is 1,000 pcs per design) and edit before sending.";
    } else if (saved.values.setsPerDesign !== null) {
      status.textContent = "Planning inputs and per-design quantity added to your project details. Review and edit before sending.";
    } else {
      status.textContent = "Planning inputs added to your project details. Review the calculated envelope and enter your quantity per design (and number of designs) before sending.";
    }
  }
})();
