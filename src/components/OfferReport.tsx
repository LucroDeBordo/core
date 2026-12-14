/** MPL-2.0 · RCF §§9 e 10 · FT-012. */
import type { ReactNode } from 'react';

function printOffer() {
  const root = document.documentElement;
  const clear = () => {
    delete root.dataset.printReport;
    window.removeEventListener('afterprint', clear);
  };
  root.dataset.printReport = 'offer';
  window.addEventListener('afterprint', clear);
  try {
    window.print();
  } catch (error) {
    clear();
    throw error;
  }
}

type ReportProps = Readonly<{
  competence: string | null;
  decision: string;
  reasons: readonly string[];
  children: ReactNode;
}>;

export function OfferReport({ competence, decision, reasons, children }: ReportProps) {
  return <article className="offer-report" aria-labelledby="offer-report-title">
    <header>
      <h3 id="offer-report-title">Resultado da oferta simulada</h3>
      <p>Competência do cálculo: {competence ? competence.slice(5) + '/' + competence.slice(0, 4) : 'não informada'}</p>
    </header>
    {children}
    <p>O lucro desta oferta desconta o custo por quilômetro da coleta e da viagem. O lucro líquido mensal depende também das demais receitas e despesas do período.</p>
    <div role="status" aria-atomic="true">
      <p><strong>{decision}</strong></p>
      {reasons.length > 0 && <ul>{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
      <p>Confira a indicação no aplicativo de destino. Ela depende da versão e das configurações do veículo.</p>
    </div>
    <button type="button" onClick={printOffer}>Imprimir oferta</button>
  </article>;
}
