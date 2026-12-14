/** MPL-2.0 · FT-012 · RCF §3. */
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { resolveIcon, type IconId } from '../assets/icons';
import { Icon } from './Icon';

it('resolve as quatro identidades estáticas e expõe somente o nome acessível solicitado', () => {
  for (const id of ['lucide:download', 'iconify:bi:upload', 'fontawesome:solid:floppy-disk', 'fluent:regular:document-add-24'] as const) {
    const html = renderToStaticMarkup(<Icon id={id} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/<(svg|img)\b/u);
  }
  expect(renderToStaticMarkup(<Icon id="lucide:download" label="Baixar" />)).toContain('role="img" aria-label="Baixar"');
  for (const id of ['download', 'iconify:upload', '__proto__', 'lucide:ausente']) {
    expect(() => resolveIcon(id as IconId)).toThrow('Ícone sem registro');
  }
});
