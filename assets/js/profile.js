(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const links = [...document.querySelectorAll('nav a')];
  const back = document.querySelector('.back');
  const copy = document.querySelector('#copy');
  const feedback = document.querySelector('#feedback');
  const header = document.querySelector('header');
  const menu = document.querySelector('#menu');
  const languages = document.querySelectorAll('[data-lang]');
  const mobile = matchMedia('(max-width: 1020px)');
  const year = document.querySelector('#year');
  const level = document.querySelector('#level');
  const reset = document.querySelector('#reset-filters');
  const awards = [...document.querySelectorAll('.competitions li')];
  const archive = document.querySelector('.archive > .competitions')?.parentElement;
  let wasOpen = false;

  function populateFilters(lang) {
    const years = new Map();
    const levels = new Map();
    for (const row of awards) {
      const value = row.querySelector('time').dateTime.slice(0, 4);
      years.set(value, value);
      levels.set(row.dataset.level, row.querySelector('.award > [lang="' + lang + '"]').textContent);
    }
    for (const [select, choices, label] of [
      [year, years, lang === 'zh' ? '全部年份' : 'All years'],
      [level, levels, lang === 'zh' ? '全部赛区' : 'All divisions']
    ]) {
      const savedValue = select.value;
      select.replaceChildren(new Option(label, ''));
      select.setAttribute('aria-label', label);
      for (const [value, text] of choices) select.add(new Option(text, value));
      select.value = savedValue;
    }
    document.querySelector('#filters').hidden = awards.length < 2;
    updateChoices();
  }

  function updateChoices() {
    for (const option of year.options) {
      option.disabled = Boolean(option.value && level.value) && !awards.some(row =>
        row.dataset.level === level.value && row.querySelector('time').dateTime.startsWith(option.value));
    }
    for (const option of level.options) {
      option.disabled = Boolean(option.value && year.value) && !awards.some(row =>
        row.dataset.level === option.value && row.querySelector('time').dateTime.startsWith(year.value));
    }
    reset.hidden = !year.value && !level.value;
  }

  function filterAwards() {
    updateChoices();
    const filtering = Boolean(year.value || level.value);
    if (archive) {
      if (!archive.classList.contains('filtering')) wasOpen = archive.open;
      archive.classList.toggle('filtering', filtering);
      archive.open = filtering || wasOpen;
    }
    for (const row of awards) {
      const date = row.querySelector('time').dateTime;
      row.hidden = !date.startsWith(year.value) || (level.value !== '' && row.dataset.level !== level.value);
    }
    document.querySelector('#empty').hidden = awards.some(row => !row.hidden);
    updateNavigation();
  }
  year.onchange = level.onchange = filterAwards;
  reset.onclick = () => {
    year.value = level.value = '';
    filterAwards();
    year.focus({ preventScroll: true });
  };
  let feedbackTimer;
  let mode = read('theme');
  if (!['dark', 'light'].includes(mode)) mode = 'auto';

  copy.hidden = !navigator.clipboard?.writeText;
  copy.onclick = async () => {
    const email = document.querySelector('.email');
    feedback.classList.add('sr');
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copy.classList.add('copied');
      feedback.textContent = root.lang === 'zh' ? '邮箱已复制' : 'Email copied';
    } catch {
      feedback.classList.remove('sr');
      window.getSelection().selectAllChildren(email);
      feedback.textContent = root.lang === 'zh' ? '已选中邮箱，请手动复制' : 'Email selected. Copy it manually.';
    }
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      copy.classList.remove('copied');
      feedback.textContent = '';
    }, 2200);
  };

  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Session-only preferences. */ }
  }

  function applyTheme() {
    const preferred = system.matches ? 'dark' : 'light';
    root.dataset.theme = mode === 'auto' ? preferred : mode;
    const dark = root.dataset.theme === 'dark';
    theme.title = root.lang === 'zh'
      ? (dark ? '切换到浅色模式' : '切换到深色模式')
      : (dark ? 'Switch to light mode' : 'Switch to dark mode');
    theme.setAttribute('aria-label', theme.title);
  }

  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  function readingLine() {
    return Math.max(header.offsetHeight, parseFloat(getComputedStyle(root).scrollPaddingTop)) + 2;
  }

  let previousScroll = window.scrollY;
  let fadeTimer;
  function updateNavigation() {
    const offset = readingLine();
    let active = links[0];
    for (const [index, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= offset) active = links[index];
    }
    if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2) {
      const target = document.getElementById(location.hash.slice(1));
      const section = target?.closest('section');
      const index = sections.indexOf(section);
      active = index >= 0 && target.getBoundingClientRect().top >= offset - 4
        ? links[index] : links[links.length - 1];
    }
    for (const link of links) {
      if (link !== active) link.removeAttribute('aria-current');
    }
    active.setAttribute('aria-current', 'location');
    const distance = root.scrollHeight - innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
    back.style.setProperty('--progress', progress + 'turn');
    back.hidden = scrollY < innerHeight * 0.7;
    if (scrollY !== previousScroll) {
      clearTimeout(fadeTimer);
      const readingDown = scrollY > previousScroll && distance - scrollY > 80;
      back.classList.toggle('dimmed', readingDown);
      if (readingDown) fadeTimer = setTimeout(() => back.classList.remove('dimmed'), 650);
      previousScroll = scrollY;
    }
    header.classList.toggle('scrolled', scrollY > 4);
  }

  function language(lang) {
    feedback.textContent = '';
    root.lang = lang;
    populateFilters(lang);
    copy.classList.remove('copied');
    for (const button of languages) button.setAttribute('aria-pressed', button.dataset.lang === lang);
    copy.title = lang === 'zh' ? '复制邮箱' : 'Copy email';
    copy.setAttribute('aria-label', copy.title);
    applyTheme();
    updateNavigation();
  }

  function toggleMenu(open) {
    header.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
  }

  menu.onclick = () => {
    const opening = menu.getAttribute('aria-expanded') !== 'true';
    toggleMenu(opening);
    if (opening) links[0].focus();
  };
  theme.onclick = () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    mode = next === (system.matches ? 'dark' : 'light') ? 'auto' : next;
    save('theme', mode);
    applyTheme();
  };
  document.addEventListener('click', event => {
    if (!event.target.closest('#menu')) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      menu.focus();
      toggleMenu(false);
    }
  });
  document.addEventListener('focusin', event => {
    if (header.classList.contains('expanded') && !event.target.closest('#sections, #menu')) {
      toggleMenu(false);
    }
  });
  mobile.addEventListener('change', () => toggleMenu(false));
  system.addEventListener('change', applyTheme);
  document.querySelector('.controls').hidden = false;
  header.classList.add('ready');
  const url = new URL(location.href);
  const initial = [url.searchParams.get('lang'), read('lang')].find(value => ['en', 'zh'].includes(value));
  language(initial || (navigator.language.startsWith('zh') ? 'zh' : 'en'));
  function chooseLanguage(lang) {
    const line = readingLine();
    const candidates = document.querySelectorAll('main section, main li, main summary, #personal, .project, .competition-heading');
    const target = document.getElementById(location.hash.slice(1));
    const targetTop = target?.getBoundingClientRect().top;
    const atBottom = scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2;
    const anchored = target?.closest('main') && targetTop >= line - 4 && (targetTop < innerHeight / 2 || atBottom);
    const anchor = anchored ? target : scrollY > 0 && [...candidates].reverse().find(item => {
      const rect = item.getBoundingClientRect();
      return rect.height && rect.top <= line;
    });
    const top = anchor && anchor.getBoundingClientRect().top;
    save('lang', lang);
    language(lang);
    if (atBottom && (!anchored || target.id === 'skills')) {
      window.scrollTo({ top: root.scrollHeight, behavior: 'instant' });
    } else if (anchor) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
    }
    updateNavigation();
    if (location.protocol !== 'file:') {
      const current = new URL(location.href);
      current.searchParams.set('lang', lang);
      history.replaceState(null, '', current);
    }
  }

  const track = document.querySelector('.languages');
  let startX;
  let dragged = false;
  for (const button of languages) {
    button.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      startX = event.clientX;
      dragged = false;
      button.setPointerCapture(event.pointerId);
    };
    button.onpointermove = event => {
      if (!button.hasPointerCapture(event.pointerId) || !event.isPrimary) return;
      if (Math.abs(event.clientX - startX) < 5 && !dragged) return;
      dragged = true;
      const width = button.offsetWidth;
      const offset = event.clientX - languages[0].getBoundingClientRect().left - width / 2;
      for (const option of languages) {
        option.classList.toggle('over-slider', option === languages[offset < width / 2 ? 0 : 1]);
      }
      track.style.setProperty('--slide', Math.max(0, Math.min(width, offset)) + 'px');
      track.classList.add('dragging');
    };
    button.onpointerup = event => {
      if (!event.isPrimary || !dragged) return;
      const bounds = track.getBoundingClientRect();
      track.classList.remove('dragging');
      if (event.clientY < bounds.top || event.clientY > bounds.bottom) return;
      chooseLanguage(event.clientX < bounds.left + bounds.width / 2 ? 'en' : 'zh');
    };
    button.onlostpointercapture = () => track.classList.remove('dragging');
    button.onclick = event => {
      if (!dragged || event.detail === 0) chooseLanguage(button.dataset.lang);
    };
  }

  let collapsed = [];
  window.addEventListener('beforeprint', () => {
    collapsed = [...document.querySelectorAll('details:not([open])')];
    for (const item of collapsed) item.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const item of collapsed) item.open = false;
  });
  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('hashchange', updateNavigation);
  window.addEventListener('resize', updateNavigation);
  window.addEventListener('load', updateNavigation);
  document.addEventListener('toggle', updateNavigation, true);
})();
