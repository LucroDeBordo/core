/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * ABI 1. Reservar, preencher n bytes UTF-8, executar, copiar a saída e liberar na mesma thread.
 * Cada nova reserva invalida os ponteiros anteriores. A saída não contém terminador NUL.
 */
#ifndef LUCRODEBORDO_CORE_H
#define LUCRODEBORDO_CORE_H
#include <stdint.h>
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif
uint32_t ldb_abi(void);
/* NULL se n estiver fora de 1..8 MiB ou a reserva falhar. */
uint8_t *ldb_entrada(size_t n);
/* Envelope JSON de leitura e escrita, inclusive escapes, até 56 MiB.
 * O documento continua limitado a 8 MiB em UTF-8. */
uint8_t *ldb_documento(size_t n);
/* Tamanho da resposta JSON. Zero indica falha de transporte. */
size_t ldb_executar(void);
/* Válido após execução com retorno positivo, até a próxima chamada mutável. */
const uint8_t *ldb_saida(void);
void ldb_liberar(void);
#ifdef __cplusplus
}
#endif
#endif
