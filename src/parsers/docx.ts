/**
 * DOCX parser. Lazy-imports mammoth so its ~150 KB only loads when a user
 * actually opens a document — keeping the initial page paint snappy.
 *
 * Mammoth converts DOCX to semantic HTML (no inline styles), which we then
 * pass through DOMPurify before handing it to the renderer. The viewer's
 * own CSS (`document.css`) gives it the editorial look.
 */
export async function parseDocx(file: File): Promise<string> {
  const [{ default: mammoth }, { default: DOMPurify }] = await Promise.all([
    import('mammoth/mammoth.browser.js') as Promise<{ default: typeof import('mammoth') }>,
    import('dompurify'),
  ]);

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      // Map Word styles to semantic HTML. Extend as the project grows.
      styleMap: [
        "p[style-name='Title'] => h1.title:fresh",
        "p[style-name='Subtitle'] => p.subtitle:fresh",
        "p[style-name='Quote'] => blockquote:fresh",
      ],
    },
  );

  if (!result.value) {
    throw new Error('This document appears to be empty.');
  }

  // Allow data: URIs so embedded images (which mammoth inlines as base64) render.
  const clean = DOMPurify.sanitize(result.value, {
    USE_PROFILES: { html: true },
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|data):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  });

  return clean;
}
