import { EmployeeAPI }       from '../api/EmployeeAPI.js';
import { Employee }           from '../models/Employee.js';
import { EmployeeCollection } from '../models/EmployeeCollection.js';

export class DataService {
  collection = new EmployeeCollection();

  state = {
    search:      '',
    departments: [],
    status:      'all',
    salaryMin:   null,
    salaryMax:   null,
    sortCol:     'firstName',
    sortDir:     'asc',
    page:        1,
    pageSize:    25,
  };

  #listeners = new Set();

  /* ── Init ── */
  async loadFromAPI(count = 100) {
    const rawUsers  = await EmployeeAPI.fetchUsers(count);
    const employees = rawUsers.map(u => new Employee(u));
    // Wire onChange BEFORE setAll so the first notify has a handler
    this.collection.onChange(() => this.#emit());
    this.collection.setAll(employees);
  }

  /* ── CRUD ── */
  createEmployee(formData) {
    const emp = new Employee(formData);
    const { valid, errors } = emp.validate();
    if (!valid) throw Object.assign(new Error('Validation failed'), { errors });

    // Reset to page 1 and clear search so new employee is always visible
    this.state.page   = 1;
    this.state.search = '';

    this.collection.add(emp); // triggers onChange → #emit
    return emp;
  }

  updateEmployee(id, patch) {
    // Coerce salary
    if (patch.salary !== undefined) patch.salary = Number(patch.salary);
    const updated = this.collection.update(id, patch);
    if (!updated) throw new Error(`Employee ${id} not found.`);
    return updated;
  }

  deleteEmployee(id) {
    if (!this.collection.remove(id)) throw new Error(`Employee ${id} not found.`);
    // Step back a page if current page is now empty
    const result = this.query();
    if (result.rows.length === 0 && this.state.page > 1) {
      this.state.page -= 1;
      this.#emit();
    }
  }

  /* ── Queries ── */
  query()    { return this.collection.query(this.state); }
  queryAll() { return this.collection.query({ ...this.state, page: 1, pageSize: 0 }); }

  /* ── State mutations ── */
  setSearch(term)       { this.state.search = term;              this.state.page = 1; this.#emit(); }
  setStatus(status)     { this.state.status = status;            this.state.page = 1; this.#emit(); }
  setDepartments(depts) { this.state.departments = [...depts];   this.state.page = 1; this.#emit(); }
  setPage(page)         { this.state.page = page;                this.#emit(); }
  setPageSize(size)     { this.state.pageSize = Number(size);    this.state.page = 1; this.#emit(); }

  setSalaryRange(min, max) {
    this.state.salaryMin = min != null && min !== '' ? Number(min) : null;
    this.state.salaryMax = max != null && max !== '' ? Number(max) : null;
    this.state.page = 1;
    this.#emit();
  }

  setSort(col) {
    this.state.sortDir = this.state.sortCol === col
      ? (this.state.sortDir === 'asc' ? 'desc' : 'asc')
      : 'asc';
    this.state.sortCol = col;
    this.state.page = 1;
    this.#emit();
  }

  clearFilters() {
    Object.assign(this.state, {
      search: '', departments: [], status: 'all',
      salaryMin: null, salaryMax: null, page: 1,
    });
    this.#emit();
  }

  /* ── Export ── */
  exportCSV() {
    const { rows } = this.queryAll();
    const header   = ['ID','First Name','Last Name','Email','Phone','Department','Role','Salary','Status','Location','Company','Join Date'];
    const csvRows  = rows.map(e => e.toCSVRow().map(v => `"${String(v ?? '').replace(/"/g, '""')}"`));
    return [header.join(','), ...csvRows.map(r => r.join(','))].join('\n');
  }

  exportJSON() {
    const { rows } = this.queryAll();
    return JSON.stringify(rows.map(e => e.toJSON()), null, 2);
  }

  /* ── Subscriptions ── */
  subscribe(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #emit() {
    const result = this.query();
    for (const fn of this.#listeners) fn(result, this.state, this.collection);
  }
}
