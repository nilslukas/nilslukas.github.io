/* Link previews and event photos.
   - Any <a data-preview="img.jpg"> shows a small preview on hover (mouse
     only). data-preview-kind="page" (a paper's first page) uses a narrower,
     portrait card.
   - <a class="photo-link" href="full.jpg" data-photos="a.jpg b.jpg ...">
     also opens a viewer on click (arrows, Esc). Without JavaScript the link
     just opens the full photo. */
(function () {
  var previews = document.querySelectorAll('a[data-preview]');
  var links = document.querySelectorAll('a.photo-link');
  if (!previews.length && !links.length) return;

  var canHover = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* --- Hover preview -------------------------------------------------- */
  var pop = null, popImg = null, popFor = null;

  function placePop(link) {
    var r = link.getBoundingClientRect();
    var w = pop.offsetWidth, h = pop.offsetHeight, gap = 10;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(12, r.left), vw - w - 12);
    var top = r.bottom + gap;
    if (top + h > vh - 12 && r.top - gap - h > 12) top = r.top - gap - h;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function showPop(link) {
    var src = link.getAttribute('data-preview');
    if (!src) return;
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'photo-pop';
      pop.setAttribute('aria-hidden', 'true');
      popImg = document.createElement('img');
      popImg.alt = '';
      pop.appendChild(popImg);
      document.body.appendChild(pop);
    }
    popFor = link;
    pop.classList.toggle('is-page', link.getAttribute('data-preview-kind') === 'page');
    if (popImg.getAttribute('src') !== src) {
      popImg.onload = function () { if (popFor === link) placePop(link); };
      popImg.src = src;
    }
    pop.classList.add('is-on');
    placePop(link);
  }

  function hidePop() {
    popFor = null;
    if (pop) pop.classList.remove('is-on');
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

  if (canHover) {
    Array.prototype.forEach.call(previews, function (link) {
      link.addEventListener('mouseenter', function () { showPop(link); });
      link.addEventListener('mouseleave', hidePop);
    });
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
