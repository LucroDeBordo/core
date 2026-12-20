/** MPL-2.0 · RCF §§4.2 e 10 · FT-006.4. */
import { useState } from 'react';
import { Icon } from './Icon';
import { CalculationFileImport } from './CalculationFileImport';
import { SavedCalculations } from './SavedCalculations';
import { maxCalculationFileBytes, newCalculationDocument, writeCalculationFile, type CalculationDocument } from '../calculation-file';

export function CalculationFileActions({ active, onImport }: Readonly<{
  active: CalculationDocument;
  onImport: (next: CalculationDocument) => void;
}>) {
  const [message, setMessage] = useState('');
  const [replacing, setReplacing] = useState<CalculationDocument | null>(null);

  function exportFile() {
    const exportedAt = new Date().toISOString();
    const file = writeCalculationFile(active.inputs, { calculationId: active.calculationId, competence: active.competence, exportedAt });
    if (file.status === 'unavailable') return setMessage(file.reason);
    try {
      const blob = new Blob([file.text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      try {
        link.href = url;
        link.download = 'lucro-de-bordo-calculo-' + exportedAt.slice(0, 10) + '.json';
        document.body.append(link);
        link.click();
        setMessage('Download do cálculo solicitado.');
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setMessage('O navegador não conseguiu iniciar o download do cálculo.');
    }
  }

  return (
    <>
      <button type="button" onClick={() => setReplacing(active)}><Icon id="fluent:regular:document-add-24" />Novo cálculo</button>
      {replacing && <section aria-label="Iniciar novo cálculo">
        <p>O novo cálculo começa com os valores de referência. Salve ou exporte o cálculo aberto se quiser guardar as alterações.</p>
        {active !== replacing && <p role="status">O cálculo foi editado. Selecione Novo cálculo novamente para continuar.</p>}
        <button type="button" disabled={active !== replacing} onClick={() => {
          onImport(newCalculationDocument());
          setReplacing(null);
          setMessage('Novo cálculo iniciado.');
        }}>Iniciar com os valores de referência</button>
        <button type="button" onClick={() => setReplacing(null)}>Manter cálculo aberto</button>
      </section>}
      <SavedCalculations active={active} onOpen={onImport} />
      <button type="button" onClick={exportFile}><Icon id="lucide:download" />Exportar cálculo (.json)</button>
      <span role="status">{message}</span>
      <CalculationFileImport active={active} onImport={onImport} maxBytes={maxCalculationFileBytes} />
    </>
  );
}
