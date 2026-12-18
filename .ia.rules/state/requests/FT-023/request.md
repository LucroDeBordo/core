Continue e somente depois...



# PROMPT — NORMATIZAR E IMPLEMENTAR IDENTIDADE VISUAL E AUTENTICAÇÃO

Inspecione a arquitetura e a prototipação existentes, normatize e implemente, conforme a viabilidade técnica e a governança:

1. **Identidade visual:** centralize a paleta de cores e todas as suas derivações em uma única fonte configurável e rastreável, permitindo substituir integralmente a identidade cromática do produto, incluindo derivações semanticamente coerentes para os temas claro e escuro. Caso o protótipo já contenha uma pré-implementação reutilizável, consolide-a e aproveite-a para reduzir reimplementações futuras.
2. **Autenticação e experiência inicial:** avalie a viabilidade de exigir autenticação para acessar qualquer funcionalidade, criando uma tela inicial (*home/login*) bonita, profissional, objetiva e intuitiva, com identificação do usuário autenticado no menu. O propósito NÃO é implementar gerenciamento próprio de usuários, mas controlar o acesso e permitir futura gestão individualizada de utilização e cálculos em massa.
3. **Viabilidade e implementação:** considerando que o aplicativo é integralmente client-side, investigue a possibilidade de autenticação e identificação segura por provedores consolidados (Google, Microsoft, Apple e equivalentes), mediante fluxos e APIs compatíveis. Priorize bibliotecas open-source mantidas, seguras e maduras que exijam apenas integração/adaptação ao produto, sem reinventar mecanismos existentes. Se houver solução tecnicamente viável, normatize e implemente-a, incluindo a identificação do usuário e mecanismos apropriados de persistência e controle via `localStorage`, cookies ou alternativa superior. Preserve a segurança das credenciais e dos dados de autenticação. **Se a autenticação client-side não for tecnicamente viável ou segura no contexto real do projeto, não improvise mecanismos frágeis: desconsidere sua implementação e registre objetivamente a limitação.**

Mantenha coerência entre normatização, prototipação e implementação, sem presumir capacidades, introduzir dependências injustificadas ou comprometer a arquitetura existente.