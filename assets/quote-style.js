const quoteStyleField = document.querySelector('#quote .quote-form select[name="product"]');

if (quoteStyleField) {
  for (const link of document.querySelectorAll('a[data-quote-style][href="#quote"]')) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      const style = link.dataset.quoteStyle;
      if (Array.from(quoteStyleField.options).some((option) => option.value === style)) {
        quoteStyleField.value = style;
        quoteStyleField.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  }
}
