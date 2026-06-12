type ReaderProps =
  | { status: 'loading'; fileName: string }
  | { status: 'ready'; html: string }
  | { status: 'editing'; html: string; onDraftChange: (html: string) => void; onSave: () => void; onCancel: () => void }
  | { status: 'error'; message: string; onRetry?: () => void };

export function renderReader(props: ReaderProps): HTMLElement {
  const section = document.createElement('section');
  section.className = 'reader';

  if (props.status === 'error') {
    section.appendChild(renderErrorState(props.message, props.onRetry));
    return section;
  }

  const page = document.createElement('article');
  page.className = 'reader__page';

  if (props.status === 'loading') {
    page.innerHTML = `
      <div class="status" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <span>Reading <strong>${escapeHtml(props.fileName)}</strong>…</span>
      </div>
    `;
  } else {
    const body = document.createElement('div');
    body.className = 'doc';
    // html here has already been sanitized by the parser layer.
    body.innerHTML = props.html;
    wrapTables(body);
    if (props.status === 'editing') {
      body.classList.add('doc--editing');
      body.contentEditable = 'true';
      body.spellcheck = true;
      body.setAttribute('role', 'textbox');
      body.setAttribute('aria-multiline', 'true');
      body.addEventListener('input', () => {
        props.onDraftChange(body.innerHTML);
      });
      body.addEventListener('keydown', event => {
        if ((event.metaKey || event.ctrlKey) && event.key === 's') {
          event.preventDefault();
          props.onSave();
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          props.onCancel();
        }
      });
      queueMicrotask(() => {
        const selection = window.getSelection();
        if (selection && !selection.rangeCount) {
          body.focus();
        }
      });
    }
    page.appendChild(body);
  }

  section.appendChild(page);
  return section;
}

function renderErrorState(message: string, onRetry?: () => void): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'reader__error';
  wrap.setAttribute('role', 'alert');
  wrap.innerHTML = `
    <svg class="reader__error-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2"/>
      <line x1="24" y1="14" x2="24" y2="27" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="24" cy="34" r="1.8" fill="currentColor"/>
    </svg>
    <h2 class="reader__error-title">We couldn't read this document</h2>
    <p class="reader__error-message">${escapeHtml(message)}</p>
    <button class="btn" type="button" data-action="retry">Try another file</button>
  `;

  const retryBtn = wrap.querySelector<HTMLButtonElement>('[data-action="retry"]')!;
  retryBtn.addEventListener('click', () => onRetry?.());
  // Focus the recovery action so keyboard users land on it.
  if (onRetry) queueMicrotask(() => retryBtn.focus());

  return wrap;
}

/**
 * Mammoth emits raw <table>. On a narrow screen, a wide table either crushes
 * its columns or pushes the whole page off-viewport. Wrapping each one in a
 * horizontally-scrollable div lets the table keep its natural column widths
 * and scroll within its own region instead.
 */
function wrapTables(root: HTMLElement): void {
  root.querySelectorAll('table').forEach(table => {
    if (table.parentElement?.classList.contains('table-scroll')) return;
    const wrap = document.createElement('div');
    wrap.className = 'table-scroll';
    table.replaceWith(wrap);
    wrap.appendChild(table);
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
