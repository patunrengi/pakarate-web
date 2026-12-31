import { detectWeightOverlap } from './categoryEngine.js';

export function evaluateWeighIn(athlete, categories) {
  const overlaps = detectWeightOverlap(athlete.weighInCandidates, categories);
  if (overlaps.length > 0) return 'Overlap';

  const weight = Number(athlete.actualWeightKg);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 250) return 'Meleset';

  const candidates = categories.filter((c) => athlete.weighInCandidates.includes(c.id));
  if (!candidates.length) return 'Meleset';

  const fitsAny = candidates.some((c) => weight >= c.minKg && weight <= c.maxKg);
  return fitsAny ? 'Valid' : 'Meleset';
}

export function applyWeighIn(athlete, categories, actualWeightKg, note = '', actor = 'Panitia') {
  const nextWeight = Number(Number(actualWeightKg).toFixed(1));
  const prevStatus = athlete.weighInStatus;
  const prevWeight = athlete.actualWeightKg;

  const updated = { ...athlete, actualWeightKg: nextWeight };
  const nextStatus = evaluateWeighIn(updated, categories);

  const entry = {
    timestamp: new Date().toISOString(),
    actor,
    type: 'WEIGH_IN',
    fromWeightKg: prevWeight,
    toWeightKg: nextWeight,
    fromStatus: prevStatus,
    toStatus: nextStatus,
    note: note.trim(),
  };

  return {
    ...updated,
    weighInStatus: nextStatus,
    auditLog: [entry, ...(athlete.auditLog || [])],
  };
}