# Planejador UberX

O [Planejador UberX](https://uber.jcem.pro/) compara receitas, custos e metas do motorista. A tela inicial mostra um exemplo fictício. Use **Novo** para informar seus dados e **Calcular** para atualizar o relatório. As frentes de implementação e os critérios de aceite estão no [resumo de andamento](handoff.md), no [TODO](TODO.ia.md) e no [RCF](RCF.md).

O [guia de ferramentas e gestão](docs/ux/ferramentas.md) explica reservas, hipóteses de tributação, consulta do salário mínimo ao Banco Central e critérios do relatório. A simulação gerencial usa um arquivo próprio. O JSON do cálculo inclui a grade de cenários e os dados v16. Arquivos anteriores continuam aceitos. A tela Sobre reúne autoria e licenças.

O [estudo de interface responsiva](docs/ux/README.md) reúne o protótipo local, os mockups e exemplos A4 com dados fictícios. O app compartilha a interface e o motor. A retomada automática por perfil e a biblioteca nomeada ficam só no estudo. Para recuperar entradas no app, use **Salvar** ou **Editar dados → Cálculos salvos**.

## Acesso e privacidade

O acesso livre exige o aceite essencial por navegador e revisão. Retire-o em **Menu → Retirar aceite**. O planejador não envia orçamentos nem registra estatísticas. A consulta à série 1619 do Banco Central usa cache local por até 30 dias na mesma competência. O navegador e a hospedagem processam dados de conexão. Em perfil compartilhado, os cálculos locais ficam acessíveis a quem usar esse perfil.

O [controle central](src/config/acesso.ts) entrega `exigirLogin: false`. Para exigir identificação, registre a origem HTTPS isolada no Firebase Authentication, habilite o Google, informe a configuração pública Web do projeto em `firebase`, confira `origem` e altere a opção para `true`. Recompile e teste com o projeto autorizado. Sem configuração válida a entrada permanece bloqueada. Não insira segredos. O SDK controla a sessão da aba e, mediante escolha explícita, a permanência por até 30 dias. Consulte o [contrato de integração](_RCF/evolucao.md).

## Desenvolvimento e publicação

A paleta está em [identidade.css](src/ui/identidade.css). Após alterar cores, ilustração ou estilos, execute `node docs/ux/gerar.mjs` para sincronizar os derivados e o estudo. O build de produção só usa a fonte do produto. Veja a [auditoria e os ensaios](docs/ux/validacao.md#ft-036--integração).

Com a versão de Node indicada em `.node-version`, execute `npm ci` e `npm run dev` para abrir o servidor de desenvolvimento. Use `npm run check`, `npm run lint` e `npm test` para verificar o projeto. O comando `npm run build` gera o site estático em `dist/`.

Com as dependências instaladas, execute `npm run dev-live` e abra `http://127.0.0.1:4000/`. O servidor recarrega a página quando os arquivos mudam. Se o terminal usar Node 22, o comando obtém a versão de `.node-version` pelo npm e a usa apenas para o servidor. A primeira obtenção exige rede. As seguintes aproveitam o cache npm do projeto. Use Ctrl+C para encerrar e liberar a porta. `npm run clean` limpa a saída gerada em `dist/`.

Para uma versão estável, ajuste o manifesto, o lockfile e `scripts/notas.json` (tag anterior e notas). Valide em `dev` com `npm run release -- 0.1.14 --dry-run` e `node scripts/pacote-site.cjs local` após `npm run app:verify`. Substitua 0.1.14 pela versão pretendida. O comando herdado sem dry-run destina-se ao pacote do construtor da governança. **Para entregar o site**, use a extensão `npm run release:site -- 0.1.14`. Ela usa o preflight, o gatilho, os hooks, a documentação, o ZIP e a finalização oficiais. O workflow publica o pacote estático e o arquivo documental da revisão, confere seus hashes e permite a convergência de dev e main. Use `--resume` com o mesmo gatilho após verificar o resultado remoto. O pacote do site não é um atualizador de governança.

Para publicar a revisão de `main`, use `npm run publish` em uma árvore limpa e sincronizada, com a CLI `gh` autenticada no repositório. O comando acompanha a execução do workflow até o resultado da verificação pública. O runner instala o Node fixado, executa os testes e empacota exclusivamente `dist/` para o GitHub Pages.

Autoria de [JeanCarloEM](https://www.jeancarloem.com). [Repositório do projeto](https://github.com/jcempro/uber) · [Licença MPL-2.0](https://www.mozilla.org/MPL/2.0/).

### Busca e compartilhamento

O HTML de entrada contém os metadados de busca, a URL canônica e os dados estruturados da aplicação. O [Open Graph](https://ogp.me/) oferece 1200 × 630 e, como alternativa, 1080 × 1080. O cartão amplo usa 1200 × 600. A plataforma decide qual prévia exibir. Para regenerar a arte e o ícone após mudanças na identidade, execute `node scripts/cartoes.mjs` com Chrome, Playwright e Segoe UI e confira o resultado antes de versionar. A publicação usa as imagens estáticas já revisadas.
