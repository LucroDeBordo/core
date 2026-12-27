/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Cliente C de teste. Cada linha de entrada contém um pedido JSON UTF-8 independente.
 */
#include "../src/core/rust/lucrodebordo.h"
#include <stdio.h>
#include <string.h>

#define LIMITE (56 * 1024 * 1024)
static char linha[LIMITE + 2];

/** Verifica a largura nativa dos tamanhos, posse do buffer e repetição da liberação. */
static int conferir(FILE *entrada, FILE *saida) {
    if (ldb_abi() != 1 || ldb_entrada(0) || ldb_entrada(LIMITE / 7 + 1) || ldb_documento(LIMITE + 1)) return 1;
    while (fgets(linha, sizeof linha, entrada)) {
        size_t n = strcspn(linha, "\r\n");
        uint8_t *destino = n > LIMITE / 7 ? ldb_documento(n) : ldb_entrada(n);
        if (!destino) return 2;
        memcpy(destino, linha, n);
        size_t tamanho = ldb_executar();
        if (!tamanho || tamanho > LIMITE) return 3;
        if (fwrite(ldb_saida(), 1, tamanho, saida) != tamanho || fputc('\n', saida) == EOF) return 4;
        ldb_liberar();
        ldb_liberar();
    }
    return ferror(entrada) || ferror(saida);
}

#ifndef __ANDROID__
int main(void) { return conferir(stdin, stdout); }
#else
#include <jni.h>
#include <fcntl.h>
#include <unistd.h>

/* Acesso restrito ao diretório privado do próprio cliente de teste. */
JNIEXPORT jint JNICALL Java_pro_jcem_paridade_Prova_executar(JNIEnv *env, jclass classe, jstring pasta) {
    (void)classe;
    const char *nome = (*env)->GetStringUTFChars(env, pasta, NULL);
    if (!nome) return 5;
    int dir = open(nome, O_RDONLY | O_DIRECTORY);
    (*env)->ReleaseStringUTFChars(env, pasta, nome);
    if (dir < 0) return 6;
    int fd = openat(dir, "casos", O_RDONLY | O_NOFOLLOW);
    int out = openat(dir, "saida", O_WRONLY | O_CREAT | O_EXCL, 0600);
    close(dir);
    FILE *entrada = fd < 0 ? NULL : fdopen(fd, "r");
    FILE *saida = out < 0 ? NULL : fdopen(out, "w");
    int erro = entrada && saida ? conferir(entrada, saida) : 7;
    if (entrada) fclose(entrada);
    else if (fd >= 0) close(fd);
    if (saida) {
        if (fclose(saida)) erro = 8;
    } else if (out >= 0) close(out);
    return erro;
}
#endif
