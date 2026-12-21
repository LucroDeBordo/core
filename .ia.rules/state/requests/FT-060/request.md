Para o projeto de Uber (lucrodeborda)... Utilize obrigatoriamente a integração `localworker`. Execute na seguinte ordem, sem antecipar etapas: **1. Normatização no RCF → 2. Atualização e validação do protótipo UI/UX → 3. Implementação no produto.**

**1. RCF:** Inspecione as normas existentes e consolide os requisitos abaixo no RCF adequado, preservando sua arquitetura, terminologia, precedências e rastreabilidade.

**2. Protótipo:** Atualize o protótipo do wizard, priorizando UX intuitiva, progressiva, elegante e aderente à identidade visual do produto. Valide os fluxos antes de implementá-los.

**3. Produto:** Aplique o protótipo validado, respeitando o RCF e reaproveitando os componentes, painéis, editores e templates nativos, sem duplicações ou regressões.

**Requisitos funcionais do wizard:**

- Organizar a criação em etapas: (a) premissas, aproveitando as múltiplas formas de origem já disponíveis; (b) identificação do veículo, tipo/modelo, combustível ou energia, valor FIPE, preço do combustível/energia e rendimento; (c) custos fixos, variáveis, recorrentes e de manutenção.
- Inferir e pré-calcular determinística e inteligentemente valores e configurações a partir dos dados fornecidos, reduzindo o esforço do usuário, mas sem confundir inferência com ausência de dados. Toda configuração, inclusive inferida, DEVE permanecer identificável e editável durante o wizard e posteriormente.
- Pré-configurar custos essenciais e realistas, como combustível/energia, pneus, óleo, seguro, IPVA, licenciamento e manutenção, conforme aplicabilidade. O usuário PODE adicionar, remover e editar custos opcionais, mas NÃO PODE remover ou zerar obrigações efetivamente aplicáveis e indispensáveis à legitimidade do cálculo.
- Distinguir custos universais, condicionais e opcionais, considerando também veículos elétricos e híbridos. Não impor despesas incompatíveis com o veículo nem permitir cálculos sem os dados e custos mínimos necessários à realidade prática.
- Permitir concluir o wizard somente quando todas as premissas, informações e custos essenciais estiverem definidos, diretamente ou por inferência determinística.
- Reaproveitar os componentes e templates nativos de edição, mantendo configurações avançadas ocultas por padrão, sem restringir sua disponibilidade.
- Centralizar parâmetros de obrigatoriedade, aplicabilidade, limites mínimos/máximos e regras de inferência em configuração transversal, rastreável e facilmente identificável por humanos.
- Avaliar a viabilidade de consultar automaticamente preços e custos em segundo plano, sem bloquear a entrada manual simultânea. Para consulta do valor do veículo, utilizar exclusivamente API pública e gratuita, caso exista fonte tecnicamente adequada; caso contrário, preservar a entrada manual.

Inspecione previamente arquitetura, contratos, cálculos e configurações existentes. Corrija inconsistências e valide a integridade dos dados, os fluxos do wizard, as inferências, os bloqueios, a edição posterior e a compatibilidade com cálculos preexistentes. Não introduza pressupostos, parâmetros ou restrições arbitrários nem degrade funcionalidades.