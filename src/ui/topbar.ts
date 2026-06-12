interface TopbarProps {
  fileName: string | null;
  isEditing: boolean;
  onReset: () => void;
  onOpen: () => void;
  onEdit: () => void;
  onSave: () => void;
  onDownload: () => void;
  onCancelEdit: () => void;
}

export function renderTopbar({
  fileName,
  isEditing,
  onReset,
  onOpen,
  onEdit,
  onSave,
  onDownload,
  onCancelEdit,
}: TopbarProps): HTMLElement {
  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `
    <div class="topbar__brand">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="6" y="3" width="20" height="26" rx="2" fill="currentColor" opacity="0.08"/>
        <rect x="6" y="3" width="20" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <line x1="10" y1="10" x2="22" y2="10" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="10" y1="15" x2="22" y2="15" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="10" y1="20" x2="18" y2="20" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
      <span class="topbar__brand-label">
        <span class="topbar__brand-name">Doc Viewer</span>${
          fileName
            ? `<span class="topbar__filename" title="${escapeAttr(fileName)}">${escapeHtml(fileName)}</span>`
            : ''
        }
      </span>
    </div>
    <div class="topbar__actions">
      <button class="btn" data-action="open">Open file</button>
      ${fileName ? `<button class="btn" data-action="reset">Close</button>` : ''}
      ${fileName ? `<button class="btn" data-action="download">Download</button>` : ''}
      ${
        fileName && !isEditing
          ? `<button class="btn btn--primary" data-action="edit">Edit</button>`
          : ''
      }
      ${
        isEditing
          ? `
            <button class="btn btn--primary" data-action="save">Save</button>
            <button class="btn" data-action="cancel-edit">Cancel</button>
          `
          : ''
      }
    </div>
  `;

  bar.querySelector<HTMLButtonElement>('[data-action="open"]')?.addEventListener('click', onOpen);
  bar.querySelector<HTMLButtonElement>('[data-action="reset"]')?.addEventListener('click', onReset);
  bar.querySelector<HTMLButtonElement>('[data-action="download"]')?.addEventListener('click', onDownload);
  bar.querySelector<HTMLButtonElement>('[data-action="edit"]')?.addEventListener('click', onEdit);
  bar.querySelector<HTMLButtonElement>('[data-action="save"]')?.addEventListener('click', onSave);
  bar.querySelector<HTMLButtonElement>('[data-action="cancel-edit"]')?.addEventListener('click', onCancelEdit);
  return bar;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function escapeAttr(s: string): string {
  return escapeHtml(s);
}
