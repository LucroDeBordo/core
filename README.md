# Planejador UberX

Aplicativo web em desenvolvimento para planejar custos, receitas e metas do motorista. A interface atual exibe a estrutura inicial. As frentes de implementação e os critérios de aceite estão no [resumo de andamento](handoff.md), no [TODO](TODO.ia.md) e no [RCF](RCF.md).

O [guia de ferramentas e gestão](docs/ux/ferramentas.md) explica reservas, hipóteses de tributação, consulta opcional ao Banco Central e critérios do relatório. A simulação gerencial usa um arquivo próprio. O cálculo principal continua em JSON v16. A tela Sobre reúne autoria e licenças.

O [estudo de interface responsiva](docs/ux/README.md) reúne o protótipo local, os mockups e exemplos A4 com dados fictícios. A proposta está em avaliação e fica fora do site publicado.

Com a versão de Node indicada em `.node-version`, execute `npm ci` e `npm run dev` para abrir o servidor de desenvolvimento. Use `npm run check`, `npm run lint` e `npm test` para verificar o projeto. O comando `npm run build` gera o site estático em `dist/`.

Com as dependências instaladas, execute `npm run dev-live` e abra `http://127.0.0.1:4000/`. O servidor recarrega a página quando os arquivos mudam. Se o terminal usar Node 22, o comando obtém a versão de `.node-version` pelo npm e a usa apenas para o servidor. A primeira obtenção exige rede. As seguintes aproveitam o cache npm do projeto. Use Ctrl+C para encerrar e liberar a porta. `npm run clean` limpa a saída gerada em `dist/`.

Para publicar a revisão de `main`, use `npm run publish` em uma árvore limpa e sincronizada, com a CLI `gh` autenticada no repositório. O comando acompanha a execução do workflow até o resultado da verificação pública. O runner instala o Node fixado, executa os testes e empacota exclusivamente `dist/` para o GitHub Pages.

Autoria de [JeanCarloEM](https://www.jeancarloem.com). [Repositório do projeto](https://github.com/jcempro/uber) · [Licença MPL-2.0](https://www.mozilla.org/MPL/2.0/).
