export class Employee {
  constructor(data = {}) {
    this.id         = data.id         ?? crypto.randomUUID();
    this.firstName  = (data.firstName ?? '').trim();
    this.lastName   = (data.lastName  ?? '').trim();
    this.email      = (data.email     ?? '').toLowerCase().trim();
    this.phone      = data.phone      ?? '';
    this.department = data.department ?? Employee.#randomDept();
    this.role       = data.role       ?? Employee.#randomRole();
    this.salary     = Number(data.salary) || Employee.#randomSalary();
    this.status     = data.status     ?? 'active';
    this.location   = data.location   ?? 'Remote';
    this.company    = data.company    ?? '';
    this.avatar     = data.avatar     ?? null;
    this.joinDate   = data.joinDate   ?? Employee.#randomJoinDate();
    this._createdAt = data._createdAt ?? Date.now();
  }

  get name() {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  get initials() {
    const f = this.firstName?.[0] ?? '';
    const l = this.lastName?.[0]  ?? '';
    return (f + l).toUpperCase() || '?';
  }

  get salaryFormatted() {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD', maximumFractionDigits: 0,
    }).format(this.salary);
  }

  get joinDateFormatted() {
    const d = new Date(this.joinDate);
    if (isNaN(d)) return this.joinDate ?? '—';
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  toJSON() {
    return {
      id: this.id, firstName: this.firstName, lastName: this.lastName,
      email: this.email, phone: this.phone, department: this.department,
      role: this.role, salary: this.salary, status: this.status,
      location: this.location, company: this.company, avatar: this.avatar,
      joinDate: this.joinDate,
    };
  }

  toCSVRow() {
    return [
      this.id, this.firstName, this.lastName, this.email, this.phone,
      this.department, this.role, this.salary, this.status,
      this.location, this.company, this.joinDate,
    ];
  }

  validate() {
    const errors = {};
    if (!this.firstName.trim()) errors.firstName  = 'First name is required.';
    if (!this.lastName.trim())  errors.lastName   = 'Last name is required.';
    if (!this.email.trim())     errors.email      = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email))
                                errors.email      = 'Invalid email address.';
    if (!this.department)       errors.department = 'Department is required.';
    if (!this.role.trim())      errors.role       = 'Role is required.';
    if (!this.salary || this.salary < 0)
                                errors.salary     = 'Enter a valid salary.';
    return { valid: Object.keys(errors).length === 0, errors };
  }

  static #DEPARTMENTS = [
    'Engineering','Marketing','Sales','HR','Finance',
    'Design','Operations','Legal','Support','Product',
  ];
  static #ROLES = [
    'Software Engineer','Senior Engineer','Engineering Manager','UX Designer',
    'Product Manager','Marketing Specialist','Sales Executive','HR Business Partner',
    'Financial Analyst','Operations Lead','Legal Counsel','Support Specialist',
    'Data Scientist','DevOps Engineer','Director','VP',
  ];

  static #randomDept()   { return Employee.#DEPARTMENTS[Math.floor(Math.random() * Employee.#DEPARTMENTS.length)]; }
  static #randomRole()   { return Employee.#ROLES[Math.floor(Math.random() * Employee.#ROLES.length)]; }
  static #randomSalary() { return Math.round((45000 + Math.random() * 115000) / 500) * 500; }
  static #randomJoinDate() {
    const start = new Date(2015, 0, 1).getTime();
    return new Date(start + Math.random() * (Date.now() - start)).toISOString().split('T')[0];
  }

  static get DEPARTMENTS() { return [...Employee.#DEPARTMENTS]; }
  static get ROLES()       { return [...Employee.#ROLES]; }
}
