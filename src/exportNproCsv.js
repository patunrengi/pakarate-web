function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function buildExportCsv(db, filterMode = 'ALL') {
  const catMap = new Map(db.categories.map((c) => [c.id, c.name]));
  const rowsSource =
    filterMode === 'Valid'
      ? db.athletes.filter((a) => a.weighInStatus === 'Valid')
      : db.athletes;

  const headers = [
    'event_id',
    'athlete_id',
    'nik',
    'name',
    'contingent',
    'gender',
    'registered_categories',
    'weigh_in_candidates',
    'actual_weight_kg',
    'weigh_in_status',
  ];

  const rows = rowsSource.map((a) => [
    db.eventId,
    a.id,
    a.nik,
    a.name,
    a.contingent,
    a.gender,
    a.registeredCategoryIds.map((id) => catMap.get(id) || id).join(' | '),
    a.weighInCandidates.map((id) => catMap.get(id) || id).join(' | '),
    a.actualWeightKg ?? '',
    a.weighInStatus,
  ]);

  return {
    csv: [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n'),
    rowCount: rows.length,
  };
}

export function downloadCsvFile(filename, csvText) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}