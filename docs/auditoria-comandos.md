# Auditoria dos comandos do Lucro de Bordo

132 entradas do package.json no início da auditoria da governança 0.1.16, com 54 execuções diretas do runtime. Foi acrescentada a entrada app:verify, totalizando 133. O cabeçalho original agents-governance@0.1.14-rc5 vinha da identidade npm do manifesto raiz. O consumidor usa o nome `@lucrodebordo/core` e foi marcado privado no npm. O destino público é Pages.

| Comando | Destino ou contrato | Evidência e aplicabilidade |
| --- | --- | --- |
| `build` | app:build | Verificação direta: HTML, JS e CSS conferidos no manifesto. |
| `clean` | scripts/clean-dist.mjs | Verificação direta: dist removido, handoff.md preservado e build repetido. |
| `check` | app:typecheck | Verificação direta: tsc sem emissão. |
| `lint` | app:lint | Verificação direta: ESLint do produto. |
| `prepare` | agent:setup | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `release` | shared:lifecycle:release | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `publish` | shared:lifecycle:publish | Reproduzido PUBLISH_NAO_APLICAVEL antes do hook. Execução remota registrada na FT-009. |
| `update:agents` | shared:update:agents | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `dev-live` | scripts/dev-live.mjs → shared:dev-live | PowerShell com Node 22.21.0 iniciou o servidor com Node 24.22.1 do cache npm. HTTP 200 e conteúdo conferido em /, /main.tsx e /@vite/client. Com o cache aquecido e a rede desativada no npm, uma segunda instância informou a porta ocupada e retornou 1. |
| `release:trigger` | agent:release:trigger | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `release:publish` | agent:release:publish | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `test` | app:test | Verificação direta: 826 testes em 109 arquivos. |
| `shared:update:agents` | Comando inline de atualização | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `shared:lifecycle:release` | .ia.rules/core/runtime/scripts/to-ia.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `shared:lifecycle:publish` | .ia.rules/core/runtime/scripts/to-ia.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `shared:dev-live` | .ia.rules/core/runtime/scripts/to-ia.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agents:autoupdate` | update:agents | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agents:update` | update:agents | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:autoupdate` | atualiza automaticamente a governanca operacional gerenciada | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:agents` | alias transitorio de agent:autoupdate | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:workflows` | lista, instala, atualiza e valida workflows oficiais distribuídos | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:upstream:check` | resolve e consulta o upstream de AGENTS.md com seguranca | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:upstream:prepare` | sanitiza e prepara proposta upstream revisavel | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:upstream:publish` | publica proposta upstream somente com autorizacao explicita | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:upstream:assess` | classifica proposta para decisao manual do mantenedor | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:upstream:apply-assessment` | aplica rotulo e comentario de avaliacao somente com autorizacao | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:test:upstream` | executa verificacao local do pipeline upstream | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:inbox:event` | sanitiza e indexa evento de issue no construtor | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:fetch` | busca e indexa issue para avaliacao construtora | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:evaluate` | avalia item sanitizado da inbox sem efeito remoto | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:process` | processa evento da inbox e exige autorizacao para efeito remoto | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:apply` | aplica efeito da avaliacao construtora somente com autorizacao | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:approve` | registra aprovacao humana de issue vinculada a FT | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:sync-approved` | baixa issues aprovadas e cria FTs correlacionadas | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:start` | marca issues importadas como em desenvolvimento apos push | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:bind-release` | vincula FTs concluidas e suas issues a uma versao | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:inbox:complete-release` | comenta e fecha todas as issues corrigidas pelo release | Rota da integração identificada. Aplicação externa depende de evento, repositório-fonte e permissão próprios. |
| `agent:test:inbox` | executa verificacao local da inbox construtora | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:filter` | filtra saida textual pela interface to-ia | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:build` | alias de agent:dist | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:clean` | remove artefatos gerados locais com escopo controlado | Fonte inclui dist, index.json e handoff.md versionado. A entrada clean do aplicativo remove apenas dist. |
| `agent:verify` | Integridade da governança instalada | VERIFY_CONSUMER_OK para 164 arquivos e 47 nós normativos. O runtime apenas informa o nome do gate do produto. O workflow executa app:verify explicitamente. |
| `app:verify` | Gate do Lucro de Bordo | Tipos, lint, suíte, build e conferência de dist em sequência. A primeira falha interrompe o processo. |
| `agent:dist` | gera dist/ otimizado com release.json | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:index` | gera index.json normativo a partir de src/ | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:status` | resume workspace e capacidades agent:* | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:handoff` | gera handoff.md de .ia.rules/continue.ia | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:pwd` | .ia.rules/core/runtime/scripts/repo-tools.js | Windows, saída 0 e nenhuma raiz. O runtime tenta criar um processo pwd com falha opcional. A validação independente usou git rev-parse --show-toplevel. Falso sucesso da distribuição instalada. |
| `agent:ls` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 50 linha(s) do comando. |
| `agent:tree` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 50 linha(s) do comando. |
| `agent:find` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:search` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 2 linha(s) do comando. |
| `agent:grep` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 2 linha(s) do comando. |
| `agent:head` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:tail` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:view` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:stat` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:size` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:hash` | .ia.rules/core/runtime/scripts/repo-tools.js | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:git-status` | exibe status local compacto | Execução local: saída 0, 0 linha(s) do comando. |
| `agent:git-log` | exibe log local compacto | Execução local: saída 0, 20 linha(s) do comando. |
| `agent:git-diff` | exibe diff local resumido | Execução local: saída 0, 0 linha(s) do comando. |
| `agent:setup` | valida prerequisitos locais sem instalar dependencias | Execução local: saída 0, 1 linha(s) do comando, SETUP_OK. |
| `agent:doctor` | diagnostica arquivos, comandos e estado local | Execução local: saída 0, 2 linha(s) do comando, VERIFY_CONSUMER_OK, DOCTOR_OK. |
| `agent:repair` | reconstroi artefatos gerados e memoria visual derivada | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:context` | gera contexto executivo compacto | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:workspace` | gera snapshot compacto do workspace | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:diff-file` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:logs` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:process` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:kill` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:ports` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:compress` | gera projecao operacional compacta sem descartar memoria canonica | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:extract` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-fetch` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-pull` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-push` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-sync` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-add` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-commit` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-branch` | lista branches locais | Execução local: saída 0, 1 linha(s) do comando. |
| `agent:git-switch` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-tag` | lista tags locais | Execução local: saída 0, 0 linha(s) do comando. |
| `agent:git-show` | exibe commit local filtrado | Execução local: saída 0, 14 linha(s) do comando. |
| `agent:git-history` | exibe historico local compacto | Execução local: saída 0, 50 linha(s) do comando. |
| `agent:git-blame` | exibe autoria local filtrada de arquivo | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:git-reset` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-restore` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-clean` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-stash` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-prune` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-gc` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:git-last-release` | localiza ultimo commit release local | Execução local: saída 0, 1 linha(s) do comando, GIT_LAST_RELEASE_EMPTY. |
| `agent:git-release-notes` | gera notas locais desde ultimo release | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:git-changelog` | gera changelog local compacto | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:package` | alias seguro de agent:dist | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:release` | gera release local rastreavel com release-note.txt e pacote versionado | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `agent:release:trigger` | cria gatilho local release para o workflow tecnico | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `agent:release:publish` | release | Release de versão requer gatilho e autorização próprios. O deploy Pages não cria release. |
| `agent:publish` | publish | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:rollback` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:test` | executa verificacao e testes locais da governanca | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:lint` | checagem estatica local dos scripts | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:format` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:typecheck` | valida as fontes TypeScript canonicas sem emitir artefato | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:benchmark` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:security` | audita referencias sensiveis conhecidas | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:analyze` | executa verificacao local completa | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:deps` | resume dependencias declaradas | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:update-deps` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:licenses` | resume licenca declarada | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:map` | valida e regenera índice, custos e mapa normativo com tokenizer exato | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:docs` | lista documentacao normativa disponivel | Execução local: saída 0, 1 linha(s) do comando, DOCS_OK. |
| `agent:rcf` | valida presenca e referencia do RCF | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:rcf:trace` | prepara, finaliza e valida rastreabilidade causal de RCF | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:parse-data` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:summarize` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:convert` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:validate-data` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:index-data` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:query-data` | Fallback COMMAND_DEGRADED da distribuição | Execução local: saída 0, 1 linha(s) do comando, COMMAND_DEGRADED. Operação não implementada no runtime herdado. |
| `agent:units` | .ia.rules/core/runtime/scripts/unit-manager.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:long-run` | .ia.rules/core/runtime/scripts/long-running.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:visual` | .ia.rules/core/runtime/scripts/visual-evidence.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:state` | .ia.rules/core/runtime/scripts/state-manager.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:editorial` | .ia.rules/core/runtime/scripts/editorial-authoring.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `agent:spoken` | .ia.rules/core/runtime/scripts/spoken-normalization.js | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `app:dev` | scripts/check-runtime.mts | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `app:typecheck` | scripts/check-runtime.mts | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |
| `app:lint` | scripts/check-runtime.mts | Executado via lint na verificação do produto. |
| `app:test` | scripts/check-runtime.mts | Executado via test na verificação do produto. |
| `app:build` | scripts/check-runtime.mts | Executado via build na verificação do produto. |
| `dev` | app:dev | Entrada presente. Execução com efeitos depende do cenário e de sua entrada. |

O ciclo de vida compartilhado carrega pre, main e post em .ia.rules/hooks. Os hooks main do consumidor implementam dev-live e publish. Pre e post são opcionais. O workflow de Pages só recebe workflow_dispatch, compila um SHA e compara o HTML implantado com o artefato. As três sugestões instaláveis em .ia.rules/workflows/index.json são fluxos de governança; sua presença no catálogo não comprova instalação no GitHub.
