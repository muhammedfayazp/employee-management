export class SearchComponent {
  #input;
  #countEl;
  #clearBtn;
  #timer = null;

  onSearch = null;

  constructor() {
    this.#input    = document.getElementById('search-input');
    this.#countEl  = document.getElementById('search-count');
    this.#clearBtn = document.getElementById('btn-clear-search');

    this.#input?.addEventListener('input', () => {
      this.#toggleClear();
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => this.onSearch?.(this.#input.value.trim()), 220);
    });

    this.#clearBtn?.addEventListener('click', () => {
      this.clear();
      this.onSearch?.('');
    });
  }

  updateCount(total, filtered) {
    if (!this.#countEl) return;
    const term = this.#input?.value.trim();
    this.#countEl.textContent = term
      ? `${filtered.toLocaleString()} of ${total.toLocaleString()} employees`
      : `${total.toLocaleString()} employees`;
  }

  setValue(val) {
    if (this.#input) this.#input.value = val;
    this.#toggleClear();
  }

  clear() {
    if (this.#input) this.#input.value = '';
    this.#toggleClear();
    if (this.#countEl) this.#countEl.textContent = '';
  }

  #toggleClear() {
    if (this.#clearBtn)
      this.#clearBtn.style.display = this.#input?.value ? '' : 'none';
  }
}
