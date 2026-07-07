/* =========================================================
   PORTOFOLIO MAHASISWA — KELOMPOK 7
   script.js
   Berisi: navigasi (tema, menu mobile, tab aktif),
   pemuatan data JSON, render kartu proyek,
   pencarian + filter, halaman detail, dan validasi form.
   ========================================================= */

/* ---------- Util: path data.json relatif terhadap halaman ---------- */
function getDataPath() {
  // index.html ada di root, halaman lain ada di /pages/
  const isInPages = window.location.pathname.includes('/pages/');
  return isInPages ? '../data/data-portofolio.json' : 'data/data-portofolio.json';
}

/* ---------- 1. TEMA GELAP / TERANG ---------- */
function initTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem('portofolio-theme') || 'dark';
  root.setAttribute('data-theme', saved);

  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  updateThemeLabel(btn, saved);

  btn.addEventListener('click', function () {
    const current = root.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('portofolio-theme', next);
    updateThemeLabel(btn, next);
  });
}

function updateThemeLabel(btn, mode) {
  btn.textContent = mode === 'dark' ? '☾ gelap' : '☀ terang';
}

/* ---------- 2. NAVIGASI: menu mobile & tab aktif ---------- */
function initNav() {
  const toggle = document.getElementById('navToggle');
  const tabs = document.getElementById('navTabs');
  if (toggle && tabs) {
    toggle.addEventListener('click', function () {
      tabs.classList.toggle('open');
    });
  }

  // Tandai tab aktif berdasarkan nama file saat ini
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-tabs a').forEach(function (link) {
    const linkFile = link.getAttribute('href').split('/').pop();
    if (linkFile === current) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/* ---------- 3. AMBIL DATA JSON ---------- */
function loadProjects() {
  return fetch(getDataPath())
    .then(function (res) {
      if (!res.ok) throw new Error('Gagal memuat data proyek (' + res.status + ')');
      return res.json();
    })
    .catch(function (err) {
      console.error(err);
      return [];
    });
}

/* ---------- 4. RENDER SATU KARTU PROYEK (elemen JSON-card) ---------- */
function renderProjectCard(project) {
  const statusClass = project.status === 'Selesai' ? 'badge-selesai' : 'badge-berjalan';
  const techTags = project.teknologi
    .map(function (t) { return '<span class="tech-tag">' + t + '</span>'; })
    .join('');

  return (
    '<article class="json-card" data-id="' + project.id + '">' +
      '<div class="json-card-head">' +
        '<span>proyek.json</span>' +
        '<span class="badge ' + statusClass + '">' + project.status + '</span>' +
      '</div>' +
      '<div class="json-card-body">' +
        '<p class="row"><span class="key">namaProyek</span>: <span class="val">"' + project.namaProyek + '"</span></p>' +
        '<p class="row"><span class="key">kategori</span>: <span class="val">"' + project.kategori + '"</span></p>' +
        '<p class="row"><span class="key">tahun</span>: <span class="val">' + project.tahun + '</span></p>' +
        '<p class="desc-line">' + project.deskripsi + '</p>' +
      '</div>' +
      '<div class="json-card-foot">' +
        '<div class="tech-tags">' + techTags + '</div>' +
        '<a class="link-detail" href="' + (window.location.pathname.includes('/pages/') ? 'detail.html' : 'pages/detail.html') + '?id=' + project.id + '">Lihat detail →</a>' +
      '</div>' +
    '</article>'
  );
}

/* ---------- 5. HALAMAN BERANDA: proyek unggulan + skill bar ---------- */
function initHomeFeatured() {
  const wrap = document.getElementById('featuredProjects');
  if (!wrap) return;

  loadProjects().then(function (data) {
    const featured = data.slice(0, 3); // 3 proyek pertama sebagai unggulan
    wrap.innerHTML = featured.map(renderProjectCard).join('');
  });
}

function initSkillBars() {
  const bars = document.querySelectorAll('.skill-fill');
  if (!bars.length) return;

  // Animasi mengisi bar setelah halaman siap (fitur tambahan opsional)
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const el = entry.target;
        el.style.width = el.dataset.percent + '%';
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.3 });

  bars.forEach(function (bar) { observer.observe(bar); });
}

/* ---------- 6. HALAMAN DAFTAR: pencarian + filter kategori/status ---------- */
function initDaftarPage() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;

  const searchInput = document.getElementById('searchInput');
  const categorySelect = document.getElementById('categoryFilter');
  const statusSelect = document.getElementById('statusFilter');
  const countEl = document.getElementById('resultsCount');
  const emptyState = document.getElementById('emptyState');

  let allProjects = [];

  function applyFilters() {
    const keyword = searchInput.value.trim().toLowerCase();
    const category = categorySelect.value;
    const status = statusSelect.value;

    const filtered = allProjects.filter(function (project) {
      const matchKeyword = keyword === '' || project.namaProyek.toLowerCase().includes(keyword);
      const matchCategory = category === 'semua' || project.kategori === category;
      const matchStatus = status === 'semua' || project.status === status;
      return matchKeyword && matchCategory && matchStatus;
    });

    renderResults(filtered);
  }

  function renderResults(list) {
    if (list.length === 0) {
      grid.innerHTML = '';
      emptyState.style.display = 'block';
    } else {
      emptyState.style.display = 'none';
      grid.innerHTML = list.map(renderProjectCard).join('');
    }
    countEl.innerHTML = 'Menampilkan <strong>' + list.length + '</strong> dari <strong>' + allProjects.length + '</strong> proyek';
  }

  loadProjects().then(function (data) {
    allProjects = data;
    renderResults(allProjects);
  });

  searchInput.addEventListener('input', applyFilters);
  categorySelect.addEventListener('change', applyFilters);
  statusSelect.addEventListener('change', applyFilters);
}

/* ---------- 7. HALAMAN DETAIL ---------- */
function initDetailPage() {
  const container = document.getElementById('detailContainer');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id'), 10);

  loadProjects().then(function (data) {
    const project = data.find(function (p) { return p.id === id; });

    if (!project) {
      container.innerHTML =
        '<div class="empty-state">Proyek tidak ditemukan. ' +
        '<a class="link-detail" href="daftar.html">Kembali ke daftar proyek</a></div>';
      return;
    }

    const statusClass = project.status === 'Selesai' ? 'badge-selesai' : 'badge-berjalan';
    const techTags = project.teknologi
      .map(function (t) { return '<span class="tech-tag">' + t + '</span>'; })
      .join('');

    container.innerHTML =
      '<div class="detail-wrap">' +
        '<div class="detail-header">' +
          '<div><h2>' + project.namaProyek + '</h2><div class="tech-tags">' + techTags + '</div></div>' +
          '<span class="badge ' + statusClass + '">' + project.status + '</span>' +
        '</div>' +
        '<div class="detail-body">' +
          '<div class="detail-row"><span class="key">id</span><span class="val">' + project.id + '</span></div>' +
          '<div class="detail-row"><span class="key">kategori</span><span class="val">' + project.kategori + '</span></div>' +
          '<div class="detail-row"><span class="key">tahun</span><span class="val">' + project.tahun + '</span></div>' +
          '<div class="detail-row"><span class="key">status</span><span class="val">' + project.status + '</span></div>' +
          '<div class="detail-row"><span class="key">deskripsi</span><span class="val">' + project.deskripsi + '</span></div>' +
          '<div class="detail-row"><span class="key">linkDemo</span><span class="val"><a class="link-detail" href="' + project.linkDemo + '" target="_blank" rel="noopener">' + project.linkDemo + '</a></span></div>' +
        '</div>' +
      '</div>';

    document.title = project.namaProyek + ' · Detail Proyek · Portofolio Kelompok 7';
  });
}

/* ---------- 8. HALAMAN FORM KONTAK: validasi ---------- */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const nameField = document.getElementById('fieldNama');
  const emailField = document.getElementById('fieldEmail');
  const messageField = document.getElementById('fieldPesan');
  const confirmCard = document.getElementById('confirmCard');

  const nameInput = document.getElementById('inputNama');
  const emailInput = document.getElementById('inputEmail');
  const messageInput = document.getElementById('inputPesan');

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setInvalid(field, invalid) {
    field.classList.toggle('invalid', invalid);
  }

  function validate() {
    let valid = true;

    // Nama wajib diisi
    if (nameInput.value.trim() === '') {
      setInvalid(nameField, true);
      valid = false;
    } else {
      setInvalid(nameField, false);
    }

    // Email wajib valid
    if (!emailRegex.test(emailInput.value.trim())) {
      setInvalid(emailField, true);
      valid = false;
    } else {
      setInvalid(emailField, false);
    }

    // Pesan minimal 20 karakter
    if (messageInput.value.trim().length < 20) {
      setInvalid(messageField, true);
      valid = false;
    } else {
      setInvalid(messageField, false);
    }

    return valid;
  }

  // Validasi realtime saat mengetik (event: input)
  [nameInput, emailInput, messageInput].forEach(function (input) {
    input.addEventListener('input', validate);
  });

  // Validasi saat submit (event: submit)
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const isValid = validate();

    if (!isValid) {
      confirmCard.classList.remove('show');
      return;
    }

    // Tampilkan ringkasan / pesan konfirmasi kontak
    document.getElementById('confirmNama').textContent = nameInput.value.trim();
    document.getElementById('confirmEmail').textContent = emailInput.value.trim();
    document.getElementById('confirmPesan').textContent = messageInput.value.trim();
    confirmCard.classList.add('show');
    confirmCard.scrollIntoView({ behavior: 'smooth', block: 'center' });

    form.reset();
    [nameField, emailField, messageField].forEach(function (f) { setInvalid(f, false); });
  });
}

/* ---------- Inisialisasi semua modul saat DOM siap ---------- */
document.addEventListener('DOMContentLoaded', function () {
  initTheme();
  initNav();
  initHomeFeatured();
  initSkillBars();
  initDaftarPage();
  initDetailPage();
  initContactForm();
});