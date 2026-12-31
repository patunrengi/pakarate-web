import { getOpenCategories } from '../categoryEngine.js';
import { escapeHtml } from '../storageAdapter.js';

export function renderDashboardView(state) {
  const { db, search, statusFilter, onlyOpen } = state;
  const catMap = new Map(db.categories.map((c) => [c.id, c]));
  const openIds = new Set(getOpenCategories(db.categories).map((c) => c.id));

  const counts = {
    total: db.athletes.length,
    Valid: db.athletes.filter((a) => a.weighInStatus === 'Valid').length,
    Overlap: db.athletes.filter((a) => a.weighInStatus === 'Overlap').length,
    Meleset: db.athletes.filter((a) => a.weighInStatus === 'Meleset').length,
  };

  const q = search.trim().toLowerCase();
  const filtered = db.athletes.filter((a) => {
    const matchText =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.nik.includes(q) ||
      a.contingent.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'ALL' || a.weighInStatus === statusFilter;
    const matchOpen = !onlyOpen || a.registeredCategoryIds.some((id) => openIds.has(id));
    return matchText && matchStatus && matchOpen;
  });

  return `
    <section class="grid-stats">
      <div class="card"><div class="muted">Total Atlet</div><strong>${counts.total}</strong></div>
      <div class="card"><div class="muted">Valid</div><strong>${counts.Valid}</strong></div>
      <div class="card"><div class="muted">Overlap BB</div><strong>${counts.Overlap}</strong></div>
      <div class="card"><div class="muted">Meleset</div><strong>${counts.Meleset}</strong></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div class="row">
          <input id="search-input" type="search" placeholder="Cari nama, NIK, kontingen..." value="${escapeHtml(search)}" />
          <select id="status-filter">
            <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Semua Status</option>
            <option value="Valid" ${statusFilter === 'Valid' ? 'selected' : ''}>Valid</option>
            <option value="Overlap" ${statusFilter === 'Overlap' ? 'selected' : ''}>Overlap</option>
            <option value="Meleset" ${statusFilter === 'Meleset' ? 'selected' : ''}>Meleset</option>
          </select>
          <label class="row"><input id="filter-open" type="checkbox" ${onlyOpen ? 'checked' : ''} /> Hanya Open</label>
          <button id="btn-reset-filter" class="ghost">Reset Filter</button>
        </div>
        <div class="row">
          <button id="btn-reset-demo" class="danger">Reset Seed</button>
          <button id="btn-add-athlete" class="primary">+ Daftar Atlet</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Atlet</th><th>NIK</th><th>Kontingen</th><th>Kelas Terdaftar</th><th>Status</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length
                ? filtered
                    .map((a) => {
                      const cls = a.weighInStatus.toLowerCase();
                      const labels = a.registeredCategoryIds
                        .map((id) => {
                          const cat = catMap.get(id);
                          const tag = cat?.isOpen ? '<span class="badge open">Open</span>' : '';
                          return `${escapeHtml(cat?.name || id)}${tag}`;
                        })
                        .join(', ');
                      return `
                        <tr>
                          <td><strong>${escapeHtml(a.name)}</strong></td>
                          <td>${escapeHtml(a.nik)}</td>
                          <td>${escapeHtml(a.contingent)}</td>
                          <td>${labels}</td>
                          <td><span class="badge ${cls}">${escapeHtml(a.weighInStatus)}</span></td>
                          <td class="row">
                            <button data-edit="${escapeHtml(a.id)}">Edit</button>
                            <button class="danger" data-delete="${escapeHtml(a.id)}">Hapus</button>
                          </td>
                        </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="6" class="muted">Tidak ada data sesuai filter.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}