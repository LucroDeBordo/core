/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Cliente C de teste. Cada linha de entrada contém um pedido JSON UTF-8 independente.
 */
#include "../src/core/rust/lucrodebordo.h"
#include <stdio.h>
#include <string.h>

#define LIMITE (8 * 1024 * 1024)
static char linha[LIMITE + 2];

/** Verifica a largura nativa dos tamanhos, posse do buffer e repetição da liberação. */
int main(void) {
    if (ldb_abi() != 1 || ldb_entrada(0) || ldb_entrada(LIMITE + 1)) return 1;
    while (fgets(linha, sizeof linha, stdin)) {
        size_t n = strcspn(linha, "\r\n");
        uint8_t *destino = ldb_entrada(n);
        if (!destino) return 2;
        memcpy(destino, linha, n);
        size_t tamanho = ldb_executar();
        if (!tamanho || tamanho > LIMITE) return 3;
        if (fwrite(ldb_saida(), 1, tamanho, stdout) != tamanho || putchar('\n') == EOF) return 4;
        ldb_liberar();
        ldb_liberar();
    }
    return ferror(stdin) || ferror(stdout);
}
