/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: github.com/LucroDeBordo/core; FT-003.44.5.1b.
 * Expectativas literais do contrato original, não calculadas pela implementação.
 */
import { describe, it, expect } from 'vitest';
import { compareCompetenceText } from './competence-text';

describe('compareCompetenceText', () => {
  it('missing: ambos null', () => {
    const result = compareCompetenceText(null, null);
    expect(result).toEqual(
      Object.freeze({
        status: 'missing',
        left: null,
        right: null,
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('missing: left null, right valor', () => {
    const result = compareCompetenceText(null, '2026-11');
    expect(result).toEqual(
      Object.freeze({
        status: 'missing',
        left: null,
        right: '2026-11',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('missing: left valor, right null', () => {
    const result = compareCompetenceText('2026-11', null);
    expect(result).toEqual(
      Object.freeze({
        status: 'missing',
        left: '2026-11',
        right: null,
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-equal: textos idênticos', () => {
    const result = compareCompetenceText('2026-11', '2026-11');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-equal',
        left: '2026-11',
        right: '2026-11',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-different: textos diferentes', () => {
    const result = compareCompetenceText('2026-10', '2026-11');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-different',
        left: '2026-10',
        right: '2026-11',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-different: espaço em branco preservado', () => {
    const result = compareCompetenceText(' 2026-11', '2026-11');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-different',
        left: ' 2026-11',
        right: '2026-11',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-different: caixa preservada', () => {
    const result = compareCompetenceText('NOV', 'nov');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-different',
        left: 'NOV',
        right: 'nov',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-different: formatos distintos sem equivalência', () => {
    const result = compareCompetenceText('2026-11', 'novembro de 2026');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-different',
        left: '2026-11',
        right: 'novembro de 2026',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-equal: strings vazias', () => {
    const result = compareCompetenceText('', '');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-equal',
        left: '',
        right: '',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('literal-equal: strings com espaço', () => {
    const result = compareCompetenceText(' ', ' ');
    expect(result).toEqual(
      Object.freeze({
        status: 'literal-equal',
        left: ' ',
        right: ' ',
        periodCompatibility: 'not-evaluated',
        financialAdmission: 'not-evaluated',
      })
    );
  });

  it('resultado congelado e determinismo', () => {
    const result1 = compareCompetenceText('2026-11', '2026-11');
    const result2 = compareCompetenceText('2026-11', '2026-11');
    expect(result1).toStrictEqual(result2);
    expect(Object.isFrozen(result1)).toBe(true);
  });
});
