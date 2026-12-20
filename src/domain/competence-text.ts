/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; RCF§§4.4/8.4/8.5, FT-003.44.5.1a.
 * Autoria Git: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */
import type { Provenance } from './model';

/** Resultado da comparação de strings de competência. */
export type CompetenceTextComparison = Readonly<{
  status: 'missing' | 'literal-equal' | 'literal-different';
  left: string | null;
  right: string | null;
  periodCompatibility: 'not-evaluated';
  financialAdmission: 'not-evaluated';
}>;

/**
 * Compara duas strings de competência (Provenance.competence).
 * Sem coerção, trim, parser, defaults, formato temporal, cálculo ou certificação.
 * null em qualquer lado => missing, inclusive ambos null.
 * Senão strings estritamente iguais => literal-equal; demais => literal-different.
 * Vazio/branco são strings literais permitidas pelo schema e igualdade não comprova período válido.
 */
export function compareCompetenceText(
  left: Provenance['competence'],
  right: Provenance['competence']
): CompetenceTextComparison {
  if (left === null || right === null) {
    return Object.freeze({
      status: 'missing',
      left,
      right,
      periodCompatibility: 'not-evaluated',
      financialAdmission: 'not-evaluated',
    });
  }

  if (left === right) {
    return Object.freeze({
      status: 'literal-equal',
      left,
      right,
      periodCompatibility: 'not-evaluated',
      financialAdmission: 'not-evaluated',
    });
  }

  return Object.freeze({
    status: 'literal-different',
    left,
    right,
    periodCompatibility: 'not-evaluated',
    financialAdmission: 'not-evaluated',
  });
}
