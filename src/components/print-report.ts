/** MPL-2.0 · FT-012 · Escopo do relatório selecionado para impressão. */
export function printReport(report: 'offer' | 'budget') {
  const root = document.documentElement;
  const clear = () => {
    delete root.dataset.printReport;
    window.removeEventListener('afterprint', clear);
  };
  root.dataset.printReport = report;
  window.addEventListener('afterprint', clear);
  try {
    window.print();
  } catch (error) {
    clear();
    throw error;
  }
}
