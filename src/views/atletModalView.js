import { detectWeightOverlap, getCategoriesForGender } from '../categoryEngine.js';
import { MAX_OPEN_SLOTS } from '../registrationValidator.js';
import { escapeHtml } from '../storageAdapter.js';

export function renderAtletModalView(state) {
  const { modalAthleteId, db } = state;
  if (!modalAthleteId) return '';

  const existing =
    modalAthleteId === 'new' ? null : db.athletes.find((a) => a.id === modalAthleteId);

  const athlete = existing || {
    name: '',
    nik: '',
    contingent: '',
    gender: 'M',
    registeredCategoryIds: [],
  };

  const eligibleCats = getCategoriesForGender(db.categories, athlete.gender);
  const selectedIds = athlete.registeredCategoryIds.filter((id) =>
    eligibleCats.some((c) => c.id === id)
  );
  const openCount = eligibleCats.filter((c) => c.isOpen && selectedIds.includes(c.id)).length;
  const overlaps = detectWeightOverlap(selectedIds, db.categories);

  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal">
        <h3>${existing ? 'Edit Atlet' : 'Registrasi Atlet'}</h3>
        <form id="athlete-form">
          <div class="form-grid">
            <div class="field">
              <label>Nama Lengkap</label>
              <input name="name" required value="${escapeHtml(athlete.name)}" />
            </div>
            <div class="field">
              <label>NIK (10–20 digit)</label>
              <input name="nik" required value="${escapeHtml(athlete.nik)}" />
            </div>
            <div class="field">
              <label>Kontingen</label>
              <input name="contingent" required value="${escapeHtml(athlete.contingent)}" />
            </div>
            <div class="field">
              <label>Gender</label>
              <select name="gender" id="modal-gender">
                <option value="M" ${athlete.gender === 'M' ? 'selected' : ''}>Putra</option>
                <option value="F" ${athlete.gender === 'F' ? 'selected' : ''}>Putri</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label>Kategori (Slot Open: ${openCount} / ${MAX_OPEN_SLOTS})</label>
            <div class="cat-list">
              ${eligibleCats
                .map((c) => {
                  const checked = selectedIds.includes(c.id) ? 'checked' : '';
                  const tag = c.isOpen ? '<span class="badge open">Open</span>' : '';
                  return `
                    <label class="cat-item">
                      <input type="checkbox" name="categories" value="${escapeHtml(c.id)}" ${checked} />
                      <span>${escapeHtml(c.name)}${tag}</span>
                    </label>`;
                })
                .join('')}
            </div>
          </div>

          ${
            overlaps.length
              ? `<div class="alert warn">Peringatan overlap BB: ${overlaps
                  .map((p) => `${escapeHtml(p[0])} vs ${escapeHtml(p[1])}`)
                  .join('; ')}</div>`
              : ''
          }

          <div id="form-errors" class="alert error hidden"></div>
          <div class="row" style="justify-content:flex-end;margin-top:12px;">
            <button type="button" id="btn-close-modal">Batal</button>
            <button type="submit" class="primary">Simpan</button>
          </div>
        </form>
      </div>
    </div>
  `;
}