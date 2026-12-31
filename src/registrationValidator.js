export const MAX_OPEN_SLOTS = 3;

export function normalizeNik(nik) {
  return String(nik || '').replace(/\s+/g, '').trim();
}

export function validateRegistration({ athlete, athletes, categories, editingId = null }) {
  const errors = [];
  const nik = normalizeNik(athlete.nik);

  if (!athlete.name?.trim()) errors.push('Nama atlet wajib diisi.');
  if (!/^\d{10,20}$/.test(nik)) errors.push('NIK harus 10–20 digit angka.');

  const duplicateNik = athletes.some(
    (a) => a.id !== editingId && normalizeNik(a.nik) === nik
  );
  if (duplicateNik) errors.push(`NIK ${nik} sudah terdaftar pada event ini.`);

  const selectedCats = categories.filter((c) => athlete.registeredCategoryIds.includes(c.id));
  if (!selectedCats.length) errors.push('Pilih minimal satu kategori pertandingan.');

  const genderMismatch = selectedCats.filter(
    (c) => c.gender && c.gender !== 'ALL' && c.gender !== athlete.gender
  );
  if (genderMismatch.length) {
    errors.push(`Kategori tidak sesuai gender: ${genderMismatch.map((c) => c.name).join(', ')}.`);
  }

  const openCount = selectedCats.filter((c) => c.isOpen).length;
  if (openCount > MAX_OPEN_SLOTS) {
    errors.push(`Kuota Open maksimal ${MAX_OPEN_SLOTS} slot (terpilih ${openCount}).`);
  }

  return { valid: errors.length === 0, errors, openCount };
}