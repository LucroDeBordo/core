# Identidade e limites do acesso federado

[RCF](../RCF.md) §§1, 2 e 10 · [FT-023](../.ia.rules/state/requests/FT-023/request.md) e [escopo da FT-024](../.ia.rules/state/requests/FT-023/adendo-01.md) · 18/12/2026. A etapa cobre norma e demonstração isolada em docs/ux.

## Identidade

1. Uma única fonte de configuração DEVE definir as cores de marca, neutros, estados, gráficos, arte e impressão. Dela derivar os papéis de fundo, superfície, texto, borda, ação, texto sobre ação, seleção, foco, ganho, perda e aviso nos dois temas. O componente consome o papel. Substituir a marca não requer editar cada tela. Incluir SVG e estilos compartilhados na verificação. Arquivos gerados são derivados rastreáveis. [PENDENTE-CODIGO]

2. A revisão DEVE conferir os temas claro e escuro, a entrada, os menus, os editores, o relatório e as ferramentas, com texto e símbolos além de cor para os estados. Aplicar [WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) com contraste mínimo de 4,5 para 1 em texto comum e 3 para 1 em texto grande e nos [elementos visuais necessários à identificação dos controles](https://www.w3.org/TR/WCAG22/#non-text-contrast). O papel mantém fundo claro e contraste próprio. [PENDENTE-CODIGO]

## Decisão de arquitetura

O [build](../vite.config.mts) entrega arquivos estáticos pelo [workflow do Pages](../.github/workflows/pages.yml). A [persistência](../src/calculation-storage.ts) usa o navegador. O cálculo e o intercâmbio JSON executam localmente. A inspeção não encontrou API privada de cálculo, serviço de sessão, configuração de cliente OIDC ou ponto confiável para verificar cotas. O [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hospeda conteúdo estático. Mesmo uma entrada protegida no servidor de distribuição não controla cópias locais após a entrega.

3. A aplicação NÃO DEVE tratar a identificação no navegador como autorização para executar localmente ou como medição confiável por pessoa. Nesta arquitetura, dispensar a integração real. A demonstração DEVE identificar o perfil como fictício, sem pedir senha, emitir tokens, bloquear rotas ou gravar estado de autenticação. Uma preferência visual não autentica ninguém. [PENDENTE-CODIGO]

| Alternativa avaliada | Possibilidade e condição |
| --- | --- |
| [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) | Permite obter um ID token no navegador. Um serviço que conceda acesso precisa validar assinatura, emissor, destinatário e validade antes de associar a identidade. |
| [Microsoft Entra e MSAL Browser](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/about-msal-browser) · [MIT](https://github.com/AzureAD/microsoft-authentication-library-for-js) | Cliente público de página única com código de autorização e PKCE. Requer registro de aplicativo e retorno autorizado. O [cache em memória](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/caching) limita a persistência, sem tornar o cálculo local protegido. |
| [Sign in with Apple](https://developer.apple.com/documentation/SigninwithAppleRESTAPI/Generate-and-validate-tokens?changes=_7) | A troca do código exige um segredo assinado com chave privada. Essa chave não pode ser distribuída no JavaScript. |
| [oidc-client-ts](https://github.com/authts/oidc-client-ts) · Apache 2.0 · [versões](https://github.com/authts/oidc-client-ts/releases) | Candidato para provedor OIDC compatível com cliente público. Validar suporte a PKCE, registro de redirecionamento, CORS e manutenção na data de adoção. Não oferece uma autoridade externa sobre operações locais. |

4. Uma futura exigência de acesso ou cota DEVE começar por decisão explícita de mudar a arquitetura. Executar a operação protegida em serviço confiável, verificar permissão, titularidade e limites a cada requisição e impedir acesso por rotas alternativas. Para cargas em lote, conferir também criação, consulta, cancelamento e download de cada tarefa. Negar por padrão. Ver [OWASP, autorização](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#validate-the-permissions-on-every-request). [PENDENTE-CODIGO]

5. Se essa mudança for aprovada, o serviço DEVE usar biblioteca mantida, fluxo de código com PKCE S256, retorno HTTPS previamente registrado e proteção contra troca de transação e repetição. Validar a identidade e separar ID token de autorização para APIs. Vincular dados pelo par emissor e sujeito conforme [OIDC Core](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability). Exibir nome e saída no menu apenas com sessão válida. Não transferir o acervo local para uma conta sem confirmação. Ver [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html). [PENDENTE-CODIGO]

6. Segredos e chaves privadas DEVEM ficar fora do cliente. Para uma futura sessão mediada pelo servidor, preferir identificador opaco em cookie Secure e HttpOnly, escopo mínimo, SameSite compatível com o retorno, defesa contra CSRF, expiração e invalidação no servidor ao sair. Nunca guardar tokens ou prova de acesso em localStorage, arquivo do cálculo, URL de diagnóstico ou log. Ver [OWASP, armazenamento](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#storage-apis). [PENDENTE-CODIGO]
