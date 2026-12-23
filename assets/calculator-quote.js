(() => {
  function track(calculator, action) {
    try {
      if (document.documentElement.dataset.analyticsMode === 'system-test' ||
          localStorage.getItem('glorystarpack-analytics-consent') !== 'granted' ||
          !document.querySelector('script[data-analytics-tag="true"]') ||
          typeof window.gtag !== 'function') return false;
      window.gtag('event', action ? 'quote_planner_handoff' : 'calculator_use', {
        send_to: document.querySelector('script[data-measurement-id]').dataset.measurementId,
        page_path: location.pathname, calculator_name: calculator, ...(action && { action })
      });
      return true;
    } catch { return false; }
  }

  const size = document.querySelector('#size-tool');
  if (size) {
    let counted = false;
    size.addEventListener('input', () => {
      if (!counted && !size.querySelector('button').disabled) counted = track('box_dimensions');
    });
    size.addEventListener('dimensions-applied', () => track('box_dimensions', 'imported'));
    return;
  }

  const key = 'glorystarpack-board-estimate';
  const record = action => track('gsm_thickness_estimator', action);
  function describe({ mode, values }) {
    if (!Array.isArray(values) || values.length !== 2) return '';
    const [a, b] = values;
    const result = { thickness: a / b / 1000, gsm: a * 1000 * b, density: a / (b * 1000) }[mode];
    if (![a, b, result].every(n => Number.isFinite(n) && n > 0)) return '';
    const approx = Number(result.toPrecision(5));
    return {
      thickness: a + ' GSM at ' + b + ' g/cm³ ≈ ' + approx + ' mm',
      gsm: a + ' mm at ' + b + ' g/cm³ ≈ ' + approx + ' GSM',
      density: a + ' GSM at ' + b + ' mm ≈ ' + approx + ' g/cm³'
    }[mode] + '. Please confirm board grade and measured caliper before sampling.';
  }

  const button = document.querySelector('#use-board-estimate');
  if (button) {
    const form = document.querySelector('#gsm-thickness-estimator-form');
    const status = document.querySelector('#board-status');
    button.hidden = false;
    button.addEventListener('click', () => {
      status.textContent = '';
      if (!form.reportValidity()) return;
      const brief = {
        mode: form.elements.solveFor.value, time: Date.now(),
        values: [...form.querySelectorAll('input[type=number]:enabled')].map(field => field.valueAsNumber)
      };
      const summary = describe(brief);
      if (!summary) {
        status.textContent = 'Check both inputs and calculate again.';
        return;
      }
      try { sessionStorage.setItem(key, JSON.stringify(brief)); }
      catch {
        status.textContent = 'Storage unavailable. Copy this into the carton quote below and follow the link. ' + summary;
        record('storage_unavailable');
        return;
      }
      record('prepared');
      location.assign('folding-carton-boxes.html?board=gsm#quote');
    });
    return;
  }

  const url = new URL(location.href);
  const field = document.querySelector('#carton-details');
  if (!field || url.searchParams.get('board') !== 'gsm') return;
  url.searchParams.delete('board');
  history.replaceState(history.state, '', url);
  const notice = document.createElement('p');
  notice.setAttribute('role', 'status');
  document.querySelector('#quote-section-title').after(notice);
  let summary = '';
  try {
    const stored = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const brief = JSON.parse(stored);
    const age = Date.now() - brief?.time;
    if (age >= 0 && age < 900000) summary = describe(brief);
  } catch { /* The quote still works without tab storage. */ }
  if (!summary) {
    notice.textContent = 'Estimate unavailable or expired. Enter your board specification in the project details.';
    return;
  }
  const details = field.closest('details');
  if (details) details.open = true;
  if (field.value.trim()) {
    notice.textContent = 'Your existing notes were kept. Copy this estimate if needed. ' + summary;
    record('kept_existing');
    return;
  }
  field.value = 'Board estimate: ' + summary;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  notice.textContent = 'Board estimate added to your project details. Review it before sending. ' + summary;
  record('imported');
})();
