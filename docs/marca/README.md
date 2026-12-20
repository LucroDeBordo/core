# Lucro de Bordo · Dobra

A fita une uma marca de confirmação a uma seta ascendente. O desenho representa a decisão de rodar com base nos custos e na meta. A seta expressa uma direção, sem prometer ganho. O símbolo identifica o produto. Nas telas de avaliação, os ícones e rótulos de cada estado continuam a indicar a situação da corrida.

| Tema claro | Tema escuro |
| --- | --- |
| ![Resumo mensal com a Dobra em verde-petróleo](oficial/app-claro.png) | ![Resumo mensal com a Dobra em menta](oficial/app-escuro.png) |

## Arquivos oficiais

| Aplicação | Símbolo | Com nome | Cores da fita |
| --- | --- | --- | --- |
| Fundo claro | [SVG](oficial/simbolo-claro.svg) | [SVG](oficial/assinatura-claro.svg) | `#073C39` e `#037C6A` |
| Fundo escuro | [SVG](oficial/simbolo-escuro.svg) | [SVG](oficial/assinatura-escuro.svg) | `#56C8AA` e `#9EEBCD` |
| Papel branco | [SVG](oficial/simbolo-mono.svg) | [SVG](oficial/assinatura-mono.svg) | `#111111` |

A geometria vem do [catálogo](../../src/assets/simbolos.svg). A [paleta](../../src/ui/identidade.css) define os dois tons da Dobra por tema. O comando `node scripts/cartoes.mjs` reproduz os vetores, o ícone e as três prévias sociais. Nas assinaturas, o nome é texto editável em Segoe UI com alternativa Arial.

### Escolha da cor

A comparação usou a mesma forma e os fundos da entrada do aplicativo. O violeta do estudo destaca o símbolo, mas cria um segundo destaque ao lado do verde dos controles e da ilustração. O verde-petróleo conecta a marca à experiência de uso. A versão menta preserva a leitura sobre as superfícies escuras. Ganhos, perdas e avisos mantêm cores e rótulos próprios.

| Menor contraste entre as duas faces da fita e o fundo | Claro `#F3F6F6` | Escuro `#0F2224` |
| --- | ---: | ---: |
| Violeta do estudo | 4,40:1 | 7,59:1 |
| Dobra oficial | 4,72:1 | 8,03:1 |

O critério auxiliar foi a [razão de contraste da WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). A norma isenta logotipos do limiar de contraste para texto. As medições comparam legibilidade. Segurança técnica e percepção de confiança exigem avaliações próprias.

## Arquivo do estudo

A [galeria original](index.html) registra as quatro propostas, inclusive a versão violeta anterior à decisão. Para aplicar a marca, use os arquivos oficiais acima.
