# Dízimo e oferta ou pacto · FT-042

Complemento do §8.2 e do planejamento mensal. A oferta aqui é uma contribuição voluntária distinta da proposta de corrida. Escopo da FT-043 limitado ao protótipo.

- O dízimo DEVE iniciar ligado, com taxa invariável de 10% sobre B, o recebimento líquido do motorista após retenções da plataforma e antes de despesas, tributos e contribuições, mesmo no prejuízo. Desligado vale zero. Identificar previsão e realização separadamente. [bf6d442]

- Por contexto, a oferta/pacto DEVE começar desligada e permitir ativação independente em R$ mensais ou percentual de B, mutuamente exclusivos, positivos, até duas casas e até 100% na modalidade percentual. Mostrar a base, o valor e a incidência separada, sem alterar o dízimo. Preservar a escolha em arquivo versionado, rejeitar vínculos inválidos e ler arquivos antigos sem presumir oferta. [bf6d442]

- A projeção DEVE usar oferta A + pB, com A fixo ou p proporcional e ambos zero quando desligada. Para q de dízimo e τ de imposto simulado, G = 1 − q − τ − p. Lucro líquido = GB − C_oper − A. Repasse para alvo M = (C_oper + A + M) ÷ G se G positivo. Com G ≤ 0 sinalizar indisponibilidade dos mínimos, mantendo o resultado assinado. Separar contribuições de custos operacionais, somar uma vez, arredondar só na apresentação e recalcular margem, saldo, comparação e relatório. [bf6d442]

- A despesa por km DEVE conservar a quantidade manual por perfil salvo vínculo explícito aos km totais de cada jornada. Nesse modo substituir a quantidade, sem acumular duas reservas. Comparar a mesma tarifa e os mesmos fixos em cada alternativa mensal. [bf6d442]

## Simulações comparáveis · FT-044 / FT-045

- Em Jornadas, a edição de contribuições DEVE iniciar no contexto atual, identificar perfil e alcance, permitir expansão explícita à mesma meta ou a todas as metas das jornadas já preenchidas daquele perfil, comparar antes e depois e aplicar apenas dízimo e oferta de uma vez. Preservar dados por cancelamento, identificar a taxa ou o valor fixo e sinalizar resultados desatualizados até confirmação do cálculo. [PENDENTE-CODIGO]

- O estudo DEVE manter a exatidão da projeção na prévia das contribuições, preservar o progresso cancelável, evitar espera artificial proporcional ao tamanho da grade e reutilizar resultados apenas enquanto válidos. Validar a equivalência entre projeções isoladas e em conjunto após editar dados, mudar o perfil e reabrir o arquivo. [PENDENTE-CODIGO]
