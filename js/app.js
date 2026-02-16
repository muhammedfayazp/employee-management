/**
 * app.js — Main application bootstrap
 * API: https://jsonplaceholder.typicode.com/users
 */
import { DataService }         from './services/DataService.js';
import { TableComponent }      from './components/TableComponent.js';
import { SearchComponent }     from './components/SearchComponent.js';
import { PaginationComponent } from './components/PaginationComponent.js';
import { showToast, downloadFile } from './utils/helpers.js';

function formatSalaryCompact(v) {
  if (v >= 1_000_000) return `$${(v/1_000_000).toFixed(1)}M`;
  if (v >= 1_000)     return `$${Math.round(v/1_000)}k`;
  return `$${v}`;
}

class App {
  #svc   = new DataService();
  #table = new TableComponent();
  #srch  = new SearchComponent();
  #page  = new PaginationComponent();

  #modalMode = 'create';
  #editingId = null;
  #deleteId  = null;

  async init() {
    this.#showLoading(true);
    try {
      await this.#svc.loadFromAPI(100);
    } catch (err) {
      this.#showLoading(false);
      this.#showError(`Could not load data: ${err.message}`);
      return;
    }
    this.#showLoading(false);

    // Subscribe to state changes
    this.#svc.subscribe((result, state, collection) => this.#render(result, state, collection));

    // Wire component callbacks
    this.#table.onSortChange    = col        => this.#svc.setSort(col);
    this.#table.onDeleteRequest = (id, name) => this.#openDeleteModal(id, name);
    this.#table.onEditRequest   = emp        => this.#openEditModal(emp);

    this.#srch.onSearch = term => this.#svc.setSearch(term);

    this.#page.onPageChange     = p => this.#svc.setPage(p);
    this.#page.onPageSizeChange = s => this.#svc.setPageSize(s);

    this.#setupToolbar();
    this.#setupModals();
    this.#setupExports();

    // Trigger first render
    this.#render(this.#svc.query(), this.#svc.state, this.#svc.collection);
  }

  /* ── Render ── */
  #render(result, state, collection) {
    const { rows, total, pageCount, page } = result;

    // Table / empty state
    const tw = document.getElementById('table-wrapper');
    const es = document.getElementById('empty-state');
    if (rows.length > 0) {
      tw.style.display = ''; es.style.display = 'none';
      this.#table.setSortState(state.sortCol, state.sortDir);
      this.#table.setRows(rows);
    } else {
      tw.style.display = 'none'; es.style.display = '';
    }

    // Result count
    this.#srch.updateCount(collection.size, total);

    // Pagination
    if (total > 0) this.#page.render({ page, pageCount, total, pageSize: state.pageSize });
    else           this.#page.hide();
  }

  /* ── Toolbar (search + dropdowns) ── */
  #setupToolbar() {
    // Department dropdown
    document.getElementById('filter-department')?.addEventListener('change', e => {
      const val = e.target.value;
      this.#svc.setDepartments(val ? [val] : []);
    });

    // Status dropdown
    document.getElementById('filter-status')?.addEventListener('change', e => {
      this.#svc.setStatus(e.target.value || 'all');
    });

    // Salary apply
    document.getElementById('btn-apply-salary')?.addEventListener('click', () => {
      const min = document.getElementById('salary-min')?.value;
      const max = document.getElementById('salary-max')?.value;
      this.#svc.setSalaryRange(min || null, max || null);
    });

    // Clear all
    document.getElementById('btn-clear-filters')?.addEventListener('click',  () => this.#clearAll());
    document.getElementById('btn-empty-clear')?.addEventListener('click',    () => this.#clearAll());
    document.getElementById('btn-retry')?.addEventListener('click',          () => location.reload());
  }

  #clearAll() {
    this.#svc.clearFilters();
    this.#srch.setValue('');
    const deptSel   = document.getElementById('filter-department');
    const statusSel = document.getElementById('filter-status');
    if (deptSel)   deptSel.value   = '';
    if (statusSel) statusSel.value = '';
    document.getElementById('salary-min') && (document.getElementById('salary-min').value = '');
    document.getElementById('salary-max') && (document.getElementById('salary-max').value = '');
    showToast('Filters cleared.', 'info');
  }

  /* ── Modals ── */
  #setupModals() {
    document.getElementById('btn-add-employee')?.addEventListener('click', () => this.#openCreateModal());
    document.getElementById('modal-close')?.addEventListener('click',   () => this.#closeModal());
    document.getElementById('modal-cancel')?.addEventListener('click',  () => this.#closeModal());
    document.getElementById('modal-overlay')?.addEventListener('click', e => {
      if (e.target.id === 'modal-overlay') this.#closeModal();
    });
    document.getElementById('employee-form')?.addEventListener('submit', e => {
      e.preventDefault(); this.#handleSubmit(e.target);
    });

    document.getElementById('delete-close')?.addEventListener('click',   () => this.#closeDelete());
    document.getElementById('delete-cancel')?.addEventListener('click',  () => this.#closeDelete());
    document.getElementById('delete-confirm')?.addEventListener('click', () => this.#confirmDelete());
    document.getElementById('delete-overlay')?.addEventListener('click', e => {
      if (e.target.id === 'delete-overlay') this.#closeDelete();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { this.#closeModal(); this.#closeDelete(); }
    });
  }

  #openCreateModal() {
    this.#modalMode = 'create'; this.#editingId = null;
    document.getElementById('employee-form').reset();
    this.#clearErrors();
    document.getElementById('modal-title').textContent  = 'New Employee';
    document.getElementById('modal-submit').textContent = 'Create Employee';
    document.getElementById('modal-overlay').style.display = '';
    document.getElementById('f-firstName').focus();
  }

  #openEditModal(emp) {
    this.#modalMode = 'edit'; this.#editingId = emp.id;
    this.#clearErrors();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    set('f-firstName', emp.firstName); set('f-lastName',  emp.lastName);
    set('f-email',     emp.email);     set('f-department',emp.department);
    set('f-role',      emp.role);      set('f-salary',    emp.salary);
    set('f-status',    emp.status);    set('f-phone',     emp.phone);
    set('f-location',  emp.location);
    document.getElementById('modal-title').textContent  = 'Edit Employee';
    document.getElementById('modal-submit').textContent = 'Save Changes';
    document.getElementById('modal-overlay').style.display = '';
    document.getElementById('f-firstName').focus();
  }

  #closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
    this.#clearErrors();
  }

  #clearErrors() {
    document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
    document.querySelectorAll('.input-field.error').forEach(el => el.classList.remove('error'));
  }

  #handleSubmit(form) {
    this.#clearErrors();
    const raw = Object.fromEntries(new FormData(form).entries());
    raw.salary = Number(raw.salary);
    try {
      if (this.#modalMode === 'create') {
        const emp = this.#svc.createEmployee(raw);
        this.#closeModal();
        // Reset toolbar UI so the new employee is not hidden by active filters
        this.#srch.setValue('');
        const deptSel   = document.getElementById('filter-department');
        const statusSel = document.getElementById('filter-status');
        if (deptSel)   deptSel.value   = '';
        if (statusSel) statusSel.value = '';
        showToast(`${emp.name} added.`, 'success');
      } else {
        const emp = this.#svc.updateEmployee(this.#editingId, raw);
        this.#closeModal();
        showToast(`${emp.name} updated.`, 'success');
      }
    } catch (err) {
      if (err.errors) {
        Object.entries(err.errors).forEach(([f, msg]) => {
          const e = document.getElementById(`err-${f}`);
          const i = document.getElementById(`f-${f}`);
          if (e) e.textContent = msg;
          if (i) i.classList.add('error');
        });
      } else { showToast(err.message, 'error'); }
    }
  }

  #openDeleteModal(id, name) {
    this.#deleteId = id;
    document.getElementById('delete-name').textContent      = name;
    document.getElementById('delete-overlay').style.display = '';
  }
  #closeDelete() {
    this.#deleteId = null;
    document.getElementById('delete-overlay').style.display = 'none';
  }
  #confirmDelete() {
    if (!this.#deleteId) return;
    const emp  = this.#svc.collection.get(this.#deleteId);
    const name = emp?.name ?? 'Employee';
    try { this.#svc.deleteEmployee(this.#deleteId); showToast(`${name} removed.`, 'success'); }
    catch (err) { showToast(err.message, 'error'); }
    finally { this.#closeDelete(); }
  }

  /* ── Exports ── */
  #setupExports() {
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      try {
        downloadFile(this.#svc.exportCSV(), `employees-${today()}.csv`, 'text/csv');
        showToast('CSV exported.', 'success');
      } catch (e) { showToast('Export failed.', 'error'); }
    });
    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      try {
        downloadFile(this.#svc.exportJSON(), `employees-${today()}.json`, 'application/json');
        showToast('JSON exported.', 'success');
      } catch (e) { showToast('Export failed.', 'error'); }
    });
  }

  /* ── UI state helpers ── */
  #showLoading(v) {
    document.getElementById('loading-state').style.display = v ? '' : 'none';
    document.getElementById('table-wrapper').style.display = 'none';
    document.getElementById('empty-state').style.display   = 'none';
    document.getElementById('error-state').style.display   = 'none';
  }
  #showError(msg) {
    document.getElementById('error-state').style.display   = '';
    document.getElementById('loading-state').style.display = 'none';
    document.getElementById('error-message').textContent   = msg;
  }
}

function today() { return new Date().toISOString().slice(0, 10); }

const app = new App();
app.init().catch(err => {
  console.error(err);
  document.getElementById('loading-state').style.display = 'none';
  document.getElementById('error-state').style.display   = '';
  document.getElementById('error-message').textContent   = 'App failed to start: ' + err.message;
});
