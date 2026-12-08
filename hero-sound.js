/* ==========================================================
   HOME HERO — sound on / off for the background film
   The film must start muted (browsers block autoplay with sound),
   so the visitor turns sound on with the button.
========================================================== */
(() => {
  const video = document.getElementById('heroVideo');
  const btn   = document.getElementById('heroSound');
  if (!video || !btn) return;

  const label = btn.querySelector('.hs-label');

  const setSound = (on) => {
    video.muted = !on;
    if (on) video.volume = 1;
    if (on && video.paused) video.play().catch(() => {});
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    label.textContent = on ? 'Sound off' : 'Sound on';
  };

  btn.addEventListener('click', () => setSound(video.muted));

  /* go quiet again once the visitor scrolls past the film */
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && !video.muted) setSound(false);
  }, { threshold: 0.15 }).observe(video.closest('.hero') || video);

  /* also mute if they switch tabs */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.muted) setSound(false);
  });
})();
