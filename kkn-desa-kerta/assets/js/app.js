/**
 * JELAJAH DESA KERTA - SCRIPT UTAMA APLIKASI
 * Navigasi responsif, helper relative link, interaksi umum
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initDynamicYear();
});

/**
 * Inisialisasi Navigasi Responsif
 */
function initNavbar() {
  const toggleBtn = document.querySelector('.nav-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const header = document.querySelector('.site-header');

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      toggleBtn.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', isOpen);
    });

    // Tutup menu saat menekan tombol Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('open')) {
        navMenu.classList.remove('open');
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.focus();
      }
    });

    // Tutup menu saat mengklik tautan
    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Header scroll shadow effect
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }, { passive: true });
  }

  // Highlight menu aktif berdasarkan path URL
  highlightActiveNav();
}

/**
 * Tandai tautan navigasi yang aktif
 * Fix: Beranda hanya aktif di root path, halaman lain pakai exact/prefix match ketat
 */
function highlightActiveNav() {
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-link');

  // Normalisasi path saat ini
  const normalizedPath = currentPath === '/' ? '/' : currentPath.replace(/\/$/, '');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;

    // Halaman Beranda: hanya aktif jika path benar-benar root
    const isHomeLink = href === '/' || href === 'index.html' || href === './index.html' || href === '../index.html';
    if (isHomeLink) {
      const isHome = normalizedPath === '/' || normalizedPath === '' || normalizedPath.endsWith('/index.html');
      if (isHome) link.classList.add('active');
      return;
    }

    // Halaman lain: normalisasi href dan lakukan exact/prefix match ketat
    const cleanHref = href.replace(/^\.\.\//, '').replace(/^\.\//, '').replace(/^\//, '');
    const normalizedHref = '/' + cleanHref;
    if (
      normalizedPath === normalizedHref ||
      normalizedPath.startsWith(normalizedHref + '/') ||
      normalizedPath.startsWith(normalizedHref + '?')
    ) {
      link.classList.add('active');
    }
  });
}

/**
 * Menampilkan tahun saat ini di footer secara otomatis
 */
function initDynamicYear() {
  const yearEls = document.querySelectorAll('.current-year');
  const nowYear = new Date().getFullYear();
  yearEls.forEach(el => {
    el.textContent = nowYear;
  });
}

/**
 * Utility: escape karakter HTML berbahaya (XSS-safe rendering)
 * Didefinisikan global agar tersedia untuk seluruh halaman publik
 * (termasuk detail.html yang tidak memuat katalog.js / galeri.js).
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Utility: format status verifikasi ke label ramah pengguna
 */
function formatStatusLabel(status) {
  switch (status) {
    case 'verified':
      return { text: 'Terverifikasi Resmi', class: 'badge-status-verified' };
    case 'partially_verified':
      return { text: 'Tercatat Resmi • Titik GPS Menunggu Survei', class: 'badge-status-partially_verified' };
    case 'pending_verification':
    default:
      return { text: 'Dalam Pendataan Lapangan KKN', class: 'badge-status-pending_verification' };
  }
}

/**
 * Utility: format nama kategori
 */
function formatCategoryLabel(cat) {
  switch (cat) {
    case 'alam':
      return { name: 'Wisata Alam', class: 'badge-cat-alam' };
    case 'budaya':
      return { name: 'Wisata Budaya & Purbakala', class: 'badge-cat-budaya' };
    case 'religi':
      return { name: 'Wisata Religi & Spiritual', class: 'badge-cat-religi' };
    case 'agro':
      return { name: 'Agrowisata', class: 'badge-cat-agro' };
    default:
      return { name: cat, class: 'badge-cat-alam' };
  }
}
