/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §§4.2 e 10 · FT-006/016. */
import { useRef, useState, type ChangeEvent } from 'react';
import { Icon } from './Icon';
import { INITIAL_PROFILE_REFERENCES } from '../domain/defaults';
import { readCalculationFile, type CalculationDocument } from '../calculation-file';

type Props = Readonly<{
  active: CalculationDocument;
  onImport: (next: CalculationDocument) => void;
  maxBytes: number;
}>;

type Replacement = Readonly<{ before: CalculationDocument; after: CalculationDocument }>;
type Preview = Replacement & Readonly<{ name: string; version: number }>;

export function CalculationFileImport({ active, onImport, maxBytes }: Props) {
  const generation = useRef(0);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [backup, setBackup] = useState<Replacement | null>(null);
  const [message, setMessage] = useState('');

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    const current = ++generation.current;
    setPreview(null);
    setMessage('');
    if (!file) return;
    if (file.size > maxBytes) {
      setMessage('O arquivo excede o limite de ' + maxBytes + ' bytes.');
      return;
    }
    setMessage('Lendo o arquivo de cálculo.');
    try {
      const bytes = await file.arrayBuffer();
      if (generation.current !== current) return;
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const result = readCalculationFile(text);
      if (result.status === 'unavailable') {
        setMessage(result.reason);
        return;
      }
      const after = result.status === 'maintenance-only'
        ? { ...active, inputs: { ...active.inputs, maintenance: result.maintenance } }
        : { calculationId: result.header.calculationId, competence: result.header.competence, inputs: result.inputs };
      setPreview({ before: active, after, name: file.name, version: result.header.schemaVersion });
      setMessage('Arquivo validado. Confira os dados antes de confirmar.');
    } catch {
      if (generation.current === current) setMessage('Falha na leitura do arquivo. Use um documento JSON em UTF-8.');
    }
  }

  function confirm() {
    if (!preview || active !== preview.before) return;
    setBackup(preview);
    onImport(preview.after);
    setMessage(preview.version === 1 ? 'Manutenção importada para o cálculo aberto.' : 'Cálculo importado.');
    setPreview(null);
  }

  function undo() {
    if (!backup || active !== backup.after) return;
    ++generation.current;
    setPreview(null);
    onImport(backup.before);
    setBackup(null);
    setMessage('Cálculo anterior restaurado.');
  }

  const stale = preview !== null && active !== preview.before;
  const maintenance = preview?.after.inputs.maintenance;
  return (
    <div>
      <label><Icon id="iconify:bi:upload" />Importar cálculo (.json) <input type="file" accept=".json,application/json" onChange={selectFile} /></label>
      <div role="status">{stale ? 'O editor mudou. Selecione o arquivo novamente para revisar a substituição.' : message}</div>
      {preview && maintenance && (
        <section aria-label="Prévia da importação">
          <p>{preview.version === 1
            ? 'Este arquivo antigo contém apenas manutenção. Confirmar atualiza esses quatro campos no cálculo aberto.'
            : 'Confirmar substitui o cálculo em edição pelo cálculo deste arquivo.'} Arquivo: {preview.name}.</p>
          {preview.version === 2 && <p>A versão 2 não registrava despesas fixas. A lista de despesas fixas deste cálculo começará vazia.</p>}
          {preview.version >= 2 && preview.version < 7 && <p>Este arquivo preserva os dados da versão original. As premissas da projeção financeira mensal começarão em branco.</p>}
          {preview.version === 7 && <p>As projeções mensais serão preservadas. A versão 7 não registrava a distância total projetada de cada contexto.</p>}
          {preview.version >= 2 && preview.version < 16 && <p>Este arquivo não registrava o repasse médio por viagem.
            Preencha esse campo em Demanda e capacidade para estimar a receita das viagens executáveis.</p>}
          {(preview.version === 2 || preview.version === 3) && <p>Este arquivo não registrava despesas variáveis por uso. Essa lista começará vazia.</p>}
          {preview.version >= 2 && preview.version < 6 && Object.keys(preview.after.inputs.offer.returnsByContext).length > 0 &&
            <p>As estimativas de retorno serão preservadas. A quantidade mensal de retornos ficará em branco porque o arquivo não incluía esse dado.</p>}
          <dl>
            {preview.version !== 1 && <><dt>Competência</dt><dd>{preview.after.competence ?? 'Não informada'}</dd>
              <dt>Despesas fixas cadastradas, incluindo as excluídas</dt><dd>{Object.values(preview.after.inputs.fixedExpensesByScenario).flat().length}</dd>
              <dt>Despesas variáveis cadastradas, incluindo as excluídas</dt><dd>{Object.values(preview.after.inputs.usageExpensesByScenario).flat().length}</dd></>}
            <dt>Perfil de manutenção</dt><dd>{INITIAL_PROFILE_REFERENCES.find(option => option.id === maintenance.profile)?.name}</dd>
            <dt>Hipótese histórica adotada</dt><dd>{maintenance.adopted ? 'Sim' : 'Não'}</dd>
            <dt>Fundamento</dt><dd>{maintenance.reason || 'Em branco'}</dd>
            <dt>Distância total (km)</dt><dd>{maintenance.kilometers || 'Em branco'}</dd>
          </dl>
          <button type="button" disabled={stale} onClick={confirm}>Confirmar importação</button>
          <button type="button" onClick={() => { setPreview(null); setMessage('Importação cancelada.'); }}>Cancelar importação</button>
        </section>
      )}
      {backup && active === backup.after && (
        <button type="button" onClick={undo}>Desfazer importação</button>
      )}
    </div>
  );
}
