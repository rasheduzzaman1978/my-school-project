(function () {
  'use strict';


  const BUILD_INFO_SRC = 'school-site/js/build-info.js';
  const INDEX_JS_SRC = 'school-site/js/index.js';


  /* ---------- Script লোডার ---------- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(src);
      s.onerror = () => {
        console.warn('স্ক্রিপ্ট লোড হয়নি:', src);
        reject(src);
      };
      document.body.appendChild(s);
    });
  }


  /* ---------- Partial (data-include) লোডার ---------- */
  async function loadPartials() {
    const placeholders = Array.from(document.querySelectorAll('[data-include]'));


    await Promise.all(
      placeholders.map(async (el) => {
        const url = el.getAttribute('data-include');
        try {
          const res = await fetch(url, { cache: 'no-cache' });
          if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
          const html = await res.text();
          el.outerHTML = html;
        } catch (err) {
          console.error('Partial লোড ব্যর্থ:', url, err);
        }
      })
    );
  }


  /* ---------- বর্তমান পেজের লিংক হাইলাইট ---------- */
  function highlightActiveLink() {
    const current = location.pathname.split('/').pop() || 'index.html';


    document
      .querySelectorAll('.nav-links a[href], .footer-links a[href]')
      .forEach((a) => {
        const href = a.getAttribute('href').split('#')[0].split('?')[0];
        if (href === current) a.classList.add('active');
      });
  }


  /* ---------- মোবাইল হ্যামবার্গার মেনু ও ড্রপডাউন ---------- */
  function initNavbar() {
    const navbar = document.getElementById('navbar');
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');
    const dropdown = document.getElementById('dropdown');
    const othersMenu = document.getElementById('othersMenu');


    if (!navbar || !menuToggle) return;


    function setMenuState(open) {
      navbar.classList.toggle('active', open);
      if (navLinks) navLinks.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? '✕' : '☰';
    }


    function closeDropdown() {
      if (dropdown) dropdown.classList.remove('active', 'open');
      if (othersMenu) othersMenu.setAttribute('aria-expanded', 'false');
    }


    menuToggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      setMenuState(!navbar.classList.contains('active'));
    });


    if (navLinks) {
      navLinks.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (link && link.id !== 'othersMenu') {
          setMenuState(false);
          closeDropdown();
        }
      });
    }


    if (othersMenu) {
      othersMenu.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const isOpen = dropdown ? !dropdown.classList.contains('active') : false;
        if (dropdown) {
          dropdown.classList.toggle('active', isOpen);
          dropdown.classList.toggle('open', isOpen);
        }
        othersMenu.setAttribute('aria-expanded', String(isOpen));
      });


      othersMenu.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          othersMenu.click();
        }
      });
    }


    document.addEventListener('click', (e) => {
      if (!navbar.contains(e.target)) {
        setMenuState(false);
        closeDropdown();
      }
    });


    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setMenuState(false);
        closeDropdown();
      }
    });


    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        setMenuState(false);
        closeDropdown();
      }
    });
  }


  /* ---------- ফুটারের সময় ও কপিরাইট বছর ---------- */
  function renderLastUpdated() {
    const yearEl = document.getElementById('currentYear');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());


    const el = document.getElementById('lastUpdated');
    if (!el) {
      console.warn('#lastUpdated পাওয়া যায়নি। footer.html চেক করুন।');
      return;
    }


    const raw = window.SITE_LAST_UPDATED;
    if (!raw) {
      el.textContent = 'তথ্য পাওয়া যায়নি';
      console.warn('window.SITE_LAST_UPDATED খালি। build-info.js চেক করুন।');
      return;
    }


    const date = new Date(raw);
    if (isNaN(date.getTime())) {
      el.textContent = 'তারিখের ফরম্যাট ভুল';
      console.warn('SITE_LAST_UPDATED বৈধ তারিখ নয়:', raw);
      return;
    }


    const datePart = new Intl.DateTimeFormat('bn-BD', {
      timeZone: 'Asia/Dhaka',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);


    const timePart = new Intl.DateTimeFormat('bn-BD', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).format(date);


    el.textContent = `${datePart} এ ${timePart}`;
  }


  /* ---------- build-info লোড (সবসময় তাজা) ---------- */
  async function loadBuildInfo() {
    // আগের মান মুছে ফেলা হয়, যাতে ক্যাশ বা পুরোনো স্ক্রিপ্টের মান না থাকে
    window.SITE_LAST_UPDATED = undefined;

    try {
      // প্রতিবার নতুন URL, তাই ব্রাউজার ও CDN ক্যাশ এড়ানো যায়
      await loadScript(BUILD_INFO_SRC + '?v=' + Date.now());
    } catch (e) {
      /* loadScript নিজেই warning দেবে */
    }
  }


  /* ---------- মূল ক্রম ---------- */
  async function init() {
  try {
    await loadPartials();
    highlightActiveLink();
    initNavbar();
    await loadBuildInfo();
    renderLastUpdated();
  } catch (err) {
    console.error('Init ব্যর্থ:', err);
  } finally {
    // সব partial ও তারিখ প্রস্তুত হলে পেজ দেখানো হয়
    document.documentElement.classList.add('site-ready');
  }

  loadScript(INDEX_JS_SRC).catch(() => {});
}


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();