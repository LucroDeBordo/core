# PROMPT — AUDITAR, NORMATIZAR E CONCLUIR A EVOLUÇÃO DO PRODUTO E DA UI

Utilize obrigatoriamente a integração **Localworker**, conforme a governança vigente, durante toda a execução.



Inspecione FTs, TO-DOs, RCFs, demais normas, protótipo e implementação. Identifique vulnerabilidades, lacunas normativas, divergências entre normas, protótipo e produto, bugs, insuficiências, omissões e inconsistências em códigos, cálculos e comportamentos. Corrija e evolua o necessário, consolidando tudo sem regressões.



**UI — essência e fidelidade:** identifique e normatize como regras permanentes os princípios estruturais, visuais e comportamentais do protótipo — seu modus operandi de implementação, diagramação e estilização, agnóstico ao produto, que preserva integridade, independência entre telas, funcionalidade, eficiência e fluidez. A UI do produto DEVE refletir integralmente o protótipo, sem omissões, degradações ou descaracterizações, admitindo aprimoramentos pertinentes que preservem sua essência e coerência global. Garanta correspondência entre telas, núcleo, componentes, assets, estados, interações, ícones, animações, transições, efeitos, temas e responsividade.



**Autenticação:** implemente a possibilidade de exigir login e utilizar as respectivas telas como recurso opcional e centralizadamente configurável. Por padrão, DEVE estar implementada, mas desativada, mantendo o acesso sem login. Sua ativação DEVE ser simples, direta e rastreável; tokens e credenciais somente DEVEM ser exigidos quando habilitada.



**Persistência e gestão de cálculos — alteração restrita à norma e ao protótipo:** avalie e normatize a persistência automática do cálculo em edição, vinculada à identidade autenticada, permitindo retomá-lo ao reabrir o aplicativo, sem exposição ou compartilhamento de dados entre contas. Avalie também a gestão explícita de cálculos, contemplando identificação e nomeação, salvamento como arquivo baixável com o nome escolhido, abertura/importação por upload e uma biblioteca local de cálculos nomeados, com quantidade limitada, mas adequada, armazenada no `localStorage` ou mecanismo equivalente. Caso adotados, os dois mecanismos — arquivos e biblioteca local — DEVEM possuir ações de abrir/salvar claramente distintas e telas apropriadas para seleção, abertura, nomeação e salvamento. Considere isolamento por usuário, limites, integridade e recuperação dos dados. **Para esses recursos, normatize e ajuste somente o protótipo, mantendo intacta a implementação funcional do produto.**



Conclua auditorias, normatizações, correções, implementações e validações autorizadas. O produto **DEVE evoluir, nunca regredir**, preservando capacidades e contratos válidos. Diante de ambiguidades ou decisões materiais não determináveis pela inspeção, consulte explicitamente o DEV.



Mantenha a árvore Git limpa, com commits rastreáveis e `push` contínuo após incrementos seguros e validados. Ao término, publique no **GitHub Pages** o produto com a nova UI integrada e funcional, verificando publicação, recursos, responsividade e funcionamento efetivo. NÃO declare conclusão, validação ou publicação sem comprovação.