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
  | { kind: 'editing'; fileName: string; html: string; draftHtml: string }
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
      isEditing: state.kind === 'editing',
      onReset: () => (state.kind === 'editing' ? cancelEditing() : setState({ kind: 'idle' })),
      onOpen: openFilePicker,
      onEdit: startEditing,
      onSave: saveDraft,
      onDownload: downloadCurrentDocument,
      onCancelEdit: cancelEditing,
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
        root.appendChild(renderReader({
          status: 'ready',
          html: state.html,
        }));
        // Auto-hide is only meaningful while there's a doc to read. The CSS
        // gates it to mobile widths, so this is a no-op on desktop.
        detachAutoHide = installTopbarAutoHide(topbar);
        break;
      case 'editing':
        root.appendChild(renderReader({
          status: 'editing',
          html: state.draftHtml,
          onDraftChange: updateDraft,
          onSave: saveDraft,
          onCancel: cancelEditing,
        }));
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

  const draftKey = (fileName: string) => `doc-viewer:draft:${fileName}`;

  const startEditing = () => {
    if (state.kind !== 'ready') return;
    const storedDraft = sessionStorage.getItem(draftKey(state.fileName));
    setState({
      kind: 'editing',
      fileName: state.fileName,
      html: state.html,
      draftHtml: storedDraft ?? state.html,
    });
  };

  const updateDraft = (draftHtml: string) => {
    if (state.kind !== 'editing') return;
    state = {
      kind: 'editing',
      fileName: state.fileName,
      html: state.html,
      draftHtml,
    };
    sessionStorage.setItem(draftKey(state.fileName), draftHtml);
  };

  const saveDraft = () => {
    if (state.kind !== 'editing') return;
    sessionStorage.removeItem(draftKey(state.fileName));
    setState({
      kind: 'ready',
      fileName: state.fileName,
      html: state.draftHtml,
    });
  };

  const cancelEditing = () => {
    if (state.kind !== 'editing') return;
    sessionStorage.removeItem(draftKey(state.fileName));
    setState({
      kind: 'ready',
      fileName: state.fileName,
      html: state.html,
    });
  };

  const downloadCurrentDocument = () => {
    if (state.kind !== 'ready' && state.kind !== 'editing') return;

    const fileName = state.fileName.replace(/\.docx$/i, '');
    const html = state.kind === 'editing' ? state.draftHtml : state.html;
    const exportHtml = buildStandaloneHtml({
      title: state.fileName,
      bodyHtml: html,
    });
    const blob = new Blob([exportHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}${state.kind === 'editing' ? '-edited' : ''}.html`;
    link.rel = 'noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    queueMicrotask(() => URL.revokeObjectURL(url));
  };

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
      sessionStorage.removeItem(draftKey(file.name));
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

function buildStandaloneHtml({ title, bodyHtml }: { title: string; bodyHtml: string }): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <style>
      :root {
        --paper: #fdfaf4;
        --ink: #2a2520;
        --ink-soft: #6b5f55;
        --rule: #e8dfd1;
        --accent: #8b5a2b;
        --bg: #f3ede2;
        --serif: 'Fraunces', Georgia, 'Times New Roman', serif;
        --sans: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
        --radius: 6px;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --paper: #1f1b16;
          --ink: #ece3d4;
          --ink-soft: #a39684;
          --rule: #3a322a;
          --accent: #d4a373;
          --bg: #15120e;
        }
      }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: var(--sans);
      }
      body {
        padding: 32px 16px 80px;
      }
      .page {
        max-width: 780px;
        margin: 0 auto;
        background: var(--paper);
        border-radius: var(--radius);
        padding: 72px 80px;
      }
      .doc {
        font-family: var(--serif);
        font-size: 17px;
        line-height: 1.7;
        overflow-wrap: anywhere;
        word-break: normal;
      }
      .doc h1, .doc h2, .doc h3, .doc h4 {
        font-family: var(--serif);
        font-weight: 600;
        letter-spacing: -0.015em;
        line-height: 1.25;
        margin: 1.6em 0 0.6em;
      }
      .doc h1 { font-size: 2em; margin-top: 0; }
      .doc h2 { font-size: 1.5em; }
      .doc h3 { font-size: 1.25em; }
      .doc h4 { font-size: 1.05em; }
      .doc p { margin: 0 0 1em; }
      .doc a {
        color: var(--accent);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .doc blockquote {
        margin: 1.2em 0;
        padding: 0.2em 1.2em;
        border-left: 3px solid var(--accent);
        color: var(--ink-soft);
        font-style: italic;
      }
      .doc ul, .doc ol { padding-left: 1.4em; margin: 0 0 1em; }
      .doc li { margin: 0.25em 0; }
      .doc code {
        font-family: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
        font-size: 0.9em;
        background: var(--rule);
        padding: 0.1em 0.4em;
        border-radius: 4px;
      }
      .doc pre {
        background: var(--rule);
        padding: 14px 16px;
        border-radius: var(--radius);
        overflow-x: auto;
        font-size: 0.9em;
      }
      .doc pre code { background: transparent; padding: 0; }
      .doc .table-scroll {
        overflow-x: auto;
        margin: 1.2em 0;
        -webkit-overflow-scrolling: touch;
      }
      .doc table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.95em;
      }
      .doc .table-scroll table { margin: 0; }
      .doc th, .doc td {
        border: 1px solid var(--rule);
        padding: 8px 12px;
        text-align: left;
        overflow-wrap: anywhere;
      }
      .doc th { background: rgba(139, 90, 43, 0.06); font-weight: 600; }
      .doc img {
        max-width: 100%;
        height: auto;
        border-radius: 4px;
        margin: 1em 0;
      }
      .doc hr {
        border: 0;
        border-top: 1px solid var(--rule);
        margin: 2em 0;
      }
      @media (max-width: 640px) {
        body { padding: 20px 12px 60px; }
        .page { padding: 36px 22px; }
      }
      @media (max-width: 380px) {
        body { padding: 16px 8px 56px; }
        .page { padding: 28px 18px; border-radius: 4px; }
      }
    </style>
  </head>
  <body>
    <main class="page">
      <div class="doc">${bodyHtml}</div>
    </main>
  </body>
</html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
