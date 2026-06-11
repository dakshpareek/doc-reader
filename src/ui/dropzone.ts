interface DropzoneProps {
  onFile: (file: File) => void;
  rejection?: string;
  onDismissRejection?: () => void;
}

export function renderDropzone({ onFile, rejection, onDismissRejection }: DropzoneProps): HTMLElement {
  const wrap = document.createElement('section');
  wrap.className = 'dropzone';
  wrap.innerHTML = `
    <div class="dropzone__inner">
      <div class="dropzone__card${rejection ? ' is-rejected' : ''}" tabindex="0" role="button" aria-label="Upload a .docx file">
        <h1 class="dropzone__title">Drop a Word document to read it</h1>
        <p class="dropzone__subtitle">
          Open <strong>.docx</strong> files instantly in your browser. Nothing is uploaded —
          your file stays on your device.
        </p>
        <button class="btn" type="button" data-action="pick">Choose a file</button>
        <p class="dropzone__hint">or drag &amp; drop anywhere</p>
      </div>
      ${rejection ? renderRejection(rejection) : ''}
    </div>
  `;

  const card = wrap.querySelector<HTMLDivElement>('.dropzone__card')!;
  const pickBtn = wrap.querySelector<HTMLButtonElement>('[data-action="pick"]')!;

  const openPicker = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) onFile(file);
    };
    input.click();
  };

  pickBtn.addEventListener('click', e => { e.stopPropagation(); openPicker(); });
  card.addEventListener('click', openPicker);
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); }
  });

  // Drag-drop on the whole window so users don't have to aim precisely.
  const onDragOver = (e: DragEvent) => { e.preventDefault(); card.classList.add('is-dragover'); };
  const onDragLeave = () => card.classList.remove('is-dragover');
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    card.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  };

  window.addEventListener('dragover', onDragOver);
  window.addEventListener('dragleave', onDragLeave);
  window.addEventListener('drop', onDrop);

  // Esc dismisses an active rejection banner.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && rejection && onDismissRejection) {
      e.preventDefault();
      onDismissRejection();
    }
  };
  window.addEventListener('keydown', onKey);

  // Dismiss button on the rejection banner.
  wrap.querySelector<HTMLButtonElement>('[data-action="dismiss"]')
    ?.addEventListener('click', () => onDismissRejection?.());

  // Best-effort cleanup if the node is removed from the DOM.
  const observer = new MutationObserver(() => {
    if (!document.body.contains(wrap)) {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('keydown', onKey);
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Move focus to the action button when a rejection appears, so the user's
  // next Enter/Space picks a new file rather than retriggering the last action.
  if (rejection) {
    queueMicrotask(() => pickBtn.focus());
  }

  return wrap;
}

function renderRejection(message: string): string {
  return `
    <div class="rejection" role="alert" aria-live="polite">
      <svg class="rejection__icon" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <line x1="10" y1="6" x2="10" y2="11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="10" cy="14" r="0.9" fill="currentColor"/>
      </svg>
      <p class="rejection__message">${escapeHtml(message)}</p>
      <button class="rejection__dismiss" type="button" data-action="dismiss" aria-label="Dismiss">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <line x1="4" y1="4" x2="12" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="12" y1="4" x2="4" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  `;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
