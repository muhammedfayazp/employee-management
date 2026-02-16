import { Employee } from './Employee.js';

export class EmployeeCollection {
  #items  = [];
  #onChange = null;

  constructor(employees = []) {
    this.#items = employees.map(e => e instanceof Employee ? e : new Employee(e));
  }

  /* ── Subscription ────────────────────────────── */
  onChange(fn) { this.#onChange = fn; }
  #notify()    { this.#onChange?.(this); }

  /* ── Mutation ────────────────────────────────── */
  add(employee) {
    const emp = employee instanceof Employee ? employee : new Employee(employee);
    this.#items.unshift(emp);
    this.#notify();
    return emp;
  }

  update(id, patch) {
    const idx = this.#items.findIndex(e => e.id === id);
    if (idx === -1) return null;
    Object.assign(this.#items[idx], patch);
    // Re-coerce salary to number in case it came from a form string
    this.#items[idx].salary = Number(this.#items[idx].salary) || 0;
    this.#notify();
    return this.#items[idx];
  }

  remove(id) {
    const before = this.#items.length;
    this.#items = this.#items.filter(e => e.id !== id);
    const removed = this.#items.length !== before;
    if (removed) this.#notify();
    return removed;
  }

  setAll(employees) {
    this.#items = employees.map(e => e instanceof Employee ? e : new Employee(e));
    this.#notify();
  }

  /* ── Read ────────────────────────────────────── */
  get size()    { return this.#items.length; }
  get all()     { return [...this.#items]; }
  get(id)       { return this.#items.find(e => e.id === id) ?? null; }

  get departments() {
    return [...new Set(this.#items.map(e => e.department))].sort();
  }

  get departmentCounts() {
    return this.#items.reduce((acc, e) => {
      acc[e.department] = (acc[e.department] ?? 0) + 1;
      return acc;
    }, {});
  }

  get activeCount()   { return this.#items.filter(e => e.status === 'active').length; }
  get averageSalary() {
    if (!this.#items.length) return 0;
    return Math.round(this.#items.reduce((s, e) => s + e.salary, 0) / this.#items.length);
  }

  /* ── Query ───────────────────────────────────── */
  query({
    search      = '',
    departments = [],
    status      = 'all',
    salaryMin   = null,
    salaryMax   = null,
    sortCol     = 'firstName',
    sortDir     = 'asc',
    page        = 1,
    pageSize    = 25,
  } = {}) {
    let items = [...this.#items];

    if (status !== 'all')      items = items.filter(e => e.status === status);
    if (departments.length)    items = items.filter(e => departments.includes(e.department));
    if (salaryMin != null)     items = items.filter(e => e.salary >= salaryMin);
    if (salaryMax != null)     items = items.filter(e => e.salary <= salaryMax);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(e =>
        e.name.toLowerCase().includes(q)       ||
        e.email.toLowerCase().includes(q)      ||
        e.department.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q)       ||
        e.location.toLowerCase().includes(q)
      );
    }

    items = this.#sort(items, sortCol, sortDir);

    const total     = items.length;
    const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
    const safePage  = Math.max(1, Math.min(page, pageCount));

    if (pageSize > 0) {
      const start = (safePage - 1) * pageSize;
      items = items.slice(start, start + pageSize);
    }

    return { rows: items, total, pageCount, page: safePage };
  }

  #sort(items, col, dir) {
    const factor = dir === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      let va = col === 'name' ? a.name : (a[col] ?? '');
      let vb = col === 'name' ? b.name : (b[col] ?? '');
      if (typeof va === 'string') return factor * va.localeCompare(vb);
      if (typeof va === 'number') return factor * (va - vb);
      return 0;
    });
  }

  /* ── Export ──────────────────────────────────── */
  toJSON() { return this.#items.map(e => e.toJSON()); }
}
