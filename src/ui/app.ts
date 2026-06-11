import { renderDropzone } from './dropzone';
import { renderReader } from './reader';
import { renderTopbar } from './topbar';
import { installTopbarAutoHide } from './topbar-autohide';
import { parseDocx } from '../parsers/docx';

// Generous ceiling — past this, in-browser parsing reliably degrades regardless
// of device. We can revisit once we've seen real usage.
const MAX_FILE_BYTES = 50 * 1024 * 1024;

// Pre-parse rejections (wrong format, too large) — the user is still at the
// dropzone, so we surface them inline there instead of replacing the canvas.
// Reserved `error` state is only for failures *during* parse, where the user
// was expecting a document and we owe them a full-page explanation.
type State =
  | { kind: 'idle'; rejection?: string }
  | { kind: 'loading'; fileName: string }
  | { kind: 'ready'; fileName: string; html: string }
  | { kind: 'error'; message: string };

export function mountApp(root: HTMLElement) {
  let state: State = { kind: 'idle' };
  // Cleanup for the scroll listener installed while a doc is open. We tear it
  // down on every re-render so it never leaks across state transitions.
  let detachAutoHide: (() => void) | null = null;

  const render = () => {
    if (detachAutoHide) { detachAutoHide(); detachAutoHide = null; }
    root.innerHTML = '';
    const topbar = renderTopbar({
      fileName: 'fileName' in state ? state.fileName : null,
      onReset: () => setState({ kind: 'idle' }),
      onOpen: openFilePicker,
    });
    root.appendChild(topbar);

    switch (state.kind) {
      case 'idle':
        root.appendChild(renderDropzone({
          onFile: handleFile,
          rejection: state.rejection,
          onDismissRejection: () => setState({ kind: 'idle' }),
        }));
        break;
      case 'loading':
        root.appendChild(renderReader({ status: 'loading', fileName: state.fileName }));
        break;
      case 'ready':
        root.appendChild(renderReader({ status: 'ready', html: state.html }));
        // Auto-hide is only meaningful while there's a doc to read. The CSS
        // gates it to mobile widths, so this is a no-op on desktop.
        detachAutoHide = installTopbarAutoHide(topbar);
        break;
      case 'error':
        root.appendChild(renderReader({
          status: 'error',
          message: state.message,
          onRetry: () => setState({ kind: 'idle' }),
        }));
        break;
    }
  };

  const setState = (next: State) => { state = next; render(); };

  const handleFile = async (file: File) => {
    if (!isDocx(file)) {
      setState({
        kind: 'idle',
        rejection: `"${file.name}" isn't a .docx file. Only Word documents are supported right now.`,
      });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setState({
        kind: 'idle',
        rejection: `"${file.name}" is ${formatBytes(file.size)} — larger than the ${formatBytes(MAX_FILE_BYTES)} in-browser limit. Try a smaller file.`,
      });
      return;
    }
    setState({ kind: 'loading', fileName: file.name });
    try {
      const html = await parseDocx(file);
      setState({ kind: 'ready', fileName: file.name, html });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not read this document.';
      setState({ kind: 'error', message });
    }
  };

  const openFilePicker = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) handleFile(file);
    };
    input.click();
  };

  render();
}

function isDocx(file: File): boolean {
  return (
    file.name.toLowerCase().endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
