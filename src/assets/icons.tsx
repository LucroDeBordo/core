/** MPL-2.0 · FT-012 · Catálogo estático do RCF §3. */
import Download from 'lucide-react/icons/download';
import upload from '@iconify-icons/bi/upload';
import { faFloppyDisk } from '@fortawesome/free-solid-svg-icons/faFloppyDisk';
import documentAdd from '@fluentui/svg-icons/icons/document_add_24_regular.svg?url';

const [width, height, , , paths] = faFloppyDisk.icon;
const icons = {
  'lucide:download': <Download />,
  'iconify:bi:upload': <svg viewBox={`0 0 ${upload.width} ${upload.height}`} focusable="false"
    dangerouslySetInnerHTML={{ __html: upload.body }} />,
  'fontawesome:solid:floppy-disk': <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" focusable="false">
    {(Array.isArray(paths) ? paths : [paths]).map(path => <path key={path} d={path} />)}
  </svg>,
  'fluent:regular:document-add-24': <img src={documentAdd} alt="" />,
} as const;

export type IconId = keyof typeof icons;
export function resolveIcon(id: IconId) {
  if (!Object.hasOwn(icons, id)) throw new Error('Ícone sem registro no catálogo: ' + id);
  return icons[id];
}
