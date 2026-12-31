export function getOpenCategories(categories) {
  return categories.filter((c) => Boolean(c.isOpen));
}

export function getCategoriesForGender(categories, gender) {
  return categories.filter((c) => !c.gender || c.gender === 'ALL' || c.gender === gender);
}

export function detectWeightOverlap(categoryIds, categories) {
  const selected = categories.filter((c) => categoryIds.includes(c.id) && !c.isOpen);
  const overlaps = [];

  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      const a = selected[i];
      const b = selected[j];
      if (a.minKg <= b.maxKg && b.minKg <= a.maxKg) {
        overlaps.push([a.name, b.name]);
      }
    }
  }
  return overlaps;
}

export function toggleWeighInCandidate(athlete, categoryId) {
  const exists = athlete.weighInCandidates.includes(categoryId);
  const nextCandidates = exists
    ? athlete.weighInCandidates.filter((id) => id !== categoryId)
    : [...athlete.weighInCandidates, categoryId];

  const entry = {
    timestamp: new Date().toISOString(),
    actor: 'Panitia',
    type: 'CANDIDATE_TOGGLE',
    note: `${exists ? 'Lepas' : 'Pilih'} kandidat ${categoryId}`,
    fromStatus: athlete.weighInStatus,
    toStatus: athlete.weighInStatus,
  };

  return {
    ...athlete,
    weighInCandidates: nextCandidates,
    auditLog: [entry, ...(athlete.auditLog || [])],
  };
}