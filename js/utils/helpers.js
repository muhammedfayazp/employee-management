
/* ── Toast notifications ─────────────────────── */

const toastContainer = () => document.getElementById('toast-container');

/**
 * Show a transient toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'} [type='info']
 * @param {number} [duration=3500]
 */
export function showToast(message, type = 'info', duration = 3500) {
  const container = toastContainer();
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span style="font-size:16px">${TYPE_ICONS[type]}</span>
    <span style="flex:1">${message}</span>
    <button class="btn-icon" onclick="this.closest('.toast').remove()" style="flex-shrink:0">✕</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

const TYPE_ICONS = { success: '✓', error: '✕', info: 'ℹ' };

/* ── File download ───────────────────────────── */

/**
 * Trigger a browser file download.
 * @param {string} content    - File content
 * @param {string} filename   - Suggested file name
 * @param {string} mimeType   - MIME type string
 */
export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/* ── Number / string formatters ──────────────── */

/**
 * Format a number as a compact currency string (e.g. $85k).
 * @param {number} value
 * @returns {string}
 */
export function formatSalaryCompact(value) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000)     return `$${Math.round(value / 1_000)}k`;
  return `$${value}`;
}

/**
 * Capitalise the first letter of a string.
 * @param {string} str
 * @returns {string}
 */
export function capitalise(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : '';
}

/* ── DOM helpers ─────────────────────────────── */

/**
 * Convenience querySelector that throws if the element isn't found.
 * @param {string} selector
 * @param {Element} [context=document]
 * @returns {Element}
 */
export function qs(selector, context = document) {
  const el = context.querySelector(selector);
  if (!el) throw new Error(`Element not found: ${selector}`);
  return el;
}

/**
 * Show a DOM element (removes display:none).
 * @param {Element|null} el
 */
export function show(el) { if (el) el.style.display = ''; }

/**
 * Hide a DOM element (sets display:none).
 * @param {Element|null} el
 */
export function hide(el) { if (el) el.style.display = 'none'; }

/* ── Debounce ────────────────────────────────── */

/**
 * Returns a debounced version of `fn`.
 * @param {Function} fn
 * @param {number} delay  - ms
 * @returns {Function}
 */
export function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/* ── Date helpers ────────────────────────────── */

/**
 * Generate a random ISO date string between two dates.
 * @param {Date} start
 * @param {Date} end
 * @returns {string} ISO date string
 */
export function randomDate(start = new Date(2015, 0, 1), end = new Date()) {
  const t = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(t).toISOString().split('T')[0];
}
