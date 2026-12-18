\# PROMPT — ATUALIZAR PARÂMETROS, GESTÃO DE CENÁRIOS E CACHE DO SALÁRIO MÍNIMO\
\
Inspecione e atualize a normatização do produto e implemente as alterações correspondentes na prototipação da UI, mantendo coerência entre regras, cálculos, persistência e apresentação:\
\
1\. \*\*Padrões de cálculo:\*\* definir como padrões de horas diárias (\`h/d\`) as opções \*\*4, 6, 8 e 10\*\*; e como metas de lucro líquido efetivo, em relação ao salário mínimo, \*\*15%, 100% e 200%\*\*. A UI DEVE apresentar também a equivalência em salários mínimos, de forma ultrassucinta e intuitiva (ex.: \`0,15S\`, \`1S\`, \`2S\`), facilitando a compreensão dos valores no seletor.\
\
2\. \*\*Gerenciamento de cenários:\*\* permitir ao usuário incluir, remover e alterar os cenários e parâmetros padronizados acima, garantindo obrigatoriamente a permanência de pelo menos um cenário válido. Disponibilizar painel de gerenciamento adequado e integrado à UX. A calculadora, os relatórios e os demais recursos dependentes DEVEM utilizar dinamicamente os cenários configurados. Estes DEVEM integrar o arquivo de dados, preservando-se nas operações de exportação, importação e restauração.\
\
3\. \*\*Consulta e cache do salário mínimo:\*\* ao carregar a página, verificar primeiro a existência e a validade do cache do salário mínimo. Se inexistente ou expirado, consultar a API correspondente em segundo plano, sem bloquear a interface, apresentando indicador discreto de carregamento/progresso. O resultado DEVE ser armazenado em cache por até \*\*30 dias\*\*, utilizando \`localStorage\` ou mecanismo equivalente ou superior. Enquanto o cache estiver válido, NÃO realizar nova consulta desnecessária à API.

4\. Aplique também ao relatório do aplicativo a estratégia de duas colunas utilizada no protótipo. Verifique se é possível acomodar todo o conteúdo em uma única página A4, sem prejudicar a legibilidade ou suprimir informações relevantes.
\
As alterações DEVEM ser aplicadas conjuntamente à normatização, aos cálculos, à persistência dos dados e à prototipação, preservando compatibilidade, integridade e sincronização entre todos esses componentes.