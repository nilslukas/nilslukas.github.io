/* Link previews and event photos.
   - Any <a data-preview="img.jpg"> shows a small preview on hover (mouse
     only). data-preview-kind="page" (a paper's first page) uses a narrower,
     portrait card; "face" (a person) a small round photo; "site" (a screenshot
     of a web page) a wider card. data-preview-caption adds a line under the image, such
     as where a paper was accepted; a link with only a caption shows just
     that line. Links added later (the research map) work too.
   - <a class="photo-link" href="full.jpg" data-photos="a.jpg b.jpg ...">
     also opens a viewer on click (arrows, Esc). Without JavaScript the link
     just opens the full photo. */
(function () {
  var links = document.querySelectorAll('a.photo-link');

  var canHover = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* --- Hover preview -------------------------------------------------- */
  var pop = null, popImg = null, popTitle = null, popAuth = null, popCap = null, popFor = null;

  /* Papers behind first-page previews: a card for images/previews/arxiv-...
     also shows the paper's title and authors (me in bold, advisees with S/P),
     read from the BibTeX on publications.html (and the preprints on this
     page). Needs assets/js/papers.js; without it the card shows the image. */
  var papers = null;
  function addPapers(text) {
    spotParseBibtex(text).forEach(function (e) {
      var src = spotFirstPage(e);
      if (src) papers[src] = e;
    });
  }
  function loadPapers() {
    if (papers || typeof spotParseBibtex !== 'function') return;
    papers = {};
    var pre = document.getElementById('preprints-inline');
    if (pre) addPapers(pre.textContent);
    var bib = document.getElementById('bibtex-inline');
    if (bib) { addPapers(bib.textContent); return; }
    fetch('publications.html').then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/<script id="bibtex-inline"[^>]*>([\s\S]*?)<\/script>/);
      if (m) addPapers(m[1]);
      if (popFor) showPop(popFor);            /* refresh an open card */
    }).catch(function () {});
  }

  function placePop(link) {
    var r = link.getBoundingClientRect();
    var w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(12, r.left), vw - w - 12);
    var top = r.bottom + gap;
    if (top + h > vh - 12) {
      if (r.top - gap - h > 12) top = r.top - gap - h;
      else {                                  /* fits neither below nor above: beside the link */
        top = Math.max(12, vh - h - 12);
        if (r.right + gap + w <= vw - 12) left = r.right + gap;
        else if (r.left - gap - w >= 12) left = r.left - gap - w;
      }
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function showPop(link) {
    var src = link.getAttribute('data-preview');
    var cap = link.getAttribute('data-preview-caption');
    if (!src && !cap) return;
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'photo-pop';
      pop.setAttribute('aria-hidden', 'true');
      popImg = document.createElement('img');
      popImg.alt = '';
      popTitle = document.createElement('div');
      popTitle.className = 'photo-pop-title';
      popAuth = document.createElement('div');
      popAuth.className = 'photo-pop-authors';
      popCap = document.createElement('div');
      popCap.className = 'photo-pop-cap';
      pop.appendChild(popImg);
      pop.appendChild(popTitle);
      pop.appendChild(popAuth);
      pop.appendChild(popCap);
      document.body.appendChild(pop);
    }
    popFor = link;
    pop.classList.toggle('is-page', link.getAttribute('data-preview-kind') === 'page');
    pop.classList.toggle('is-face', link.getAttribute('data-preview-kind') === 'face');
    pop.classList.toggle('is-site', link.getAttribute('data-preview-kind') === 'site');
    pop.classList.toggle('no-img', !src);
    var isPage = link.getAttribute('data-preview-kind') === 'page';
    if (isPage) loadPapers();
    var paper = isPage && papers && src ? papers[src] : null;
    popTitle.textContent = paper ? paper.title : '';
    popTitle.hidden = !paper;
    popAuth.innerHTML = paper && paper.author ? spotAuthorsHtml(paper.author) : '';
    popAuth.hidden = !(paper && paper.author);
    if (paper && cap === paper.title) cap = '';   /* the title is shown above */
    popCap.textContent = cap || '';
    popCap.hidden = !cap;
    if (src && popImg.getAttribute('src') !== src) {
      popImg.hidden = false;
      popImg.onload = function () { if (popFor === link) placePop(link); };
      popImg.onerror = function () {          /* missing image: keep the caption */
        popImg.hidden = true;
        if (popFor === link) { if (cap) placePop(link); else hidePop(); }
      };
      popImg.src = src;
    } else if (src) {
      popImg.hidden = false;
    } else {
      popImg.hidden = true;
    }
    pop.classList.add('is-on');
    placePop(link);
  }

  function hidePop() {
    popFor = null;
    if (pop) pop.classList.remove('is-on');
  }

  var PREVIEW_SEL = 'a[data-preview], a[data-preview-caption]';
  if (canHover) {
    /* read the paper list now, so the first hover already has the authors */
    if (document.querySelector('[data-preview-kind="page"], #research-map, #bibtex-inline')) loadPapers();
    document.addEventListener('mouseover', function (e) {
      var a = e.target.closest && e.target.closest(PREVIEW_SEL);
      if (a && a !== popFor) showPop(a);
    });
    document.addEventListener('mouseout', function (e) {
      var a = e.target.closest && e.target.closest(PREVIEW_SEL);
      if (a && a === popFor && !(e.relatedTarget && a.contains(e.relatedTarget))) hidePop();
    });
  }

  /* --- Viewer --------------------------------------------------------- */
  var box, boxImg, boxCount, btnPrev, btnNext, btnClose;
  var photos = [], at = 0, opener = null;

  function build() {
    box = document.createElement('div');
    box.className = 'photo-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Event photos');
    box.innerHTML =
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="pb-close" aria-label="Close">&times;</button>' +
      '<button type="button" class="pb-prev" aria-label="Previous photo">&lsaquo;</button>' +
      '<button type="button" class="pb-next" aria-label="Next photo">&rsaquo;</button>';
    document.body.appendChild(box);
    boxImg = box.querySelector('img');
    boxCount = box.querySelector('figcaption');
    btnClose = box.querySelector('.pb-close');
    btnPrev = box.querySelector('.pb-prev');
    btnNext = box.querySelector('.pb-next');
    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
    btnNext.addEventListener('click', function (e) { e.stopPropagation(); go(1); });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.tagName === 'FIGURE') close();
    });
  }

  function preload(i) {
    if (photos.length < 2) return;
    var im = new Image();
    im.src = photos[(i + photos.length) % photos.length];
  }

  function show(i) {
    at = (i + photos.length) % photos.length;
    boxImg.src = photos[at];
    boxCount.textContent = photos.length > 1 ? (at + 1) + ' / ' + photos.length : '';
    preload(at + 1);
    preload(at - 1);
  }

  function go(d) { if (photos.length > 1) show(at + d); }

  function onKey(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Tab') {
      /* keep focus inside the viewer */
      var f = [btnClose, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  function open(link) {
    if (!box) build();
    var list = (link.getAttribute('data-photos') || link.getAttribute('href')).trim().split(/\s+/);
    photos = list;
    opener = link;
    btnPrev.hidden = btnNext.hidden = photos.length < 2;
    box.setAttribute('aria-label', link.textContent.trim() + ' photos');
    show(0);
    hidePop();
    document.documentElement.classList.add('photo-box-open');
    box.classList.add('is-on');
    document.addEventListener('keydown', onKey);
    btnClose.focus();
  }

  function close() {
    box.classList.remove('is-on');
    document.documentElement.classList.remove('photo-box-open');
    document.removeEventListener('keydown', onKey);
    if (opener) opener.focus();
  }

  Array.prototype.forEach.call(links, function (link) {
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      open(link);
    });
  });
  window.addEventListener('scroll', hidePop, { passive: true });
})();
