/**
 * Hide-on-scroll behavior for the topbar — mobile reading mode.
 *
 * Rules:
 * - Scrolling down past a small threshold hides the bar.
 * - Scrolling up reveals it again.
 * - Within `TOP_REVEAL` of the page top, the bar is always visible.
 * - Within `BOTTOM_REVEAL` of the page bottom, the bar is revealed (close
 *   button should be easy to find when you're done reading).
 * - Behavior is opt-in via the CSS class — this controller just toggles
 *   `.is-hidden` and the stylesheet decides whether to act on it. That's
 *   how we keep it mobile-only without duplicating the breakpoint here.
 */

const TOP_REVEAL = 24;           // px from the top where the bar always shows
const BOTTOM_REVEAL = 80;        // px from the bottom where the bar reveals
const SCROLL_THRESHOLD = 6;      // px of movement before we react (jitter guard)

export function installTopbarAutoHide(topbar: HTMLElement): () => void {
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;

    if (Math.abs(delta) < SCROLL_THRESHOLD) return;

    const nearTop = y <= TOP_REVEAL;
    const docHeight = document.documentElement.scrollHeight;
    const nearBottom = y + window.innerHeight >= docHeight - BOTTOM_REVEAL;

    if (nearTop || nearBottom) {
      topbar.classList.remove('is-hidden');
    } else if (delta > 0) {
      topbar.classList.add('is-hidden');     // scrolling down — hide
    } else {
      topbar.classList.remove('is-hidden');  // scrolling up — reveal
    }
    lastY = y;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', onScroll);
    topbar.classList.remove('is-hidden');
  };
}
