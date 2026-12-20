/**
 * @license MPL-2.0
 * Origem: repositório github.com/LucroDeBordo/core.
 * @author JeanCarloEM <jeancarlo@jeancarloem.com>
 * @see {@link https://www.mozilla.org/MPL/2.0/}
 * @see RCF§2, RCF§10
 */

import { About, openAbout } from './About';
import type { JSX, ReactNode } from 'react';
import iconLicenses from '../assets/icon-licenses.txt?no-inline';

/**
 * Shell global reutilizável com cabeçalho, toolbar e rodapé.
 * Mantém o conteúdo do módulo dentro do landmark principal.
 * @param children — conteúdo recebido por propriedade imutável.
 * @returns Estrutura comum para qualquer módulo, inclusive conteúdo único ou vazio.
 */
export function AppShell({ children, actions }: Readonly<{ children: ReactNode; actions?: ReactNode }>): JSX.Element {
  return (
    <>
      <header>
        <h2>Lucro de Bordo</h2>
      </header>
      <nav role="toolbar" aria-label="Ferramentas globais">
        <a href="#conteudo">Planejamento</a>
        {actions}
        <button className="about-link" type="button" aria-haspopup="dialog" onClick={openAbout}>Sobre</button>
      </nav>
      <main id="conteudo" tabIndex={-1}>
        {children}
      </main>
      <About />
      <footer><a href="https://www.jeancarloem.com" target="_blank" rel="noreferrer">JeanCarloEM</a> · <button className="about-link" type="button" onClick={openAbout}>Sobre</button> · <a href={iconLicenses} target="_blank" rel="noreferrer">Licenças dos ícones</a></footer>
    </>
  );
}
