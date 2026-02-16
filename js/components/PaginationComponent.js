export class PaginationComponent {
  #container;

  /** @type {(page: number) => void} */
  onPageChange = null;

  /** @type {(size: number) => void} */
  onPageSizeChange = null;

  constructor() {
    this.#container = document.getElementById('pagination-component');
  }

  /* ── Public ──────────────────────────────────── */

  /**
   * Render the pagination bar.
   * @param {{ page: number, pageCount: number, total: number, pageSize: number }} opts
   */
  render({ page, pageCount, total, pageSize }) {
    if (pageCount <= 1 && total <= pageSize) {
      this.#container.style.display = 'none';
      return;
    }

    this.#container.style.display = '';
    this.#container.innerHTML     = this.#buildHTML(page, pageCount, total, pageSize);
    this.#attachEvents();
  }

  hide() { this.#container.style.display = 'none'; }

  /* ── Private ─────────────────────────────────── */

  #buildHTML(page, pageCount, total, pageSize) {
    const from    = Math.min((page - 1) * pageSize + 1, total);
    const to      = Math.min(page * pageSize, total);
    const pages   = this.#pageNumbers(page, pageCount);

    const pageButtons = pages.map(p => {
      if (p === '…') return `<span class="page-btn" style="border:none;background:none;color:var(--text-3)">…</span>`;
      return `<button class="page-btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }).join('');

    const sizeOptions = [10, 25, 50, 100].map(n =>
      `<option value="${n}" ${n === pageSize ? 'selected' : ''}>${n} / page</option>`
    ).join('');

    return `
      <span class="pagination-info">${from}–${to} of ${total.toLocaleString()} employees</span>
      <div class="pagination-controls">
        <button class="page-btn" id="pg-prev" ${page <= 1 ? 'disabled' : ''} title="Previous page">‹</button>
        ${pageButtons}
        <button class="page-btn" id="pg-next" ${page >= pageCount ? 'disabled' : ''} title="Next page">›</button>
        <select class="page-size-select" id="page-size">${sizeOptions}</select>
      </div>`;
  }

  #attachEvents() {
    this.#container.querySelectorAll('.page-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', () => this.onPageChange?.(Number(btn.dataset.page)));
    });

    this.#container.querySelector('#pg-prev')?.addEventListener('click', () => {
      const cur = this.#currentPage();
      if (cur > 1) this.onPageChange?.(cur - 1);
    });

    this.#container.querySelector('#pg-next')?.addEventListener('click', () => {
      this.onPageChange?.(this.#currentPage() + 1);
    });

    this.#container.querySelector('#page-size')?.addEventListener('change', e => {
      this.onPageSizeChange?.(Number(e.target.value));
    });
  }

  #currentPage() {
    const active = this.#container.querySelector('.page-btn.active');
    return active ? Number(active.textContent) : 1;
  }

  /** Generate compact page numbers with ellipsis */
  #pageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const pages = new Set([1, 2, current - 1, current, current + 1, total - 1, total].filter(p => p >= 1 && p <= total));
    const sorted = [...pages].sort((a, b) => a - b);

    const result = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('…');
      result.push(sorted[i]);
    }
    return result;
  }
}
