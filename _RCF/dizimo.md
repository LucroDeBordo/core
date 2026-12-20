# Dízimo e oferta ou pacto · FT-042

Complemento do §8.2 e do planejamento mensal. A oferta aqui é uma contribuição voluntária distinta da proposta de corrida. Escopo da FT-043 limitado ao protótipo.

- O dízimo DEVE iniciar ligado, com taxa invariável de 10% sobre B, o recebimento líquido do motorista após retenções da plataforma e antes de despesas, tributos e contribuições, mesmo no prejuízo. Desligado vale zero. Identificar previsão e realização separadamente. [PENDENTE-CODIGO]

- Por contexto, a oferta/pacto DEVE começar desligada e permitir ativação independente em R$ mensais ou percentual de B, mutuamente exclusivos, positivos, até duas casas e até 100% na modalidade percentual. Mostrar a base, o valor e a incidência separada, sem alterar o dízimo. Preservar a escolha em arquivo versionado, rejeitar vínculos inválidos e ler arquivos antigos sem presumir oferta. [PENDENTE-CODIGO]

- A projeção DEVE usar oferta A + pB, com A fixo ou p proporcional e ambos zero quando desligada. Para q de dízimo e τ de imposto simulado, G = 1 − q − τ − p. Lucro líquido = GB − C_oper − A. Repasse para alvo M = (C_oper + A + M) ÷ G se G positivo. Com G ≤ 0 sinalizar indisponibilidade dos mínimos, mantendo o resultado assinado. Separar contribuições de custos operacionais, somar uma vez, arredondar só na apresentação e recalcular margem, saldo, comparação e relatório. [PENDENTE-CODIGO]

- A despesa por km DEVE conservar a quantidade manual por perfil salvo vínculo explícito aos km totais de cada jornada. Nesse modo substituir a quantidade, sem acumular duas reservas. Comparar a mesma tarifa e os mesmos fixos em cada alternativa mensal. [PENDENTE-CODIGO]
