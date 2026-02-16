
export class TableComponent {
  #tbody;
  #rows     = [];
  #selected = new Set();
  #wrapper;

  onDeleteRequest = null;
  onEditRequest   = null;
  onSortChange    = null;

  constructor() {
    this.#wrapper = document.getElementById('table-wrapper');
    this.#tbody   = document.getElementById('table-body');
    this.#setupSortHeaders();
    this.#setupSelectAll();
  }

  /* ── Public ── */
  setRows(rows) {
    this.#rows = rows;
    this.#selected.clear();
    this.#render();
  }

  show() { this.#wrapper.style.display = ''; }
  hide() { this.#wrapper.style.display = 'none'; }

  setSortState(col, dir) {
    document.querySelectorAll('.emp-table th.sortable').forEach(th => {
      th.classList.remove('asc', 'desc');
      if (th.dataset.col === col) th.classList.add(dir);
    });
  }

  /* ── Render all rows ── */
  #render() {
    if (!this.#rows.length) {
      this.#tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align:center;padding:40px;color:var(--text-3);font-size:13px;">
            No employees found
          </td>
        </tr>`;
      this.#syncSelectAll();
      return;
    }

    this.#tbody.innerHTML = this.#rows.map(e => this.#row(e)).join('');
    this.#attachEvents();
    this.#syncSelectAll();
  }

  /* ── Row template ── */
  #row(emp) {
    const sel       = this.#selected.has(emp.id);
    const statusCls = emp.status === 'active' ? 'badge-active' : 'badge-inactive';
    const avatar    = emp.avatar
      ? `<img src="${emp.avatar}" alt="" loading="lazy" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1px solid var(--border)"/>`
      : `<div class="avatar-initials">${this.#e(emp.initials)}</div>`;

    return `<tr data-id="${emp.id}"${sel ? ' class="selected"' : ''}>
      <td class="td-check"><input type="checkbox" class="row-check" data-id="${emp.id}"${sel ? ' checked' : ''}/></td>
      <td>
        <div class="cell-name">
          ${avatar}
          <span class="emp-name">${this.#e(emp.name)}</span>
        </div>
      </td>
      <td class="td-email">${this.#e(emp.email)}</td>
      <td><span class="dept-tag">${this.#e(emp.department)}</span></td>
      <td class="td-muted">${this.#e(emp.role)}</td>
      <td class="td-salary">${emp.salaryFormatted}</td>
      <td>
        <span class="badge ${statusCls}">
          <span class="badge-dot"></span>${emp.status}
        </span>
      </td>
      <td class="td-date">${emp.joinDateFormatted}</td>
      <td>
        <div class="actions-cell">
          <button class="btn-icon btn-edit" data-id="${emp.id}" title="Edit">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="btn-icon danger btn-delete" data-id="${emp.id}" data-name="${this.#e(emp.name)}" title="Delete">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/>
            </svg>
          </button>
        </div>
      </td>
    </tr>`;
  }

  /* ── Events ── */
  #attachEvents() {
    this.#tbody.querySelectorAll('.row-check').forEach(cb => {
      cb.addEventListener('change', e => {
        const id  = e.target.dataset.id;
        const row = this.#tbody.querySelector(`tr[data-id="${id}"]`);
        if (e.target.checked) { this.#selected.add(id);    row?.classList.add('selected'); }
        else                  { this.#selected.delete(id); row?.classList.remove('selected'); }
        this.#syncSelectAll();
      });
    });

    this.#tbody.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const emp = this.#rows.find(e => e.id === btn.dataset.id);
        if (emp) this.onEditRequest?.(emp);
      });
    });

    this.#tbody.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () =>
        this.onDeleteRequest?.(btn.dataset.id, btn.dataset.name)
      );
    });
  }

  #setupSelectAll() {
    document.getElementById('select-all')?.addEventListener('change', e => {
      if (e.target.checked) this.#rows.forEach(r => this.#selected.add(r.id));
      else this.#selected.clear();
      this.#render();
    });
  }

  #syncSelectAll() {
    const chk = document.getElementById('select-all');
    if (!chk) return;
    const all  = this.#rows.length > 0 && this.#rows.every(r => this.#selected.has(r.id));
    const some = this.#rows.some(r => this.#selected.has(r.id));
    chk.checked       = all;
    chk.indeterminate = !all && some;
  }

  #setupSortHeaders() {
    document.querySelectorAll('.emp-table th.sortable').forEach(th => {
      th.addEventListener('click', () => this.onSortChange?.(th.dataset.col));
    });
  }

  #e(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
