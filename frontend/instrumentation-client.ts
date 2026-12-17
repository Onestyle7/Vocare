// Install before Next registers its router. A listener mounted inside a page can
// be removed by the router during the very popstate it needs to handle.
window.addEventListener(
  'popstate',
  (event) => {
    const change = new Event('vocare:before-history-change', { cancelable: true });
    if (!window.dispatchEvent(change)) event.stopImmediatePropagation();
  },
  true
);

export {};
