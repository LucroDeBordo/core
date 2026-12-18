/* MPL-2.0 · RCF §4.2 · FT-016.7. */
import { useRef, useState } from 'react';
import { Icon } from './Icon';
import type { CalculationDocument } from '../calculation-file';
import { listLocalCalculations, loadLocalCalculation, saveLocalCalculation } from '../calculation-storage';

type Catalog = Extract<ReturnType<typeof listLocalCalculations>, { status: 'ready' }>;
type Entry = Extract<ReturnType<typeof loadLocalCalculation>, { status: 'ready' }>;

export function SavedCalculations({ active, onOpen, storage }: { storage?: Storage; active: CalculationDocument; onOpen: (value: CalculationDocument) => void }) {
  const baseline = useRef<{ id: string; text: string } | null>(null);
  const [saved, setSaved] = useState<{ document: CalculationDocument; message: string } | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [preview, setPreview] = useState<{ before: CalculationDocument; entry: Entry } | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save() {
    const expected = baseline.current?.id === active.calculationId ? baseline.current.text : null;
    const write = () => saveLocalCalculation(storage ?? window.localStorage, active, new Date().toISOString(), expected);
    setSaving(true);
    setMessage('');
    try {
      const result = navigator.locks
        ? await navigator.locks.request('jcem.pro-uber:calculation:' + active.calculationId, write)
        : write();
      if (result.status !== 'saved') {
        setMessage(result.reason);
        return;
      }
      baseline.current = { id: active.calculationId, text: result.text };
      setSaved({ document: active, message: 'Cálculo salvo neste navegador.' });
      setCatalog(null);
      setPreview(null);
    } catch {
      setMessage('O navegador não permitiu salvar. Você pode exportar o cálculo como arquivo.');
    } finally {
      setSaving(false);
    }
  }

  function browse() {
    setPreview(null);
    setCatalog(null);
    setMessage('');
    try {
      const result = listLocalCalculations(storage ?? window.localStorage);
      if (result.status === 'ready') setCatalog(result);
      else setMessage(result.reason);
    } catch {
      setMessage('O navegador não permitiu consultar os cálculos salvos.');
    }
  }

  function open(id: string, confirmation = false) {
    try {
      const latest = loadLocalCalculation(storage ?? window.localStorage, id);
      if (latest.status !== 'ready') {
        setPreview(null);
        setMessage(latest.reason);
        return;
      }
      if (!confirmation) {
        setPreview({ before: active, entry: latest });
        setMessage('');
        return;
      }
      if (active !== preview?.before || latest.text !== preview.entry.text) {
        setPreview(null);
        setMessage('O cálculo foi alterado. Selecione novamente a cópia que deseja abrir.');
        return;
      }
      baseline.current = { id, text: latest.text };
      setSaved({ document: latest.document, message: 'Cálculo salvo aberto.' });
      onOpen(latest.document);
      setCatalog(null);
      setPreview(null);
      setMessage('');
    } catch {
      setMessage('O navegador não permitiu abrir o cálculo.');
    }
  }

  return <>
    <button type="button" disabled={saving} onClick={save}><Icon id="fontawesome:solid:floppy-disk" />{saving ? 'Salvando…' : 'Salvar neste navegador'}</button>
    <button type="button" disabled={saving} onClick={browse}>Abrir cálculo salvo</button>
    <span role="status">{message || (saved?.document.calculationId === active.calculationId
      ? saved.document === active ? saved.message : 'Há alterações após o último salvamento.' : '')}</span>
    {catalog && <section aria-label="Cálculos salvos neste navegador">
      {catalog.items.length === 0 && <p>Nenhum cálculo disponível para abrir neste navegador.</p>}
      {catalog.invalidCount > 0 && <p>Registros que não puderam ser lidos: {catalog.invalidCount}.</p>}
      {catalog.items.length > 0 && <ul>{catalog.items.map(item => <li key={item.calculationId}>
        <button type="button" onClick={() => open(item.calculationId)}>
          {new Date(item.exportedAt).toLocaleString('pt-BR')} · {item.calculationId.slice(0, 8)}
          {item.competence && ' · Competência ' + item.competence}
        </button>
      </li>)}</ul>}
      {preview && <div>
        <p>Abrir esta cópia substitui o cálculo em edição. Salve ou exporte as alterações que deseja manter.</p>
        {active !== preview.before && <p role="status">O cálculo em edição mudou. Selecione a cópia novamente.</p>}
        <button type="button" disabled={active !== preview.before} onClick={() => open(preview.entry.document.calculationId, true)}>Confirmar abertura</button>
      </div>}
      <button type="button" onClick={() => { setCatalog(null); setPreview(null); setMessage('Lista de cálculos fechada.'); }}>Fechar lista</button>
    </section>}
  </>;
}
