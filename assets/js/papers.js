/* Shared paper helpers for the Publications page and the hover cards
   (photo-preview.js) on every page.

   - SPOT_ADVISEES: SPOT Lab members I advise, with their names as they appear
     in author lists. role: S = student or research engineer, P = postdoc.
   - spotAuthorsHtml(authors): the author list with me in bold and advisees
     marked with a superscript S or P.
   - spotFirstPage(entry): the first-page image in images/previews/ for a
     BibTeX entry: arxiv-<id>.jpg for an arXiv url, preprints-<id>.jpg for a
     preprints.org url, pdf-<name>.jpg for a PDF in assets/pdfs/, and paper-<bibtex key>.jpg for a paper that is not online
     yet (add its key to SPOT_PAGE_PREVIEWS). */
var SPOT_ADVISEES = {
  'Samuele Poppi':'P',
  'Kshitij Mishra':'P',
  'Dushyant Chauhan':'P',
  'Dushyant Singh Chauhan':'P',
  'Yuhan Liu':'P',
  'Fabian Zhang':'S',
  'Rushil Thareja':'S',
  'Toluwani Aremu':'S',
  'Tameem Bakr':'S',
  'Maryam Alshehyari':'S',
  'Soham Bhattacharjee':'S',
  'Abhijith Sharma':'S'
};
var SPOT_ADVISEE_ROLE = {S:'Student or research engineer I advise', P:'Postdoc I advise'};

var SPOT_PAGE_PREVIEWS = ['yang2027scira', 'chauhan2027pathbalance'];

function spotAuthorsHtml(authors){
  var esc = function(s){ return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); };
  var html = authors || '';
  /* longest names first, so "Dushyant Singh Chauhan" is not cut by a shorter name */
  Object.keys(SPOT_ADVISEES).sort(function(a,b){ return b.length-a.length; }).forEach(function(n){
    var r = SPOT_ADVISEES[n];
    html = html.replace(new RegExp('(^|[^>\\w])' + esc(n) + '(?![\\w<])','g'),
      '$1<span class="advisee" title="' + SPOT_ADVISEE_ROLE[r] + '">' + n + '<sup class="adv">' + r + '</sup></span>');
  });
  return html.replace(/Nils Lukas/gi,'<strong>Nils\u00a0Lukas</strong>');
}

function spotFirstPage(e){
  var m = (e.url||'').match(/arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})/);
  if(m) return 'images/previews/arxiv-' + m[1] + '.jpg';
  m = (e.url||'').match(/preprints\.org\/manuscript\/(\d{6}\.\d{4})/);
  if(m) return 'images/previews/preprints-' + m[1] + '.jpg';
  m = (e.url||'').match(/\/assets\/pdfs\/([\w-]+)\.pdf$/);
  if(m) return 'images/previews/pdf-' + m[1] + '.jpg';
  if(SPOT_PAGE_PREVIEWS.indexOf(e.key) >= 0) return 'images/previews/paper-' + e.key + '.jpg';
  return null;
}

/* The same small BibTeX parser as on publications.html: one field per line. */
function spotParseBibtex(text){
  var out = [], re = /@(\w+)\s*{\s*([^,]+),([\s\S]*?)\n}/g, m;
  while((m = re.exec(text)) !== null){
    var f = {key: m[2].trim()};
    m[3].split(/\n/).forEach(function(l){
      var kv = l.match(/\s*(\w+)\s*=\s*[{"'](.*?)[}"'],?\s*$/);
      if(kv) f[kv[1].toLowerCase()] = kv[2];
    });
    out.push(f);
  }
  return out;
}
