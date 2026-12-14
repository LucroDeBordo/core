/** MPL-2.0 · FT-012 · Renderização comum de ícones. */
import { resolveIcon, type IconId } from '../assets/icons';

export function Icon({ id, label }: { id: IconId; label?: string }) {
  return <span className="action-icon" aria-hidden={label ? undefined : true}
    role={label ? 'img' : undefined} aria-label={label}>{resolveIcon(id)}</span>;
}
