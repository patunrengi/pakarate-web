const STORAGE_KEY = 'pakarate_web_v1';

const SEED_DATA = {
  eventId: 'EVT-2026-01',
  eventName: 'Kejuaraan Karate Terbuka 2026',
  categories: [
    { id: 'CAT-KUM-60-F', name: 'Kumite -60 kg Putri', gender: 'F', isOpen: false, minKg: 0, maxKg: 60 },
    { id: 'CAT-KUM-67-M', name: 'Kumite -67 kg Putra', gender: 'M', isOpen: false, minKg: 60.1, maxKg: 67 },
    { id: 'CAT-KUM-75-M', name: 'Kumite -75 kg Putra', gender: 'M', isOpen: false, minKg: 67.1, maxKg: 75 },
    { id: 'CAT-OPEN-M', name: 'Kumite Open Putra', gender: 'M', isOpen: true, minKg: 0, maxKg: 999 },
    { id: 'CAT-OPEN-F', name: 'Kumite Open Putri', gender: 'F', isOpen: true, minKg: 0, maxKg: 999 },
  ],
  athletes: [
    {
      id: 'ATL-1',
      name: 'Rizky Pratama',
      nik: '7313010101990001',
      contingent: 'Wajo Dojo',
      gender: 'M',
      registeredCategoryIds: ['CAT-KUM-67-M', 'CAT-OPEN-M'],
      weighInCandidates: ['CAT-KUM-67-M'],
      actualWeightKg: 66.4,
      weighInStatus: 'Valid',
      auditLog: [],
    },
    {
      id: 'ATL-2',
      name: 'Nadia Putri',
      nik: '7313010202000002',
      contingent: 'Makassar Club',
      gender: 'F',
      registeredCategoryIds: ['CAT-KUM-60-F', 'CAT-OPEN-F'],
      weighInCandidates: ['CAT-KUM-60-F', 'CAT-OPEN-F'],
      actualWeightKg: 61.5,
      weighInStatus: 'Meleset',
      auditLog: [],
    },
  ],
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const storageAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const cloned = structuredClone(SEED_DATA);
        this.save(cloned);
        return cloned;
      }
      return JSON.parse(raw);
    } catch {
      return structuredClone(SEED_DATA);
    }
  },
  save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  reset() {
    const cloned = structuredClone(SEED_DATA);
    this.save(cloned);
    return cloned;
  },
};