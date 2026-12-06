// Injected into the Suno page to capture mouse/keyboard target elements
// and to trigger full network round-trip capture on Ctrl+Shift+click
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
      text: (el.textContent || '').trim().slice(0, 120),
      href: el.getAttribute('href') || null,
      timestamp: Date.now()
    };
  }

  function send(type, info, extra) {
    if (info && window.electronAPI) {
      window.electronAPI.sendElementEvent({ type, info, ...extra });
    }
  }

  document.addEventListener('mousemove', (e) => {
    const info = getElementInfo(e.target);
    if (info) send('mousemove', info);
  }, true);

  document.addEventListener('click', (e) => {
    const info = getElementInfo(e.target);
    if (!info) return;

    // Ctrl+Shift+click → trigger full round-trip capture for this action
    if (e.ctrlKey && e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      send('trigger-capture', info, { triggeredAt: Date.now() });
      // Visual feedback
      const prevOutline = e.target.style.outline;
      e.target.style.outline = '3px solid #ff0';
      setTimeout(() => { e.target.style.outline = prevOutline; }, 600);
      return;
    }

    send('click', info);
  }, true);

  document.addEventListener('focusin', (e) => {
    const info = getElementInfo(e.target);
    if (info) send('focus', info);
  }, true);

  console.log('[Suno Loader] Capture layer injected (Ctrl+Shift+click to capture round-trip)');
})();
