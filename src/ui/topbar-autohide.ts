/**
 * Hide-on-scroll behavior for the topbar — mobile reading mode.
 *
 * Rules:
 * - Scrolling down past a small threshold hides the bar.
 * - Scrolling up reveals it again.
 * - Within `TOP_REVEAL` of the page top, the bar is always visible.
 * - Within `BOTTOM_REVEAL` of the page bottom, the bar is revealed (close
 *   button should be easy to find when you're done reading).
 *
 * Gating is explicit here (matchMedia), not just in CSS. The CSS still acts
 * as a defense-in-depth gate (the `.is-hidden` rule lives inside the same
 * media query), but JS no longer relies on the stylesheet to decide whether
 * to take effect — so removing the CSS gate can't accidentally turn this on
 * for desktop users.
 */

const MOBILE_QUERY = '(max-width: 640px)';
const TOP_REVEAL = 24;           // px from the top where the bar always shows
const BOTTOM_REVEAL = 80;        // px from the bottom where the bar reveals
const SCROLL_THRESHOLD = 6;      // px of movement before we react (jitter guard)

export function installTopbarAutoHide(topbar: HTMLElement): () => void {
  const mql = window.matchMedia(MOBILE_QUERY);

  let lastY = window.scrollY;
  let ticking = false;
  // Cached doc height — scrollHeight forces a layout read, so we avoid touching
  // it inside the per-frame scroll callback. Refreshed on resize / orientation
  // change, which is when it actually changes for a static parsed document.
  let docHeight = document.documentElement.scrollHeight;
  let viewportH = window.innerHeight;

  const refreshMetrics = () => {
    docHeight = document.documentElement.scrollHeight;
    viewportH = window.innerHeight;
  };

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;

    if (Math.abs(delta) < SCROLL_THRESHOLD) return;

    const nearTop = y <= TOP_REVEAL;
    const nearBottom = y + viewportH >= docHeight - BOTTOM_REVEAL;
    const shouldHide = delta > 0 && !nearTop && !nearBottom;

    topbar.classList.toggle('is-hidden', shouldHide);
    lastY = y;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  // If the viewport isn't mobile, don't install anything — desktop users
  // shouldn't get hide-on-scroll even if the CSS rule were ever loosened.
  // We still listen for breakpoint crossings (resizing the window across
  // 640px, rotating a tablet) and install/detach accordingly.
  let attached = false;
  const attach = () => {
    if (attached) return;
    attached = true;
    lastY = window.scrollY;
    refreshMetrics();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refreshMetrics, { passive: true });
  };
  const detach = () => {
    if (!attached) return;
    attached = false;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', refreshMetrics);
    topbar.classList.remove('is-hidden');
  };

  const onMediaChange = (e: MediaQueryListEvent) => {
    if (e.matches) attach(); else detach();
  };

  if (mql.matches) attach();
  mql.addEventListener('change', onMediaChange);

  return () => {
    mql.removeEventListener('change', onMediaChange);
    detach();
  };
}
