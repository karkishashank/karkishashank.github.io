// Mobile menu
const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');
if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const open = siteNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.textContent = open ? 'Close' : 'Menu';
  });
  siteNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    siteNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.textContent = 'Menu';
  }));
}

document.getElementById('year').textContent = new Date().getFullYear();

// Bold my name in author lists
document.querySelectorAll('.pub-item .authors').forEach(el => {
  el.innerHTML = el.innerHTML.replace(/Karki, S\./g, '<strong>Karki, S.</strong>');
});

// Publication filter + search
const filterButtons = document.querySelectorAll('.filter');
const pubItems = document.querySelectorAll('.pub-item');
const pubGroups = document.querySelectorAll('.pub-group');
const searchInput = document.getElementById('pubSearch');
const noResults = document.querySelector('.no-results');
let activeFilter = 'all';

function filterPublications() {
  const q = (searchInput?.value || '').toLowerCase().trim();
  let shown = 0;
  pubItems.forEach(item => {
    const okType = activeFilter === 'all' || item.dataset.type === activeFilter;
    const okText = !q || item.textContent.toLowerCase().includes(q);
    item.hidden = !(okType && okText);
    if (!item.hidden) shown++;
  });
  // Hide a group heading (and its list) when nothing in it is visible
  pubGroups.forEach(h => {
    const list = h.nextElementSibling;
    const any = list && [...list.children].some(li => !li.hidden);
    h.hidden = !any;
    if (list) list.hidden = !any;
  });
  if (noResults) noResults.hidden = shown > 0;
}

filterButtons.forEach(btn => btn.addEventListener('click', () => {
  filterButtons.forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeFilter = btn.dataset.filter;
  filterPublications();
}));
searchInput?.addEventListener('input', filterPublications);

// Copy an APA-style citation
document.querySelectorAll('.copy-cite').forEach(button => {
  button.addEventListener('click', async () => {
    const item = button.closest('.pub-item');
    const authors = item.querySelector('.authors')?.innerText || '';
    const year = item.querySelector('.year')?.innerText || '';
    const title = item.querySelector('.title')?.innerText || '';
    const venue = item.querySelector('.venue')?.innerText || '';
    const link = item.querySelector('.actions a')?.href || '';
    const cite = `${authors} (${year}). ${title}. ${venue} ${link}`.replace(/\s+/g, ' ').trim();
    try {
      await navigator.clipboard.writeText(cite);
      button.textContent = 'Copied';
    } catch (e) {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => { button.textContent = 'Copy citation'; }, 1500);
  });
});

// Click a figure to enlarge it; Esc or click outside to close
(() => {
  const box = document.createElement('div');
  box.className = 'image-lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.innerHTML = '<button type="button" aria-label="Close">Close</button><img alt="">';
  document.body.appendChild(box);
  const big = box.querySelector('img');
  const close = () => { box.classList.remove('open'); big.removeAttribute('src'); };

  document.querySelectorAll('.zoomable').forEach(img => {
    img.addEventListener('click', () => {
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      box.classList.add('open');
    });
  });
  box.querySelector('button').addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target === box) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
