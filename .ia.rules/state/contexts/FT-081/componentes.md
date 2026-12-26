# Escolhas para os formulários · FT-081 · 26/12/2026

O ponto de entrada em src/main.tsx monta o DOM pelo planejador. A presença de React no manifesto não garante um provedor React na tela. Manter os campos nativos, os tokens dos dois temas e o catálogo SVG compilado. A busca FIPE é a lacuna real. Comparar no [protótipo em código](../../../../docs/ux/README.md) a seleção nativa por digitação e a composição de combobox pesquisável com Zag. A primeira só serve se busca, homônimos e acessibilidade passarem. A segunda exige adaptador suportado e ganho comprovado. Não instalar um sistema inteiro para esse controle.

## Evidência de manutenção e custo

Consulta ao [registro npm](https://registry.npmjs.org/) por pacote, campo dist-tags.latest, versão, licença, time e dependencies. Datas das três últimas publicações estáveis em ordem decrescente, ano 2026 salvo indicação. D+T conta nomes diretos e nomes adicionais na segunda camada de dependências de runtime, consultando latest de cada direta. Exclui pares e desenvolvimento. É uma amostra de acoplamento, não resolução do lock, auditoria de vulnerabilidades ou tamanho transferido. Uma publicação frequente é sinal de atividade. A qualidade depende também de suporte declarado, documentação de interação, estabilidade de API e testes locais.

| Opção e fonte | Pacote e licença | Publicações | D+T | Decisão por função |
| --- | --- | --- | --- | --- |
| [Web Awesome](https://webawesome.com/docs/components/combobox) | @awesome.me/webawesome 3.16.0 MIT no pacote livre | 09/12, 17/11, 24/09 | 15+10 | Web Components, formulários, temas e ícones com documentação e exemplos. Combobox e File Input constam como Pro. Sem licença para esses itens. Lit, Shadow DOM e eventos exigiriam testes de foco e tema. |
| [Spectrum 2](https://react-spectrum.adobe.com/ComboBox) | @react-spectrum/s2 1.9.0 Apache-2.0 | 02/12, 15/10, 09/10 | 7+6 | Muito completo em validação, listas, seleção, arquivos e internacionalização. Identidade visual e provedor adicionais para um único campo. |
| [React Aria](https://react-aria.adobe.com/ComboBox) | react-aria-components 1.23.0 Apache-2.0 | 02/12, 09/10, 08/10 | 8+3 | Preferir na variante TSX com árvore React já montada. Composição sem tema obrigatório, erro, teclado, toque e anúncio documentados. Evitar duas árvores de foco. |
| [Material 3](https://github.com/material-components/material-web) | @material/web 2.5.0 Apache-2.0 | 15/07, 27/10/25, 21/08/25 | 3+3 | Tokens e campos maduros. O projeto Web declara manutenção à espera de mantenedores. Não vincular o novo fluxo a esse ciclo. |
| [Tailwind Plus](https://tailwindcss.com/blog/tailwind-plus) | antigo Tailwind UI, comercial | catálogo, sem série npm equivalente | — | Blocos e exemplos de formulário. A compra e a redistribuição de fonte não foram comprovadas. A [licença](https://tailwindcss.com/plus/license) exigiu login. Não copiar. |
| [daisyUI](https://daisyui.com/docs/intro/) | daisyui 5.8.3 MIT | 26/11, 20/11, 15/11 | 0+0 | Classes de componentes e temas sobre Tailwind CSS. Cobertura visual ampla, mas a seleção assíncrona e a semântica continuam a cargo da aplicação. Adicionaria outro sistema de estilos. |
| [Zag](https://www.zagjs.com/components/combobox) | @zag-js/combobox 1.49.5 MIT | 18/12, 17/12, 15/12 | 10+3 | Máquina de estados headless, documenta lista, seleção e eventos. Permite manter tokens e CSS. Avaliar só esse comportamento, incluindo custo de conexão, Floating UI, desmontagem e adaptação ao DOM. |
| [Shoelace](https://github.com/shoelace-style/shoelace/issues/2545) | @shoelace-style/shoelace 2.20.1 MIT | 11/03/25, 03/02/25, 11/12/24 | 8+5 | Biblioteca madura mas arquivada, sem desenvolvimento ativo. O mantenedor indica Web Awesome. |
| [Base UI](https://base-ui.com/react/components/combobox) | @base-ui/react 1.10.0 MIT | 18/12, 09/10, 04/09 | 5+2 | Alternativa componível em React, documentação distingue valor livre de seleção. Menos diretas, mas a montagem React e a camada de posicionamento precisam de medição. |
| [Fluent](https://github.com/microsoft/fluentui) como último recurso | @fluentui/react-components 9.75.3 MIT | 24/11, 10/11, 02/11 | 62+17 | Suite React madura, campos e temas coerentes, custo de provedor, Griffel e adaptação visual. Seleção existente de glifos não justifica adotar a suite. |

## Ícones

| Família | Pacote, versão, licença | Publicações | D+T | Parecer |
| --- | --- | --- | --- | --- |
| [Lucide](https://lucide.dev/license) | lucide-react 1.96.0 ISC, observar herança MIT | 23/12, 22/12, 17/12 | 0+0 | Traço consistente com o catálogo atual. Conservar versão travada e símbolos usados. |
| [Font Awesome Free](https://fontawesome.com/license/free) | @fortawesome/free-solid-svg-icons 7.3.1 CC BY 4.0 e MIT | 15/07, 25/06, 10/02 | 1+0 | Glifos sólidos seletivos com atribuição. Sem autorização Pro. |
| [Tabler](https://github.com/tabler/tabler-icons/tree/main/packages/icons-react) | @tabler/icons-react 3.62.0 MIT | 24/12, 21/12, 18/12 | 1+0 | ESM e tipos documentados, alternativa de linha ativa com sobreposição ao Lucide. |
| [Phosphor](https://github.com/phosphor-icons/react) | @phosphor-icons/react 2.1.10 MIT | 22/05/25, 22/05/25, 16/05/25 | 0+0 | Vários pesos e imports individuais. Menor atividade recente nesse pacote e mais variantes para manter. |
| [Heroicons](https://github.com/tailwindlabs/heroicons) | @heroicons/react 2.2.0 MIT | 18/11/24, 10/07/24, 17/06/24 | 0+0 | Contorno e sólidos estáveis por tamanho. Intervalo prolongado sem versão, sem lacuna visual demonstrada. |
| [Bootstrap Icons](https://github.com/twbs/icons) | bootstrap-icons 1.13.2 MIT | 08/10, 09/05/25, 09/05/25 | 0+0 | SVG individual maduro. Conferir proveniência da cópia Iconify. Evitar a fonte completa. |

Conservar licenças e avisos aplicáveis em uso comercial e redistribuição, inclusive NOTICE quando exigido e atribuição de glifos. A licença de código não concede direitos sobre marcas. Os pacotes React de ícones avaliados declaram sideEffects false. Usar importação estática por nome ou SVG selecionado no build, sem resolução dinâmica do catálogo completo. Comparar o manifesto e os avisos finais. Ícone decorativo fica fora da árvore acessível. Comando conserva nome e contexto.

## Prova exigida antes de adotar

1. Preservar HTML, CSS e Valibot onde já há validação do domínio. Delegar ao navegador label, fieldset, legend, input, select, upload e validação de presença. Preservar decimais pt-BR e precisão do motor. Associar ajuda e erro, destacar o primeiro erro sem apagar os outros campos. Aceitar o arquivo só depois da validação completa.
2. Confrontar [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) e [APG](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) em teclado, leitor, toque, zoom, 320 px, temas, erros e recuperação. Testar composição de texto, homônimos, seleção obrigatória e retorno a Manual. Um datalist com texto livre sozinho não confirma um código FIPE.
3. Comparar mesmas entradas e saída de produção com a [base](master.md). Repetir com caches frio e quente, CPU limitada, 2G e 3G. Medir bytes minificados e gzip, requisições, tempo até uso, latência de busca e memória após abrir e fechar. Conferir foco, estilos, tema, carregamento tardio, falha e descarte. Rejeitar regressão no fluxo total, inclusive por dividir chunks.
4. Manter Vite e o protótipo local, que já executam os fluxos e permitem conferir persistência e impressão. Figma facilitaria revisão visual, mas duplicaria interações e montagem. Preact exigiria verificar compatibilidade dos componentes. Next.js adicionaria convenções de aplicação sem necessidade de servidor no Pages. Priorizar Web em Android, iOS, Linux e Windows. Sem evidência de ganho para empacotar ou manter telas nativas. A distribuição nativa do motor é independente.

Nenhuma dependência nova ou superioridade de desempenho presumida. Antes de selecionar uma variante, conferir grafo resolvido, integridade, avisos de segurança, changelog e licenças por arquivo. Registrar versão e aprovação da prévia antes da produção.
