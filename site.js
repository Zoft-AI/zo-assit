// Zo waitlist site.
// The signup form posts to this Google Apps Script web app, which adds a row
// to the "Zo waitlist" Google Sheet. Replace it if you redeploy the script.
const WAITLIST_URL = 'https://script.google.com/macros/s/AKfycby-bihhYEWSxmLcAnJIaOoyxbWLKJWS0Xb-cF4XNYIcpR-U3W3Oq8dEYvFV_mVoWoaSEg/exec';
const FIRST_INVITES = 500;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Hero video: plays only when motion is welcome ----------
const heroVideo = document.getElementById('hero-video');
if (heroVideo) {
  const syncVideo = () => {
    if (reducedMotion.matches) heroVideo.pause();
    else heroVideo.play().catch(() => {});
  };
  reducedMotion.addEventListener('change', syncVideo);
  syncVideo();
}

// ---------- Landing page: the three phone scenes ----------
const tabs = Array.from(document.querySelectorAll('.tab'));
const scenes = Array.from(document.querySelectorAll('.scene'));
if (tabs.length) {
  let scene = 0;
  let timer = null;
  const show = (n) => {
    scene = n;
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', i === n ? 'true' : 'false'));
    scenes.forEach((s, i) => { s.hidden = i !== n; });
  };
  const restart = () => {
    clearInterval(timer);
    timer = reducedMotion.matches ? null : setInterval(() => show((scene + 1) % scenes.length), 9000);
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => { show(i); restart(); }));
  reducedMotion.addEventListener('change', restart);
  restart();
}

// ---------- Waitlist form ----------
const form = document.getElementById('waitlist-form');
if (form) {
  const error = document.getElementById('waitlist-error');
  const done = document.getElementById('waitlist-done');
  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.hidden = true;
    const data = new URLSearchParams(new FormData(form));
    if (data.get('website')) return;            // filled in by bots only
    data.delete('website');
    const query = new URLSearchParams(location.search);
    data.set('source', (query.get('utm_source') || query.get('ref') || 'direct').slice(0, 60));

    button.disabled = true;
    button.textContent = 'Saving…';
    try {
      const response = await fetch(WAITLIST_URL, { method: 'POST', body: data });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || '');
      const first = result.position <= FIRST_INVITES;
      document.getElementById('waitlist-done-title').textContent =
        first ? 'You’re in the first ' + FIRST_INVITES + '.' : 'You’re on the list.';
      document.getElementById('waitlist-done-text').textContent =
        'You are number ' + result.position + '. ' +
        (first ? 'We will email your invite.' : 'We will email you when your country opens.');
      form.hidden = true;
      done.hidden = false;
    } catch (err) {
      error.textContent = err.message || 'Could not save your details. Check your connection and try again.';
      error.hidden = false;
      button.disabled = false;
      button.textContent = label;
    }
  });
}
