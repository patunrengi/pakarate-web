import { escapeHtml } from '../storageAdapter.js';

export function renderWeighInView(state) {
  const { db, weighSearch, weighStatusFilter, auditAthleteId } = state;
  const catMap = new Map(db.categories.map((c) => [c.id, c]));

  const q = weighSearch.trim().toLowerCase();
  const rows = db.athletes.filter((a) => {
    const matchText =
      !q || a.name.toLowerCase().includes(q) || a.contingent.toLowerCase().includes(q);
    const matchStatus = weighStatusFilter === 'ALL' || a.weighInStatus === weighStatusFilter;
    return matchText && matchStatus;
  });

  const auditAthlete = auditAthleteId
    ? db.athletes.find((a) => a.id === auditAthleteId)
    : null;

  return `
    <section class="card">
      <div class="toolbar">
        <h3>Meja Penimbangan & Kandidat</h3>
        <div class="row">
          <input id="weigh-search" type="search" placeholder="Cari atlet / kontingen..." value="${escapeHtml(weighSearch)}" />
          <select id="weigh-status">
            <option value="ALL" ${weighStatusFilter === 'ALL' ? 'selected' : ''}>Semua Status</option>
            <option value="Valid" ${weighStatusFilter === 'Valid' ? 'selected' : ''}>Valid</option>
            <option value="Overlap" ${weighStatusFilter === 'Overlap' ? 'selected' : ''}>Overlap</option>
            <option value="Meleset" ${weighStatusFilter === 'Meleset' ? 'selected' : ''}>Meleset</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Atlet</th>
              <th>Kandidat (Toggle)</th>
              <th>BB Aktual (kg) & Catatan</th>
              <th>Status</th>
              <th>Audit</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((a) => {
                      const cls = a.weighInStatus.toLowerCase();
                      return `
                        <tr>
                          <td><strong>${escapeHtml(a.name)}</strong><div class="muted">${escapeHtml(a.contingent)}</div></td>
                          <td>
                            <div class="row">
                              ${
                                a.registeredCategoryIds.length
                                  ? a.registeredCategoryIds
                                      .map((cid) => {
                                        const active = a.weighInCandidates.includes(cid);
                                        return `<button data-toggle-cand="${escapeHtml(a.id)}:${escapeHtml(cid)}" class="${active ? 'primary' : ''}">${escapeHtml(catMap.get(cid)?.name || cid)}</button>`;
                                      })
                                      .join('')
                                  : '<span class="muted">Kosong</span>'
                              }
                            </div>
                          </td>
                          <td>
                            <div class="row">
                              <input type="number" step="0.1" min="0.1" max="250" style="width:88px" data-weight-input="${escapeHtml(a.id)}" value="${a.actualWeightKg ?? ''}" />
                              <input type="text" placeholder="Catatan" style="width:130px" data-note-input="${escapeHtml(a.id)}" />
                              <button data-weigh-save="${escapeHtml(a.id)}">Catat</button>
                            </div>
                          </td>
                          <td><span class="badge ${cls}">${escapeHtml(a.weighInStatus)}</span></td>
                          <td>
                            <button data-audit="${escapeHtml(a.id)}">Log (${(a.auditLog || []).length})</button>
                          </td>
                        </tr>`;
                    })
                    .join('')
                : '<tr><td colspan="5" class="muted">Tidak ada atlet pada filter ini.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </section>

    ${
      auditAthlete
        ? `
          <section class="card">
            <div class="toolbar">
              <h3>Audit Log — ${escapeHtml(auditAthlete.name)}</h3>
              <button id="btn-close-audit">Tutup Log</button>
            </div>
            ${
              (auditAthlete.auditLog || []).length
                ? `<ul class="audit-list">
                    ${auditAthlete.auditLog
                      .map((item) => {
                        const detail =
                          item.type === 'WEIGH_IN'
                            ? `BB ${item.fromWeightKg ?? '-'} -> ${item.toWeightKg} kg | Status ${item.fromStatus} -> ${item.toStatus}`
                            : escapeHtml(item.note || 'Perubahan kandidat');
                        return `
                          <li class="audit-item">
                            <strong>${new Date(item.timestamp).toLocaleString('id-ID')}</strong> • ${escapeHtml(item.actor)}
                            <div>${detail}</div>
                            ${item.note && item.type === 'WEIGH_IN' ? `<div class="muted">Catatan: ${escapeHtml(item.note)}</div>` : ''}
                          </li>`;
                      })
                      .join('')}
                  </ul>`
                : '<p class="muted">Belum ada riwayat audit.</p>'
            }
          </section>`
        : ''
    }
  `;
}