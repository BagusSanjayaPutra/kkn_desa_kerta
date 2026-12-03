/**
 * JELAJAH DESA KERTA - LOGIKA HALAMAN DETAIL DESTINASI
 * Menampilkan rincian faktual lengkap dengan penanganan jujur untuk data yang belum terverifikasi
 */

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('detail-page-content');
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get('slug');
  const id = urlParams.get('id');

  let destination = null;
  if (slug) {
    destination = await DataService.getBySlug(slug);
  } else if (id) {
    destination = await DataService.getById(id);
  }

  // Jika tidak ada parameter atau tidak ditemukan, default ke item pertama sebagai fallback informatif
  if (!destination) {
    const all = await DataService.getDestinations();
    if (all.length > 0) {
      destination = all[0];
    } else {
      renderNotFound(container);
      return;
    }
  }

  renderDetail(container, destination);
});

function renderNotFound(container) {
  const isFileProto = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const katalogLink = isFileProto ? 'katalog.html' : '/katalog';
  container.innerHTML = `
    <div class="empty-state">
      <h3 class="empty-state-title">Destinasi Tidak Ditemukan</h3>
      <p class="empty-state-desc">Data objek wisata yang dicari tidak tersedia dalam inventaris survei kami.</p>
      <a href="${katalogLink}" class="btn btn-primary">Kembali ke Katalog Wisata</a>
    </div>
  `;
}

/**
 * Format angka Rupiah → "Rp 15.000"
 */
function formatRupiah(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 'Rp 0';
  return 'Rp ' + Math.floor(n).toLocaleString('id-ID');
}

/**
 * Resolusi nomor WhatsApp tujuan booking.
 * Prioritas: nomor khusus destinasi → nomor global site-content → nomor fallback admin-config.
 */
async function resolveWhatsappNumber(item) {
  const local = String(item.whatsapp_number || '').replace(/[^0-9]/g, '');
  if (local.length >= 8) return local;

  try {
    const content = await DataService.getSiteContent();
    const global = String((content && content.whatsappNumber) || '').replace(/[^0-9]/g, '');
    if (global.length >= 8) return global;
  } catch (e) { /* abaikan */ }

  return '';
}

/**
 * Panel harga + badge status booking (ditampilkan sebelum form booking)
 */
function renderPricePanel(item) {
  const price = Number(item.price) || 0;
  const priceChild = Number(item.price_child) || 0;
  const isBookable = item.is_bookable === true;

  const adultLine = price > 0
    ? `<span class="price-amount">${formatRupiah(price)} <small>/ orang</small></span>`
    : `<span class="price-amount price-free">Gratis</span>`;

  const childLine = priceChild > 0
    ? `<span class="price-amount">${formatRupiah(priceChild)} <small>/ anak-anak</small></span>`
    : `<span class="price-amount price-free">Gratis <small>/ anak-anak</small></span>`;

  return `
    <div class="price-panel">
      <div class="price-panel-head">
        <span class="info-item-label">Estimasi Harga Tiket</span>
        <span class="badge ${isBookable ? 'badge-bookable' : 'badge-not-bookable'}">
          ${isBookable ? 'Bisa Dibooking' : 'Belum Bisa Dibooking'}
        </span>
      </div>
      <div class="price-row">
        <span class="price-label">Dewasa</span>
        ${adultLine}
      </div>
      <div class="price-row">
        <span class="price-label">Anak-anak</span>
        ${childLine}
      </div>
      <p class="price-note">${escapeHtml(item.entranceFee || 'Harga dapat berubah sewaktu-waktu sesuai kebijakan pengelola.')}</p>
    </div>
  `;
}

/**
 * Form booking + kalkulasi real-time + tombol Booking via WhatsApp
 */
function renderBookingSection(item) {
  const isBookable = item.is_bookable === true;

  if (!isBookable) {
    return `
      <div class="booking-unavailable">
        <p><strong>Destinasi ini belum dapat dibooking secara online.</strong></p>
        <p>Silakan hubungi pengelola atau sekretariat desa untuk koordinasi kunjungan Anda.</p>
      </div>
    `;
  }

  const price = Number(item.price) || 0;
  const priceChild = Number(item.price_child) || 0;
  const today = new Date().toISOString().split('T')[0];

  return `
    <div class="booking-form-wrap">
      <p class="booking-intro">
        Isi data di bawah ini untuk mengirim permintaan booking ke admin Desa Kerta melalui WhatsApp.
        Estimasi biaya dihitung otomatis dari harga tiket destinasi ini.
      </p>

      <form id="booking-form" class="booking-form" novalidate>
        <div class="booking-form-grid">
          <div class="form-field form-field-full">
            <label for="bk-name">Nama Lengkap Pengunjung <span class="req">*</span></label>
            <input type="text" id="bk-name" name="name" placeholder="Contoh: I Wayan Adi" autocomplete="name" required />
            <span class="field-error" data-error-for="bk-name"></span>
          </div>

          <div class="form-field">
            <label for="bk-date">Tanggal Kunjungan <span class="req">*</span></label>
            <input type="date" id="bk-date" name="date" min="${today}" required />
            <span class="field-error" data-error-for="bk-date"></span>
          </div>

          <div class="form-field">
            <label for="bk-adult">Jumlah Dewasa <span class="req">*</span></label>
            <input type="number" id="bk-adult" name="adult" min="1" max="500" step="1" value="1" required />
            <span class="field-error" data-error-for="bk-adult"></span>
          </div>

          <div class="form-field">
            <label for="bk-child">Jumlah Anak-anak</label>
            <input type="number" id="bk-child" name="child" min="0" max="500" step="1" value="0" />
            <span class="field-error" data-error-for="bk-child"></span>
          </div>

          <div class="form-field form-field-full">
            <label for="bk-note">Catatan Tambahan <span style="font-weight:400; color:var(--color-text-subtle);">(opsional)</span></label>
            <textarea id="bk-note" name="note" rows="3" placeholder="Contoh: Rombongan 2 bus, membutuhkan pemandu..."></textarea>
          </div>
        </div>

        <div class="booking-summary" aria-live="polite">
          <div class="summary-title">Rincian Estimasi Biaya</div>
          <div class="summary-line" id="sum-adult-line">
            <span id="sum-adult-label">Dewasa × 1</span>
            <span id="sum-adult-total">${formatRupiah(price)}</span>
          </div>
          <div class="summary-line" id="sum-child-line">
            <span id="sum-child-label">Anak-anak × 0</span>
            <span id="sum-child-total">${formatRupiah(0)}</span>
          </div>
          <div class="summary-total">
            <span>Total Estimasi</span>
            <strong id="sum-grand-total">${formatRupiah(price)}</strong>
          </div>
        </div>

        <button type="submit" class="btn btn-primary booking-submit-btn">
          Booking via WhatsApp
        </button>
        <p class="booking-hint">
          Data booking tidak disimpan di website — Anda akan diarahkan ke WhatsApp dengan pesan yang sudah terisi otomatis.
        </p>
      </form>
    </div>
  `;
}

/**
 * Inisialisasi kalkulasi real-time & submit ke WhatsApp
 */
function initBookingForm(item, whatsappNumber) {
  const form = document.getElementById('booking-form');
  if (!form) return;

  const priceAdult = Number(item.price) || 0;
  const priceChild = Number(item.price_child) || 0;

  const nameInput = document.getElementById('bk-name');
  const dateInput = document.getElementById('bk-date');
  const adultInput = document.getElementById('bk-adult');
  const childInput = document.getElementById('bk-child');
  const noteInput = document.getElementById('bk-note');

  const sumAdultLabel = document.getElementById('sum-adult-label');
  const sumAdultTotal = document.getElementById('sum-adult-total');
  const sumChildLine = document.getElementById('sum-child-line');
  const sumChildLabel = document.getElementById('sum-child-label');
  const sumChildTotal = document.getElementById('sum-child-total');
  const sumGrand = document.getElementById('sum-grand-total');

  function readCounts() {
    let adult = parseInt(adultInput.value, 10);
    let child = parseInt(childInput.value, 10);
    if (!Number.isFinite(adult) || adult < 1) adult = adultInput.value === '' ? 1 : Math.max(1, adult || 1);
    if (!Number.isFinite(child) || child < 0) child = 0;
    return { adult, child };
  }

  function updateSummary() {
    const { adult, child } = readCounts();
    const adultTotal = adult * priceAdult;
    const childTotal = child * priceChild;
    const grand = adultTotal + childTotal;

    sumAdultLabel.textContent = `Dewasa × ${adult} @ ${formatRupiah(priceAdult)}`;
    sumAdultTotal.textContent = formatRupiah(adultTotal);

    if (priceChild > 0 || child > 0) {
      sumChildLine.style.display = '';
      sumChildLabel.textContent = `Anak-anak × ${child} @ ${formatRupiah(priceChild)}`;
      sumChildTotal.textContent = formatRupiah(childTotal);
    } else {
      sumChildLine.style.display = 'none';
    }

    sumGrand.textContent = formatRupiah(grand);
    return { adult, child, grand };
  }

  ['input', 'change'].forEach(evt => {
    adultInput.addEventListener(evt, updateSummary);
    childInput.addEventListener(evt, updateSummary);
  });
  updateSummary();

  function setFieldError(id, message) {
    const span = form.querySelector(`[data-error-for="${id}"]`);
    const input = document.getElementById(id);
    if (span) span.textContent = message || '';
    if (input) input.classList.toggle('is-invalid', !!message);
    return !message;
  }

  function validate() {
    let ok = true;

    ok = setFieldError('bk-name', nameInput.value.trim() ? '' : 'Nama lengkap wajib diisi.') && ok;

    if (!dateInput.value) {
      ok = setFieldError('bk-date', 'Tanggal kunjungan wajib dipilih.') && ok;
    } else if (dateInput.min && dateInput.value < dateInput.min) {
      ok = setFieldError('bk-date', 'Tanggal kunjungan tidak boleh di masa lalu.') && ok;
    } else {
      ok = setFieldError('bk-date', '') && ok;
    }

    const adultRaw = parseInt(adultInput.value, 10);
    if (!Number.isFinite(adultRaw) || adultRaw < 1) {
      ok = setFieldError('bk-adult', 'Jumlah dewasa minimal 1 orang.') && ok;
    } else if (adultRaw > 500) {
      ok = setFieldError('bk-adult', 'Jumlah dewasa maksimal 500 orang.') && ok;
    } else {
      ok = setFieldError('bk-adult', '') && ok;
    }

    const childRaw = childInput.value === '' ? 0 : parseInt(childInput.value, 10);
    if (!Number.isFinite(childRaw) || childRaw < 0) {
      ok = setFieldError('bk-child', 'Jumlah anak-anak tidak boleh negatif.') && ok;
    } else if (childRaw > 500) {
      ok = setFieldError('bk-child', 'Jumlah anak-anak maksimal 500 orang.') && ok;
    } else {
      ok = setFieldError('bk-child', '') && ok;
    }

    return ok;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!validate()) {
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    if (!whatsappNumber) {
      alert('Nomor WhatsApp admin belum dikonfigurasi. Silakan hubungi pengelola desa.');
      return;
    }

    const { adult, child, grand } = updateSummary();
    const nama = nameInput.value.trim();
    const tanggal = dateInput.value;
    const catatan = noteInput.value.trim() || '-';

    // Format tanggal lokal Indonesia (mis. 15 Oktober 2026)
    let tanggalDisplay = tanggal;
    try {
      tanggalDisplay = new Date(tanggal + 'T00:00:00').toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (err) { /* fallback string ISO */ }

    // Pesan sopan: jarak antar baris lega + emoji ditempatkan di posisi wajar
    // (sapaan, penekanan biaya, dan penutup) agar tidak terasa ramai/mepet
    const message =
`Halo Admin Desa Kerta 🙂

Saya ingin melakukan booking dengan detail sebagai berikut:

Tempat: ${item.name}

Nama: ${nama}

Tanggal: ${tanggalDisplay}

Jumlah: ${adult} dewasa, ${child} anak-anak

💰 Estimasi biaya: ${formatRupiah(grand)}

Catatan: ${catatan}

Mohon konfirmasi ketersediaan tempat ya.
Terima kasih 🙏`;

    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener');
  });
}

function renderDetail(container, item) {
  const cat = formatCategoryLabel(item.category);
  const status = formatStatusLabel(item.verificationStatus);
  const hasCoords = DataService.isValidCoordinate(item.coordinates);
  const isFileProto = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const katalogLink = isFileProto ? 'katalog.html' : '/katalog';
  const berandaLink = isFileProto ? '../index.html' : '/';
  
  // Format jalur foto (di server absolut /assets/..., di file:// relatif ../assets/...)
  let photo = (item.photos && item.photos[0]) || {
    url: 'assets/images/destinations/munduk-asri-1.svg',
    caption: 'Dokumentasi belum tersedia',
    source: 'Tim KKN Desa Kerta'
  };
  let photoUrl = photo.url;
  let fallbackSrc = '/assets/images/destinations/munduk-asri-1.svg';

  if (!photoUrl.startsWith('http')) {
    const cleanPath = photoUrl.replace(/^(\.\.\/|\.\/|\/)/, '');
    photoUrl = isFileProto ? '../' + cleanPath : '/' + cleanPath;
    fallbackSrc = isFileProto ? '../assets/images/destinations/munduk-asri-1.svg' : '/assets/images/destinations/munduk-asri-1.svg';
  }

  // Bangun komponen koordinat & peta
  let coordinateSectionHTML = '';
  if (hasCoords) {
    const lat = item.coordinates.latitude;
    const lng = item.coordinates.longitude;
    coordinateSectionHTML = `
      <div class="info-item">
        <span class="info-item-label">Koordinat GPS (Terverifikasi)</span>
        <span class="info-item-value"><code>${lat}, ${lng}</code></span>
        <div id="detail-mini-map" style="width:100%; height:200px; border-radius:var(--radius-md); margin-top:0.65rem; border:1px solid var(--color-border);"></div>
        <a 
          href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" 
          target="_blank" 
          rel="noopener noreferrer" 
          class="btn btn-primary btn-sm" 
          style="margin-top:0.75rem; width:100%;"
        >
          Buka Petunjuk Arah Google Maps &rarr;
        </a>
      </div>
    `;
  } else {
    coordinateSectionHTML = `
      <div class="info-item" style="background:#FFF9E6; border:1px solid #FFE082; padding:1rem; border-radius:var(--radius-md);">
        <span class="info-item-label" style="color:#8D6E18;">Status Titik Koordinat</span>
        <p style="font-size:0.8125rem; color:#705309; line-height:1.5; margin:0.35rem 0 0.5rem;">
          <strong>Menunggu Survei Lapangan GPS:</strong> Sesuai aturan integritas data, tombol petunjuk arah dan titik peta presisi belum diaktifkan sebelum titik gerbang diukur langsung oleh tim survei KKN untuk mencegah disinformasi.
        </p>
        <span style="font-size:0.75rem; color:#8D6E18; font-style:italic;">
          Catatan: ${escapeHtml(item.coordinates?.source || 'Menunggu penentuan titik koordinat.')}
        </span>
      </div>
    `;
  }

  // Fasilitas
  let facilitiesHTML = '';
  if (item.facilities && item.facilities.length > 0) {
    facilitiesHTML = `
      <ul class="facilities-checklist">
        ${item.facilities.map(f => `
          <li>
            <svg class="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${escapeHtml(f)}</span>
          </li>
        `).join('')}
      </ul>
    `;
  } else {
    facilitiesHTML = `<p class="info-item-unconfirmed">Informasi fasilitas sedang diverifikasi tim survei KKN.</p>`;
  }

  // Sumber referensi
  const sourcesList = (item.sources && item.sources.length > 0)
    ? item.sources.map(s => `<li>${escapeHtml(s)}</li>`).join('')
    : '<li>Dokumentasi observasi awal KKN</li>';

  container.innerHTML = `
    <!-- Breadcrumbs -->
    <nav class="detail-breadcrumbs" aria-label="Breadcrumb">
      <a href="${berandaLink}">Beranda</a>
      <span>/</span>
      <a href="${katalogLink}">Katalog Wisata</a>
      <span>/</span>
      <span style="color:var(--color-primary); font-weight:600;">${escapeHtml(item.name)}</span>
    </nav>

    <!-- Header Meta -->
    <div class="detail-header-meta">
      <span class="badge ${cat.class}">${cat.name}</span>
      <span class="badge-status ${status.class}">${status.text}</span>
      <span style="font-size:0.8125rem; color:var(--color-text-subtle);">
        Pembaruan Data: ${item.lastUpdated || 'Oktober 2026'}
      </span>
    </div>

    <h1 class="detail-title">${escapeHtml(item.name)}</h1>

    <!-- Foto & Galeri -->
    <div class="detail-gallery-main">
      <img 
        src="${photoUrl}" 
        alt="${escapeHtml(item.name)}" 
        onerror="this.src='${fallbackSrc}'"
      />
    </div>
    <p class="detail-gallery-caption">
      ${escapeHtml(photo.caption || 'Dokumentasi lapangan')} 
      <span style="display:inline-block; margin-left:0.5rem; font-weight:600;">[Sumber: ${escapeHtml(photo.source || 'Tim KKN')}]</span>
    </p>

    <!-- Layout Dua Kolom: Artikel vs Sidebar Teknis -->
    <div class="detail-layout-grid">
      <!-- Kolom Kiri: Deskripsi Faktual -->
      <div class="detail-main-article">
        <article class="article-block">
          <h3>Ringkasan Faktual Potensi</h3>
          <p style="font-size:1.0625rem; line-height:1.75; color:var(--color-text-main);">
            ${escapeHtml(item.description)}
          </p>
        </article>

        <!-- Blok Harga & Booking (harga ditampilkan sebelum form) -->
        <article class="article-block booking-block">
          <h3>Harga &amp; Booking Kunjungan</h3>
          ${renderPricePanel(item)}
          ${renderBookingSection(item)}
        </article>

        <article class="article-block">
          <h3>Fasilitas &amp; Kondisi Eksisting</h3>
          ${facilitiesHTML}
        </article>

        <article class="article-block">
          <h3>Panduan Akses &amp; Jalur Tempuh</h3>
          <p>${escapeHtml(item.accessNotes || 'Informasi rute dan akses detail sedang dihimpun oleh tim survei.')}</p>
        </article>

        <!-- Kotak Catatan Integritas Data & Audit Lapangan -->
        <div class="verification-audit-box">
          <h5>Transparansi &amp; Sumber Informasi</h5>
          <p>Data halaman ini disusun berdasarkan metodologi verifikasi program kerja KKN Desa Kerta:</p>
          <ul>${sourcesList}</ul>
          <p style="margin-top:0.65rem; font-style:italic;">
            Jika Anda memiliki konfirmasi resmi, ralat data, atau dokumentasi terbaru, silakan laporkan ke sekretariat KKN atau pihak pengelola desa.
          </p>
        </div>
      </div>

      <!-- Kolom Kanan: Sidebar Informasi Praktis -->
      <aside class="detail-sidebar">
        <div class="detail-sidebar-card">
          <h4 class="sidebar-title">Informasi Kunjungan</h4>

          <div class="info-item">
            <span class="info-item-label">Alamat / Lokasi Administratif</span>
            <span class="info-item-value">${escapeHtml(item.address || 'Kawasan Desa Kerta, Kec. Payangan, Gianyar (menunggu detail banjar)')}</span>
          </div>

          <div class="info-item">
            <span class="info-item-label">Jam Operasional / Kunjungan</span>
            <span class="info-item-value ${item.openingHours ? '' : 'info-item-unconfirmed'}">
              ${escapeHtml(item.openingHours || 'Informasi belum tersedia.')}
            </span>
          </div>

          <div class="info-item">
            <span class="info-item-label">Tiket Masuk / Kontribusi</span>
            <span class="info-item-value ${item.entranceFee ? '' : 'info-item-unconfirmed'}">
              ${escapeHtml(item.entranceFee || 'Belum dikonfirmasi.')}
            </span>
          </div>

          <div class="info-item">
            <span class="info-item-label">Kontak Pengelola</span>
            <span class="info-item-value ${item.contact ? '' : 'info-item-unconfirmed'}">
              ${escapeHtml(item.contact || 'Kontak pengelola belum dikonfirmasi.')}
            </span>
          </div>

          ${coordinateSectionHTML}

          <div style="margin-top:0.5rem; pt-3; border-top:1px solid var(--color-border-light);">
            <a href="${katalogLink}" class="btn btn-outline btn-sm" style="width:100%;">
              &larr; Lihat Destinasi Lainnya
            </a>
          </div>
        </div>
      </aside>
    </div>
  `;

  // Jika memiliki koordinat valid dan Leaflet tersedia, render mini map
  if (hasCoords && typeof L !== 'undefined') {
    const lat = item.coordinates.latitude;
    const lng = item.coordinates.longitude;
    const miniMap = L.map('detail-mini-map', {
      zoomControl: false,
      scrollWheelZoom: false
    }).setView([lat, lng], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(miniMap);

    L.marker([lat, lng]).addTo(miniMap)
      .bindPopup(`<strong>${escapeHtml(item.name)}</strong>`)
      .openPopup();
  }

  // Inisialisasi form booking (kalkulasi harga real-time + tombol WhatsApp)
  if (item.is_bookable === true) {
    resolveWhatsappNumber(item).then(waNumber => {
      initBookingForm(item, waNumber);
    }).catch(() => initBookingForm(item, ''));
  }
}
