/*
 * SPDX-License-Identifier: MPL-2.0
 * Fonte: FT-003.45.2 — proposta de captura estrutural de reconhecimento
 * Contexto: github.com/LucroDeBordo/core
 * Geração: read-only, sem ferramentas, sem aplicação/teste
 */

import type { CostRecognition } from './model';

export type CostRecognitionMetadataField = 'id' | 'recognition' | 'eventId' | 'reconcilesReserveId';

type CostRecognitionMetadataCaptured = {
  readonly status: 'captured';
  readonly costItemId: string;
  readonly recognition: CostRecognition;
  readonly eventId: string | null;
  readonly reconcilesReserveId: string | null;
  readonly costAdmission: 'not-evaluated';
  readonly reconciliation: 'not-evaluated';
};

type CostRecognitionMetadataUnavailable = {
  readonly status: 'unavailable';
  readonly code: 'invalid-recognition-metadata';
  readonly field: CostRecognitionMetadataField | null;
  readonly reason: string;
  readonly costAdmission: 'not-evaluated';
  readonly reconciliation: 'not-evaluated';
};

export type CostRecognitionMetadataResult = CostRecognitionMetadataCaptured | CostRecognitionMetadataUnavailable;

export function inspectCostRecognitionMetadata(value: unknown): CostRecognitionMetadataResult {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: null,
      reason: 'root value must be a non-null, non-array object',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }

  const snapshot = value;

  // id: obrigatório, string não vazia após trim
  const costItemId = 'id' in snapshot ? snapshot.id : undefined;
  if (typeof costItemId !== 'string' || costItemId.trim() === '') {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'id',
      reason: 'Identidade do custo deve ser texto não vazio.',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }

  // recognition: obrigatório, exatamente um dos quatro literais do modelo
  const recognition = 'recognition' in snapshot ? snapshot.recognition : undefined;
  if (
    recognition !== 'planned-outflow' &&
    recognition !== 'planned-reserve' &&
    recognition !== 'actual-payment' &&
    recognition !== 'economic-accrual'
  ) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'recognition',
      reason: 'Reconhecimento deve ser um dos quatro literais declarados.',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }

  // eventId: campo obrigatório; null explícito é permitido; qualquer outro tipo ou ausência é inválido
  if (!('eventId' in snapshot)) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'eventId',
      reason: 'field "eventId" missing',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }
  const eventId = snapshot.eventId;
  if (eventId !== null && (typeof eventId !== 'string' || eventId.trim() === '')) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'eventId',
      reason: eventId === undefined ? 'field "eventId" missing' : 'field "eventId" must be null or a non-empty string',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }

  // reconcilesReserveId: campo obrigatório; null explícito é permitido; qualquer outro tipo ou ausência é inválido
  if (!('reconcilesReserveId' in snapshot)) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'reconcilesReserveId',
      reason: 'field "reconcilesReserveId" missing',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }
  const reconcilesReserveId = snapshot.reconcilesReserveId;
  if (reconcilesReserveId !== null && (typeof reconcilesReserveId !== 'string' || reconcilesReserveId.trim() === '')) {
    return Object.freeze({
      status: 'unavailable',
      code: 'invalid-recognition-metadata',
      field: 'reconcilesReserveId',
      reason: reconcilesReserveId === undefined ? 'field "reconcilesReserveId" missing' : 'field "reconcilesReserveId" must be null or a non-empty string',
      costAdmission: 'not-evaluated',
      reconciliation: 'not-evaluated',
    });
  }

  return Object.freeze({
    status: 'captured',
    costItemId,
    recognition,
    eventId,
    reconcilesReserveId,
    costAdmission: 'not-evaluated',
    reconciliation: 'not-evaluated',
  });
}
