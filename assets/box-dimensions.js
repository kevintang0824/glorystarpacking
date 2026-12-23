(() => {
  const tool = document.querySelector('#size-tool');
  const target = document.querySelector('#box-dimensions');
  if (!tool || !target) return;
  const fields = [...tool.querySelectorAll('input')];
  const unit = tool.querySelector('#measure-unit');
  const basis = tool.querySelector('#measure-basis');
  const result = tool.querySelector('output');
  const transfer = tool.querySelector('button');
  const scale = { mm: 1, cm: 10, in: 25.4 };
  const format = value => Number(value.toPrecision(6)).toString();
  let lastTransfer = '';

  function update() {
    const values = fields.map(field => field.valueAsNumber);
    const valid = fields.every(field => field.validity.valid) &&
      values.every(value => value > 0 && Number.isFinite(value));
    transfer.disabled = !valid;
    if (!valid) {
      result.textContent = 'Enter three measurements from 0.001 to 10,000 in the selected unit.';
      return '';
    }
    const mm = values.map(value => value * scale[unit.value]);
    const litres = mm.reduce((a, b) => a * b, 1) / 1e6;
    const summary = basis.value + ' L × W × H: ' + values.join(' × ') + ' ' + unit.value;
    const conversions = Object.entries(scale).filter(([key]) => key !== unit.value)
      .map(([key, factor]) => mm.map(value => format(value / factor)).join(' × ') + ' ' + key);
    result.textContent = [summary, ...conversions, 'Rectangular volume ≈ ' + format(litres) +
      ' L (' + format(litres / 1000) + ' m³)'].join('\n');
    return summary;
  }
  tool.addEventListener('input', update);
  transfer.addEventListener('click', () => {
    const summary = update();
    if (!summary) return;
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    if (target.value.trim() && target.value !== lastTransfer && target.value !== summary) {
      if (!window.confirm('Replace the size you entered in the quote form?')) return;
    }
    target.value = summary;
    lastTransfer = summary;
    tool.dispatchEvent(new Event("dimensions-applied"));
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
    target.scrollIntoView({ block: 'center' });
  });
  update();
  tool.hidden = false;
})();
