/* All content lives in index.html. This file adds keyboard and pointer interactions. */
(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const html = document.documentElement;
  const theme = one('#theme');
  const menu = one('#menu');
  const nav = one('#navigation');
  const header = one('#top');
  const navLinks = all('a', nav);
  const narrow = matchMedia('(max-width: 1080px)');
  const study = one('#case-study');
  const openStudy = one('#open-study');
  const closeStudy = one('#close-study');

  function syncTheme() {
    const light = html.dataset.theme === 'light';
    const label = 'Switch to ' + (light ? 'dark' : 'light') + ' mode';
    theme.setAttribute('aria-label', label);
    theme.title = label;
    one('meta[name="theme-color"]').content = light ? '#ffffff' : '#061022';
  }
  syncTheme();
  theme.addEventListener('click', () => {
    html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
    syncTheme();
    try { localStorage.setItem('hdg-theme', html.dataset.theme); } catch {}
  });

  // A disclosure menu keeps Tab and Shift+Tab working with normal links.
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => {
    const opening = !nav.classList.contains('open');
    setMenu(opening);
    if (opening) navLinks[0].focus({preventScroll:true});
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus({preventScroll:true});
    }
  });
  narrow.addEventListener('change', () => setMenu(false));

  const sections = navLinks.map(link => document.getElementById(link.hash.slice(1)));
  let scheduled = false;
  function highlight() {
    const cursor = header.offsetHeight + Math.min(150, innerHeight * .27);
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= cursor) current = i;
    });
    if (scrollY + innerHeight >= html.scrollHeight - 3) current = sections.length - 1;
    navLinks.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function scheduleHighlight() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(highlight); }
  }
  addEventListener('scroll', scheduleHighlight, {passive:true});
  addEventListener('resize', scheduleHighlight);

  // Native links remain usable when scripting is disabled.
  const skillList = one('.skill-list');
  const tabs = all('a', skillList);
  const panels = tabs.map(link => document.getElementById(link.hash.slice(1)));
  const mobileTabs = matchMedia('(max-width:760px)');
  skillList.setAttribute('role', 'tablist');
  function orientTabs() {
    skillList.setAttribute('aria-orientation', mobileTabs.matches ? 'horizontal' : 'vertical');
  }
  orientTabs();
  mobileTabs.addEventListener('change', orientTabs);
  function showTab(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', event => {
      event.preventDefault();
      showTab(i, true);
      if (location.hash.startsWith('#skill-')) history.replaceState(null, '', tab.hash);
    });
    tab.addEventListener('keydown', event => {
      const keys = {ArrowRight:i+1, ArrowLeft:i-1, ArrowDown:i+1, ArrowUp:i-1, Home:0, End:tabs.length-1};
      if (event.key === ' ') {
        event.preventDefault();
        tab.click();
      } else if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        const j = (keys[event.key] + tabs.length) % tabs.length;
        tabs[j].click();
        tabs[j].scrollIntoView({block:'nearest'});
      }
    });
  });
  function showCategory(hash, moveFocus = false) {
    const index = tabs.findIndex(link => link.hash === hash);
    if (index < 0) return;
    showTab(index, moveFocus);
    one('#skills').scrollIntoView({block:'start'});
  }
  showTab(0);
  all('.focus-grid a').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showCategory(link.hash, true);
  }));
  addEventListener('hashchange', () => showCategory(location.hash));
  if (location.hash.startsWith('#skill-')) {
    addEventListener('load', () => showCategory(location.hash), {once:true});
  }

  // The case study reads the original sample values directly from the accessible table.
  const slider = one('#samples');
  const rows = all('.demo tbody tr');
  slider.max = rows.length - 1;
  function showReading() {
    const [time, temp, humidity] = [...rows[Number(slider.value)].cells].map(cell => cell.textContent);
    const relay = parseFloat(temp) > 30 ? 'On' : 'Off';
    one('#sample-temp').textContent = temp;
    one('#sample-humidity').textContent = humidity;
    one('#sample-relay').textContent = relay;
    one('#sample-time').textContent = time;
    slider.setAttribute('aria-valuetext', [time, temp, humidity + ' humidity', 'relay ' + relay].join(', '));
  }
  slider.addEventListener('input', showReading);
  showReading();
  if (typeof study.showModal === 'function') {
    study.removeAttribute("open");
    openStudy.setAttribute('aria-haspopup', 'dialog');
    openStudy.addEventListener('click', event => {
      event.preventDefault();
      study.showModal();
      study.scrollTop = 0;
      closeStudy.focus({preventScroll:true});
    });
    closeStudy.addEventListener('click', () => study.close());
    study.addEventListener('close', () => openStudy.focus({preventScroll:true}));
    study.addEventListener('click', event => {
      const bounds = study.getBoundingClientRect();
      if (event.target === study && (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom)) study.close();
    });
    if (location.hash === '#case-study') {
      one('#projects').scrollIntoView();
      openStudy.click();
    }
  } else closeStudy.hidden = true;

  // Copy is optional. The visible mailto address is always available.
  const copy = one('#copy');
  const email = one('.mail-row a').getAttribute('href').slice(7);
  let reset;
  copy.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(email);
      copy.classList.add('copied');
      one('#copy-status').textContent = 'Email address copied.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(one('.mail-row a span').lastChild);
      selection.removeAllRanges();
      selection.addRange(range);
      one('#copy-status').textContent = 'Address selected. Use your device’s Copy command.';
    }
    reset = setTimeout(() => {
      one('#copy-status').textContent = '';
      copy.classList.remove('copied');
    }, 5000);
  });
  one('#year').textContent = String(new Date().getFullYear());
  highlight();
})();
