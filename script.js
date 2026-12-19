/* Piyumi's portfolio: dependency-free enhancements. Content and image links work without JavaScript. */
(() => {
  'use strict';
  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  const themeLabel = document.querySelector('.theme-label');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const storageKey = 'piyumi-portfolio-theme';
  function setTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    themeButton?.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeButton?.setAttribute('aria-pressed', String(dark));
    if (themeLabel) themeLabel.textContent = dark ? 'Light' : 'Dark';
    if (themeMeta) themeMeta.content = dark ? '#0b1723' : '#f5f8fb';
  }
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === 'light' || stored === 'dark') setTheme(stored);
  } catch (_) { /* A storage restriction does not prevent browsing the portfolio. */ }
  themeButton?.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem(storageKey, theme); } catch (_) {}
  });

  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.main-nav');
  function setMenu(open, restoreFocus = false) {
    menuButton?.setAttribute('aria-expanded', String(open));
    menuButton?.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    navigation?.classList.toggle('is-open', open);
    if (restoreFocus) menuButton?.focus();
  }
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  navigation?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  window.matchMedia('(min-width: 881px)').addEventListener('change', event => {
    if (event.matches) setMenu(false);
  });

  const filters = Array.from(document.querySelectorAll('[data-filter]'));
  const cards = Array.from(document.querySelectorAll('[data-category]'));
  const filterStatus = document.getElementById('filter-status');
  filters.forEach(button => button.addEventListener('click', () => {
    const selected = button.dataset.filter;
    let visible = 0;
    cards.forEach(card => {
      const match = selected === 'all' || card.dataset.category.split(' ').includes(selected);
      card.hidden = !match;
      if (match) visible += 1;
    });
    filters.forEach(filter => {
      const active = filter === button;
      filter.classList.toggle('is-active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
    if (filterStatus) filterStatus.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
  }));

  const dialog = document.getElementById('photo-dialog');
  const dialogImage = document.getElementById('dialog-image');
  const dialogCaption = document.getElementById('dialog-caption');
  const originalLink = document.getElementById('dialog-original');
  let imageTrigger = null;
  document.querySelectorAll('[data-lightbox]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (!dialog || typeof dialog.showModal !== 'function') return;
      event.preventDefault();
      imageTrigger = link;
      const caption = link.dataset.caption || link.querySelector('img')?.alt || 'Project image';
      dialogImage.src = link.href;
      dialogImage.alt = link.querySelector('img')?.alt || caption;
      dialogCaption.textContent = caption;
      originalLink.href = link.href;
      dialog.showModal();
      document.body.classList.add('dialog-open');
    });
  });
  dialog?.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    if (event.target === dialog && outside) dialog.close();
  });
  dialog?.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    imageTrigger?.focus({ preventScroll: true });
  });

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
  // Only enhance visibility after event listeners are ready; no content is animation-gated.
  root.classList.add('js');
})();
