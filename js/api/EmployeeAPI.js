
const API_URL = 'https://jsonplaceholder.typicode.com/users';

const DEPARTMENTS = ['Engineering','Marketing','Sales','HR','Finance','Design','Operations','Legal','Support','Product'];
const ROLES       = ['Software Engineer','Senior Engineer','Engineering Manager','UX Designer','Product Manager',
                     'Marketing Specialist','Sales Executive','HR Business Partner','Financial Analyst',
                     'Operations Lead','Legal Counsel','Support Specialist','Data Scientist','DevOps Engineer',
                     'Frontend Developer','Backend Developer','QA Engineer','Scrum Master','Director','VP'];
const STATUSES    = ['active','active','active','active','inactive']; // 80% active
const AVATARS     = [
  'https://i.pravatar.cc/60?img=1','https://i.pravatar.cc/60?img=2','https://i.pravatar.cc/60?img=3',
  'https://i.pravatar.cc/60?img=4','https://i.pravatar.cc/60?img=5','https://i.pravatar.cc/60?img=6',
  'https://i.pravatar.cc/60?img=7','https://i.pravatar.cc/60?img=8','https://i.pravatar.cc/60?img=9',
  'https://i.pravatar.cc/60?img=10','https://i.pravatar.cc/60?img=11','https://i.pravatar.cc/60?img=12',
  'https://i.pravatar.cc/60?img=13','https://i.pravatar.cc/60?img=14','https://i.pravatar.cc/60?img=15',
  'https://i.pravatar.cc/60?img=16','https://i.pravatar.cc/60?img=17','https://i.pravatar.cc/60?img=18',
  'https://i.pravatar.cc/60?img=19','https://i.pravatar.cc/60?img=20',
];

/** Seeded pseudo-random (deterministic per index + salt) */
function seeded(index, salt = 0) {
  const x = Math.sin(index * 9301 + salt * 49297 + 233) * 49297;
  return x - Math.floor(x);
}

function pick(arr, index, salt)  { return arr[Math.floor(seeded(index, salt) * arr.length)]; }
function randSalary(index)       { return Math.round((45000 + seeded(index, 7) * 115000) / 500) * 500; }
function randDate(index) {
  const start = new Date(2015, 0, 1).getTime();
  const end   = new Date(2024, 11, 31).getTime();
  return new Date(start + seeded(index, 13) * (end - start)).toISOString().split('T')[0];
}

/**
 * Enrich a raw JSONPlaceholder user into a full employee object.
 */
function enrichUser(user, index) {
  const parts     = user.name.trim().split(' ');
  const firstName = parts[0];
  const lastName  = parts.slice(1).join(' ') || 'Smith';

  return {
    id:         `emp-${index + 1}`,
    firstName,
    lastName,
    email:      user.email.toLowerCase(),
    phone:      user.phone,
    department: pick(DEPARTMENTS, index, 1),
    role:       pick(ROLES,       index, 2),
    salary:     randSalary(index),
    status:     pick(STATUSES,    index, 3),
    location:   `${user.address?.city ?? 'Remote'}, ${user.address?.zipcode ?? ''}`.replace(/,\s*$/, '').trim(),
    company:    user.company?.name ?? 'Acme Corp',
    avatar:     AVATARS[index % AVATARS.length],
    joinDate:   randDate(index),
  };
}

export class EmployeeAPI {

  /**
   * Fetch employees from JSONPlaceholder and expand to `targetCount` records.
   * @param {number} targetCount  Desired number of employees (default 100)
   * @returns {Promise<Object[]>}
   */
  static async fetchUsers(targetCount = 100) {
    const baseUsers = await EmployeeAPI.#get(API_URL);

    // JSONPlaceholder has only 10 users — duplicate & vary to reach targetCount
    const expanded = [];
    for (let i = 0; i < targetCount; i++) {
      const base   = baseUsers[i % baseUsers.length];
      const offset = Math.floor(i / baseUsers.length);
      const user   = offset === 0
        ? base
        : {
            ...base,
            email: `${base.username}${offset}@${base.email.split('@')[1]}`,
            phone: base.phone.replace(/\d/, String((parseInt(base.phone.match(/\d/)[0], 10) + offset) % 10)),
          };
      expanded.push(enrichUser(user, i));
    }

    return expanded;
  }

  /* ── Private HTTP helper ─────────────────────── */

  static async #get(url) {
    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      return await response.json();
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('Request timed out — check your connection.');
      throw new Error(`Failed to load data: ${err.message}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
