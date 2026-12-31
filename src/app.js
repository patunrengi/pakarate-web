import { getState, setState, subscribe, updateDb, resetDb } from './state.js';
import { validateRegistration, normalizeNik } from './registrationValidator.js';
import { toggleWeighInCandidate } from './categoryEngine.js';
import { applyWeighIn, evaluateWeighIn } from './weighInEngine.js';
import { buildExportCsv, downloadCsvFile } from './exportNproCsv.js';
import { escapeHtml } from './storageAdapter.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderAtletModalView } from './views/atletModalView.js';
import { renderWeighInView } from './views/weighInView.js';
import { renderExportView } from './views/exportView.js';

const viewRoot = document.getElementById('app-view');
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');
let toastTimer = null;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function openPrintSummary(db) {
  const catMap = new Map(db.categories.map((c) => [c.id, c.name]));
  const win = window.open('', '_blank', 'width=900,height=680');
  if (!win) {
    toast('Izinkan pop-up untuk mencetak rekap.');
    return;
  }

  const rowsHtml = db.athletes
    .map(
      (a) => `
      <tr>
        <td>${escapeHtml(a.name)}</td>
        <td>${escapeHtml(a.nik)}</td>
        <td>${escapeHtml(a.contingent)}</td>
        <td>${escapeHtml(a.registeredCategoryIds.map((id) => catMap.get(id) || id).join(', '))}</td>
        <td>${a.actualWeightKg ?? '-'}</td>
        <td>${escapeHtml(a.weighInStatus)}</td>
      </tr>`
    )
    .join('');

  win.document.write(`
    <!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Rekap Timbang</title>
    <style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}</style>
    </head><body>
      <h2>Rekap Penimbangan — ${escapeHtml(db.eventName)}</h2>
      <table><thead><tr><th>Atlet</th><th>NIK</th><th>Kontingen</th><th>Kelas</th><th>BB (kg)</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <script>window.print();</script>
    </body></html>
  `);
  win.document.close();
}

function render(state) {
  document.getElementById('event-meta').textContent =
    `Event: ${state.db.eventName} (${state.db.eventId})`;

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
  });

  if (state.activeTab === 'dashboard') viewRoot.innerHTML = renderDashboardView(state);
  if (state.activeTab === 'weighin') viewRoot.innerHTML = renderWeighInView(state);
  if (state.activeTab === 'export') viewRoot.innerHTML = renderExportView(state);

  modalRoot.innerHTML = renderAtletModalView(state);
  bindDynamicEvents(state);
}

function bindDynamicEvents(state) {
  document.getElementById('search-input')?.addEventListener('input', (e) => setState({ search: e.target.value }));
  document.getElementById('status-filter')?.addEventListener('change', (e) => setState({ statusFilter: e.target.value }));
  document.getElementById('filter-open')?.addEventListener('change', (e) => setState({ onlyOpen: e.target.checked }));
  document.getElementById('btn-reset-filter')?.addEventListener('click', () =>
    setState({ search: '', statusFilter: 'ALL', onlyOpen: false })
  );
  document.getElementById('btn-add-athlete')?.addEventListener('click', () => setState({ modalAthleteId: 'new' }));
  document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
    if (!confirm('Reset semua data ke seed awal?')) return;
    resetDb();
    toast('Data seed direset.');
  });

  document.querySelectorAll('[data-edit]').forEach((btn) =>
    btn.addEventListener('click', () => setState({ modalAthleteId: btn.dataset.edit }))
  );

  document.querySelectorAll('[data-delete]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const id = btn.dataset.delete;
      if (!confirm('Hapus data atlet ini?')) return;
      updateDb((db) => {
        db.athletes = db.athletes.filter((a) => a.id !== id);
      });
      toast('Atlet dihapus.');
    })
  );

  document.getElementById('btn-close-modal')?.addEventListener('click', () => setState({ modalAthleteId: null }));

  document.getElementById('athlete-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const registeredCategoryIds = fd.getAll('categories');
    const editingId = state.modalAthleteId === 'new' ? null : state.modalAthleteId;
    const prev = editingId ? state.db.athletes.find((a) => a.id === editingId) : null;

    const candidateAthlete = {
      id: editingId || `ATL-${Date.now()}`,
      name: String(fd.get('name') || '').trim(),
      nik: normalizeNik(fd.get('nik')),
      contingent: String(fd.get('contingent') || '').trim(),
      gender: String(fd.get('gender') || 'M'),
      registeredCategoryIds,
      weighInCandidates: prev
        ? prev.weighInCandidates.filter((id) => registeredCategoryIds.includes(id))
        : registeredCategoryIds.slice(0, 1),
      actualWeightKg: prev?.actualWeightKg ?? null,
      weighInStatus: prev?.weighInStatus ?? 'Meleset',
      auditLog: prev?.auditLog ?? [],
    };

    const check = validateRegistration({
      athlete: candidateAthlete,
      athletes: state.db.athletes,
      categories: state.db.categories,
      editingId,
    });

    const errBox = document.getElementById('form-errors');
    if (!check.valid) {
      errBox.textContent = check.errors.join(' ');
      errBox.classList.remove('hidden');
      return;
    }

    updateDb((db) => {
      if (editingId) {
        db.athletes = db.athletes.map((a) => (a.id === editingId ? candidateAthlete : a));
      } else {
        db.athletes.unshift(candidateAthlete);
      }
    });
    setState({ modalAthleteId: null });
    toast('Data atlet tersimpan.');
  });

  document.getElementById('weigh-search')?.addEventListener('input', (e) => setState({ weighSearch: e.target.value }));
  document.getElementById('weigh-status')?.addEventListener('change', (e) => setState({ weighStatusFilter: e.target.value }));

  document.querySelectorAll('[data-toggle-cand]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const [athleteId, catId] = btn.dataset.toggleCand.split(':');
      updateDb((db) => {
        db.athletes = db.athletes.map((a) =>
          a.id === athleteId ? toggleWeighInCandidate(a, catId) : a
        );
      });
    })
  );

  document.querySelectorAll('[data-weigh-save]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const athleteId = btn.dataset.weighSave;
      const athlete = state.db.athletes.find((a) => a.id === athleteId);
      if (!athlete) return;

      const weight = Number(document.querySelector(`[data-weight-input="${athleteId}"]`)?.value);
      const note = String(document.querySelector(`[data-note-input="${athleteId}"]`)?.value || '');
      if (!Number.isFinite(weight) || weight <= 0 || weight > 250) {
        toast('Masukkan berat badan valid (0.1–250 kg).');
        return;
      }

      const nextStatus = evaluateWeighIn({ ...athlete, actualWeightKg: weight }, state.db.categories);
      if (athlete.weighInStatus === 'Valid' && nextStatus !== 'Valid') {
        if (!confirm(`Status akan berubah dari Valid menjadi ${nextStatus}. Lanjutkan?`)) return;
      }

      updateDb((db) => {
        db.athletes = db.athletes.map((a) =>
          a.id === athleteId ? applyWeighIn(a, db.categories, weight, note) : a
        );
      });
      toast('Hasil timbang & audit log tercatat.');
    })
  );

  document.querySelectorAll('[data-audit]').forEach((btn) =>
    btn.addEventListener('click', () => setState({ auditAthleteId: btn.dataset.audit }))
  );
  document.getElementById('btn-close-audit')?.addEventListener('click', () => setState({ auditAthleteId: null }));

  document.getElementById('export-filter')?.addEventListener('change', (e) => setState({ exportFilter: e.target.value }));
  document.getElementById('btn-copy-csv')?.addEventListener('click', async () => {
    const { csv } = buildExportCsv(state.db, state.exportFilter);
    await navigator.clipboard.writeText(csv);
    toast('CSV disalin.');
  });
  document.getElementById('btn-download-csv')?.addEventListener('click', () => {
    const { csv } = buildExportCsv(state.db, state.exportFilter);
    downloadCsvFile(`${state.db.eventId}-${state.exportFilter.toLowerCase()}.csv`, csv);
    toast('CSV diunduh.');
  });
  document.getElementById('btn-print-summary')?.addEventListener('click', () => openPrintSummary(state.db));
}

document.querySelectorAll('.tab').forEach((btn) =>
  btn.addEventListener('click', () => setState({ activeTab: btn.dataset.tab }))
);

subscribe(render);
render(getState());