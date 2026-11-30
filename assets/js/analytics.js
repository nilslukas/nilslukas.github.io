/* Visitor counting with GoatCounter (no cookies, no personal data).
   Page views come from GoatCounter's count.js, loaded on every page. This
   file adds click events, so the dashboard also shows which papers, slides,
   PDFs and outbound links people open, and which event photos they view.
   Ordinary navigation between pages of this site is already a page view and
   is not counted again. GoatCounter skips localhost, so previews count
   nothing. */
(function () {
  function send(path, title) {
    var gc = window.goatcounter;
    if (!gc || typeof gc.count !== 'function') return;
    gc.count({ path: path, title: title || path, event: true });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var text = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);

    if (a.classList.contains('photo-link')) {
      send('photos: ' + text, text);
      return;
    }

    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.protocol === 'mailto:') { send('email', 'Email link'); return; }
    if (!/^https?:$/.test(url.protocol)) return;

    var own = url.host === location.host;
    var isPdf = /\.pdf$/i.test(url.pathname);
    var isDeck = own && /\/assets\/talks\//.test(url.pathname);
    if (own && !isPdf && !isDeck) return;

    var kind = isPdf ? 'pdf'
      : isDeck ? 'slides'
      : /(^|\.)arxiv\.org$|(^|\.)openreview\.net$/.test(url.hostname) ? 'paper'
      : 'out';
    send(kind + ': ' + (own ? url.pathname : url.hostname + url.pathname), text || kind);
  });
})();
