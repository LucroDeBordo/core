/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §7 · FT-004.7b. */
import { projectOfferFlow } from '../domain/offer-flow';
import { maxSimulationTextLength, parseSimulationInput } from './simulation-input';

export const emptyFlowDraft = {
  offers: '', rating: '', zone: '', green: '', occupancy: '', pickup: '', trip: '', reposition: '', other: '',
  zoneBasis: 'conditional' as 'conditional' | 'marginal', greenBasis: 'conditional' as 'conditional' | 'marginal',
  zoneAssumption: '', greenAssumption: '', monthlyLostDays: '', averageDriverPayout: '',
};
export type FlowDraft = typeof emptyFlowDraft;

/** Desloca a vírgula duas casas no texto validado, preservando os dígitos informados. */
function fractionFromPercent(text: string) {
  const parsed = parseSimulationInput(text);
  if (parsed.status !== 'provided') return parsed;
  const [whole, decimal = ''] = parsed.value.split('.');
  const digits = whole.padStart(3, '0');
  return { status: 'provided' as const, value: digits.slice(0, -2) + '.' + digits.slice(-2) + decimal };
}

export function previewOfferFlow(draft: FlowDraft) {
  const rate = (value: string, basis: FlowDraft['zoneBasis'], conditionalAssumption: string) =>
    ({ fraction: fractionFromPercent(value), basis, conditionalAssumption });
  return projectOfferFlow({
    offersPerHour: parseSimulationInput(draft.offers), ratingPassFraction: fractionFromPercent(draft.rating),
    zoneAfterRating: rate(draft.zone, draft.zoneBasis, draft.zoneAssumption),
    greenAfterZone: rate(draft.green, draft.greenBasis, draft.greenAssumption),
    occupancyFraction: fractionFromPercent(draft.occupancy), pickupMinutes: parseSimulationInput(draft.pickup),
    tripMinutes: parseSimulationInput(draft.trip), returnMinutes: parseSimulationInput(draft.reposition),
    otherCycleMinutes: parseSimulationInput(draft.other),
  }, { maxDigits: 256, maxInputLength: maxSimulationTextLength + 3 });
}
