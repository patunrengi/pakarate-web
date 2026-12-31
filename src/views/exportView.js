import { buildExportCsv } from '../exportNproCsv.js';
import { escapeHtml } from '../storageAdapter.js';

export function renderExportView(state) {
  const { db, exportFilter } = state;
  const { csv, rowCount } = buildExportCsv(db, exportFilter);

  return `
    <section class="card">
      <div class="toolbar">
        <div>
          <h3>Ekspor CSV & Cetak Rekap</h3>
          <p class="muted">Pratinjau baris: <strong>${rowCount}</strong> atlet</p>
        </div>
        <div class="row">
          <select id="export-filter">
            <option value="ALL" ${exportFilter === 'ALL' ? 'selected' : ''}>Semua Atlet</option>
            <option value="Valid" ${exportFilter === 'Valid' ? 'selected' : ''}>Hanya Status Valid</option>
          </select>
          <button id="btn-copy-csv">Salin CSV</button>
          <button id="btn-download-csv" class="primary">Unduh CSV</button>
          <button id="btn-print-summary">Cetak Rekap</button>
        </div>
      </div>
      <pre class="csv-box">${escapeHtml(csv)}</pre>
    </section>
  `;
}