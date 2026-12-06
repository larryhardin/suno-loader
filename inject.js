// Injected into the Suno page to capture mouse/keyboard target elements
(function() {
  if (window.__sunoCaptureInjected) return;
  window.__sunoCaptureInjected = true;

  function getElementInfo(el) {
    if (!el || el.nodeType !== 1) return null;
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      className: el.className || null,
      role: el.getAttribute('role') || null,
      ariaLabel: el.getAttribute('aria-label') || null,
      name: el.getAttribute('name') || null,
      placeholder: el.getAttribute('placeholder') || null,
      type: el.getAttribute('type') || null,
      text: (el.textContent || '').trim().slice(0, 100),
      href: el.getAttribute('href') || null,
      timestamp: Date.now()
    };
  }

  function send(type, info) {
    if (info && window.electronAPI) {
      window.electronAPI.sendElementEvent({ type, info });
    }
  }

  document.addEventListener('mousemove', (e) => {
    const info = getElementInfo(e.target);
    if (info) send('mousemove', info);
  }, true);

  document.addEventListener('click', (e) => {
    const info = getElementInfo(e.target);
    if (info) send('click', info);
  }, true);

  document.addEventListener('focusin', (e) => {
    const info = getElementInfo(e.target);
    if (info) send('focus', info);
  }, true);

  console.log('[Suno Loader] Capture layer injected');
})();
