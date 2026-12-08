/* SiKaret Landing Page: Tablists, Live Simulators, Sticky Header & Firebase Auth Gate */
'use strict';

const KW_PER_TON = 10;
const WARN_THRESHOLD = 5_000_000;
const DANGER_THRESHOLD = 0;

function formatRupiah(angka) {
  const abs = Math.abs(Math.round(angka));
  const formatted = abs.toLocaleString('id-ID');
  return (angka < 0 ? '-Rp ' : 'Rp ') + formatted;
}

function formatDecimal(n, maxDigits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '0';
  const num = parseFloat(n);
  if (Number.isNaN(num)) return '0';
  const factor = Math.pow(10, maxDigits);
  const rounded = Math.round(num * factor) / factor;
  return rounded.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits
  });
}

function parseRupiahInput(val) {
  if (val === null || val === undefined || val === '') return 0;
  const clean = String(val).replace(/\D/g, '');
  return clean ? parseInt(clean, 10) : 0;
}

function attachRupiahAutoFormat(inputEl, onChange) {
  if (!inputEl) return;
  inputEl.addEventListener('input', () => {
    const clean = inputEl.value.replace(/\D/g, '');
    inputEl.value = clean ? parseInt(clean, 10).toLocaleString('id-ID') : '';
    if (typeof onChange === 'function') onChange();
  });
}

function calculateTimbangan(angkatanList, hargaKg, depositAwal) {
  const rawKw = angkatanList.reduce((sum, v) => sum + (Number.isFinite(v) && v > 0 ? v : 0), 0);
  const totalKw = Math.round(rawKw * 10000) / 10000;
  const totalTon = Math.round((totalKw / KW_PER_TON) * 100000) / 100000;
  const hargaTon = (Number.isFinite(hargaKg) && hargaKg > 0 ? hargaKg : 0) * 1000;
  const totalNilai = Math.round(totalTon * hargaTon);
  const sisaDeposit = Math.round((Number.isFinite(depositAwal) ? depositAwal : 0) - totalNilai);

  let statusKey = 'ok';
  let statusText = 'Aman';
  if (sisaDeposit < DANGER_THRESHOLD) {
    statusKey = 'danger';
    statusText = 'Kurang Bayar (Bon)';
  } else if (sisaDeposit <= WARN_THRESHOLD) {
    statusKey = 'warn';
    statusText = 'Menipis';
  }

  return { totalKw, totalTon, hargaTon, totalNilai, sisaDeposit, statusKey, statusText };
}

function calculatePenjualanPabrik(muatKg, pabrikKg, hargaJualKg, modalHpp, biayaJalan) {
  const muat = Number.isFinite(muatKg) && muatKg > 0 ? muatKg : 0;
  const pabrik = Number.isFinite(pabrikKg) && pabrikKg > 0 ? pabrikKg : 0;
  const harga = Number.isFinite(hargaJualKg) && hargaJualKg > 0 ? hargaJualKg : 0;
  const modal = Number.isFinite(modalHpp) && modalHpp > 0 ? modalHpp : 0;
  const biaya = Number.isFinite(biayaJalan) && biayaJalan > 0 ? biayaJalan : 0;

  const susutKg = muat > 0 && pabrik > 0 ? Math.round((muat - pabrik) * 100) / 100 : 0;
  const susutPct = muat > 0 && pabrik > 0 ? Math.round(((susutKg / muat) * 100) * 100) / 100 : 0;
  const omzetBruto = Math.round(pabrik * harga);
  const labaBersih = Math.round(omzetBruto - modal - biaya);

  return { susutKg, susutPct, omzetBruto, modal, biaya, labaBersih };
}

/* WAI-ARIA APG tablist controller shared by Hero showcase and Workbench tabs */
function initTablist(tablistEl, onChange) {
  if (!tablistEl) return null;
  const tabs = Array.from(tablistEl.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return null;

  function selectTab(targetTab, shouldFocus = false) {
    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.setAttribute('tabindex', isSelected ? '0' : '-1');
      const panelId = tab.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) panel.classList.toggle('hidden', !isSelected);
    });
    if (shouldFocus) targetTab.focus();
    if (typeof onChange === 'function') onChange(targetTab);
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        selectTab(tabs[nextIdx], true);
      }
    });
  });

  return { selectTab };
}

let lenisInstance = null;

function pausePageScroll() {
  if (lenisInstance) lenisInstance.stop();
  document.body.style.overflow = 'hidden';
}

function resumePageScroll() {
  document.body.style.overflow = '';
  if (lenisInstance) lenisInstance.start();
}

function initSmoothScroll(onScrollFrame) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced && typeof window.Lenis === 'function') {
    lenisInstance = new window.Lenis({
      autoRaf: true,
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: 0 }
    });
    if (typeof onScrollFrame === 'function') {
      lenisInstance.on('scroll', onScrollFrame);
    }
  }
}

function initScrollHeaderAndActiveNav() {
  const header = document.getElementById('siteHeader');
  const heroCopy = document.querySelector('.hero-copy-band');
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
  const trackedSections = navLinks
    .map((link) => {
      const id = (link.getAttribute('href') || '').replace(/^#/, '');
      const section = id ? document.getElementById(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  function updateScrollUI() {
    const scrollY = lenisInstance ? lenisInstance.scroll : window.scrollY;
    if (header && heroCopy) {
      const threshold = heroCopy.offsetHeight + 40;
      header.classList.toggle('is-stuck', scrollY > threshold);
    }

    let activeLink = null;
    const probeY = 160;
    for (const item of trackedSections) {
      const rect = item.section.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        activeLink = item.link;
        break;
      }
    }

    navLinks.forEach((link) => {
      const isActive = link === activeLink;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();
  return updateScrollUI;
}

function initSimulator() {
  const depositInput = document.getElementById('simDepositAwal');
  const hargaInput = document.getElementById('simHargaKg');
  const rowsContainer = document.getElementById('simRowsContainer');
  const btnAddRow = document.getElementById('btnSimAddRow');
  const btnReset = document.getElementById('btnSimResetSample');
  const btnClear = document.getElementById('btnSimClear');

  const emptyState = document.getElementById('simEmptyState');
  const resultBody = document.getElementById('simResultBody');
  const outKw = document.getElementById('simTotalKw');
  const outTon = document.getElementById('simTotalTon');
  const outHargaTon = document.getElementById('simHargaTon');
  const outNilai = document.getElementById('simTotalNilai');
  const outSisa = document.getElementById('simSisaDeposit');
  const outBadge = document.getElementById('simStatusBadge');

  if (!rowsContainer) return;

  function updateSimulatorResult() {
    const rowInputs = Array.from(rowsContainer.querySelectorAll('.sim-kw-input'));
    const angkatanValues = rowInputs.map((el) => parseFloat(el.value) || 0);
    const hargaKg = parseRupiahInput(hargaInput.value);
    const depositAwal = parseRupiahInput(depositInput.value);

    const res = calculateTimbangan(angkatanValues, hargaKg, depositAwal);

    if (res.totalKw <= 0 || hargaKg <= 0) {
      emptyState.classList.remove('hidden');
      resultBody.classList.add('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    resultBody.classList.remove('hidden');

    outKw.textContent = `${formatDecimal(res.totalKw, 2)} Kw`;
    outTon.textContent = `${formatDecimal(res.totalTon, 3)} Ton`;
    outHargaTon.textContent = `${formatRupiah(hargaKg)}/Kg (${formatRupiah(res.hargaTon)}/Ton)`;
    outNilai.textContent = formatRupiah(res.totalNilai);
    outSisa.textContent = formatRupiah(res.sisaDeposit);

    outBadge.textContent = res.statusText;
    outBadge.className = `status-tag status-${res.statusKey}`;
  }

  function refreshRowLabels() {
    const rows = Array.from(rowsContainer.querySelectorAll('.sim-angkatan-row'));
    rows.forEach((row, idx) => {
      const label = row.querySelector('.sim-angkatan-label');
      const input = row.querySelector('.sim-kw-input');
      const removeBtn = row.querySelector('.btn-remove-row');
      const num = idx + 1;
      const inputId = `simAngkatan${num}`;
      if (label) {
        label.setAttribute('for', inputId);
        label.textContent = `Angkatan ${num}`;
      }
      if (input) {
        input.id = inputId;
        input.name = inputId;
      }
      if (removeBtn) {
        removeBtn.setAttribute('aria-label', `Hapus angkatan ${num}`);
        removeBtn.disabled = rows.length <= 1;
      }
    });
  }

  function addSimRow(initialValue = '') {
    const row = document.createElement('div');
    row.className = 'sim-angkatan-row';

    const label = document.createElement('label');
    label.className = 'sim-angkatan-label';

    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'field-input tabular-input sim-kw-input';
    input.step = 'any';
    input.min = '0';
    input.autocomplete = 'off';
    input.placeholder = 'Contoh: 12.5…';
    input.value = initialValue;

    const unit = document.createElement('span');
    unit.className = 'sim-unit-tag';
    unit.textContent = 'Kw';

    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'btn-remove-row';
    btnRemove.textContent = 'Hapus';

    input.addEventListener('input', updateSimulatorResult);
    btnRemove.addEventListener('click', () => {
      if (rowsContainer.children.length > 1) {
        row.remove();
        refreshRowLabels();
        updateSimulatorResult();
      }
    });

    row.append(label, input, unit, btnRemove);
    rowsContainer.appendChild(row);
    refreshRowLabels();
  }

  function loadSampleRows() {
    rowsContainer.innerHTML = '';
    depositInput.value = '50.000.000';
    hargaInput.value = '11.500';
    ['12.5', '13.2', '11.9'].forEach((val) => addSimRow(val));
    updateSimulatorResult();
  }

  attachRupiahAutoFormat(depositInput, updateSimulatorResult);
  attachRupiahAutoFormat(hargaInput, updateSimulatorResult);

  btnAddRow.addEventListener('click', () => {
    addSimRow('');
    const inputs = rowsContainer.querySelectorAll('.sim-kw-input');
    if (inputs.length) inputs[inputs.length - 1].focus();
    updateSimulatorResult();
  });

  btnReset.addEventListener('click', loadSampleRows);

  btnClear.addEventListener('click', () => {
    rowsContainer.innerHTML = '';
    depositInput.value = '';
    hargaInput.value = '';
    addSimRow('');
    updateSimulatorResult();
  });

  loadSampleRows();
}

function initPabrikSimulator() {
  const muatInput = document.getElementById('simPabrikMuatKg');
  const nettoInput = document.getElementById('simPabrikNettoKg');
  const hargaInput = document.getElementById('simPabrikHargaJual');
  const modalInput = document.getElementById('simPabrikModalHpp');
  const biayaInput = document.getElementById('simPabrikBiayaJalan');
  const btnReset = document.getElementById('btnSimPabrikReset');
  const btnClear = document.getElementById('btnSimPabrikClear');

  const emptyEl = document.getElementById('simPabrikEmpty');
  const resultEl = document.getElementById('simPabrikResult');
  const outSusut = document.getElementById('simOutSusut');
  const outOmzet = document.getElementById('simOutOmzet');
  const outModal = document.getElementById('simOutModal');
  const outBiaya = document.getElementById('simOutBiayaJalan');
  const outLaba = document.getElementById('simOutLaba');

  if (!muatInput || !nettoInput) return;

  function updatePabrikResult() {
    const muatKg = parseFloat(muatInput.value) || 0;
    const nettoKg = parseFloat(nettoInput.value) || 0;
    const hargaJual = parseRupiahInput(hargaInput.value);
    const modalHpp = parseRupiahInput(modalInput.value);
    const biayaJalan = parseRupiahInput(biayaInput.value);

    if (nettoKg <= 0 || hargaJual <= 0) {
      emptyEl.classList.remove('hidden');
      resultEl.classList.add('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    resultEl.classList.remove('hidden');

    const res = calculatePenjualanPabrik(muatKg, nettoKg, hargaJual, modalHpp, biayaJalan);
    outSusut.textContent = muatKg > 0
      ? `${formatDecimal(res.susutKg, 1)} Kg (${formatDecimal(res.susutPct, 2)}%)`
      : '-';
    outOmzet.textContent = formatRupiah(res.omzetBruto);
    outModal.textContent = formatRupiah(res.modal);
    outBiaya.textContent = formatRupiah(res.biaya);
    outLaba.textContent = formatRupiah(res.labaBersih);
    outLaba.className = `sim-value ${res.labaBersih < 0 ? 'text-danger' : 'sim-accent'}`;
  }

  muatInput.addEventListener('input', updatePabrikResult);
  nettoInput.addEventListener('input', updatePabrikResult);
  attachRupiahAutoFormat(hargaInput, updatePabrikResult);
  attachRupiahAutoFormat(modalInput, updatePabrikResult);
  attachRupiahAutoFormat(biayaInput, updatePabrikResult);

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      muatInput.value = '8500';
      nettoInput.value = '8350';
      hargaInput.value = '13.500';
      modalInput.value = '97.750.000';
      biayaInput.value = '4.200.000';
      updatePabrikResult();
    });
  }

  if (btnClear) {
    btnClear.addEventListener('click', () => {
      muatInput.value = '';
      nettoInput.value = '';
      hargaInput.value = '';
      modalInput.value = '';
      biayaInput.value = '';
      updatePabrikResult();
    });
  }

  updatePabrikResult();
}

function initMobileMenu() {
  const btnOpen = document.getElementById('btnMobileMenu');
  const btnClose = document.getElementById('btnCloseMobileMenu');
  const drawer = document.getElementById('mobileMenu');
  const backdrop = document.getElementById('mobileMenuBackdrop');
  if (!btnOpen || !drawer || !backdrop) return;

  function openMenu() {
    drawer.classList.remove('hidden');
    backdrop.classList.remove('hidden');
    drawer.setAttribute('aria-hidden', 'false');
    btnOpen.setAttribute('aria-expanded', 'true');
    pausePageScroll();
    if (btnClose) btnClose.focus();
  }

  function closeMenu() {
    if (drawer.classList.contains('hidden')) return;
    drawer.classList.add('hidden');
    backdrop.classList.add('hidden');
    drawer.setAttribute('aria-hidden', 'true');
    btnOpen.setAttribute('aria-expanded', 'false');
    resumePageScroll();
    btnOpen.focus();
  }

  btnOpen.addEventListener('click', openMenu);
  if (btnClose) btnClose.addEventListener('click', closeMenu);
  backdrop.addEventListener('click', closeMenu);

  drawer.querySelectorAll('a').forEach((el) => {
    el.addEventListener('click', () => {
      drawer.classList.add('hidden');
      backdrop.classList.add('hidden');
      drawer.setAttribute('aria-hidden', 'true');
      btnOpen.setAttribute('aria-expanded', 'false');
      resumePageScroll();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
      closeMenu();
    }
  });
}

function initScrollReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.editorial-card, .workbench-card, .spotlight-card, .faq-card');
  if (!('IntersectionObserver' in window) || !targets.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01 });

  targets.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('is-visible');
      return;
    }
    el.classList.add('reveal-ready');
    observer.observe(el);
  });
}

function initLandingAuthState() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('login') === '1') {
    window.location.replace('login.html?reason=auth');
    return;
  }

  const btnNavLogin = document.getElementById('btnNavLogin');
  const linkNavApp = document.getElementById('linkNavApp');
  const btnMobileLogin = document.getElementById('btnMobileLogin');
  const linkMobileApp = document.getElementById('linkMobileApp');

  let firebaseAuth = null;
  const activeConfig = typeof firebaseConfig !== 'undefined' ? firebaseConfig : null;
  if (typeof firebase !== 'undefined' && activeConfig && activeConfig.apiKey && activeConfig.apiKey !== 'YOUR_API_KEY') {
    try {
      if (!firebase.apps || !firebase.apps.length) {
        firebase.initializeApp(activeConfig);
      }
      if (typeof firebase.auth === 'function') {
        firebaseAuth = firebase.auth();
      }
    } catch (err) {
      console.error('Firebase Auth init error:', err);
    }
  }

  if (firebaseAuth) {
    firebaseAuth.onAuthStateChanged((user) => {
      if (!user) return;
      if (params.get('view') === 'landing') {
        if (btnNavLogin) btnNavLogin.classList.add('hidden');
        if (linkNavApp) linkNavApp.classList.remove('hidden');
        if (btnMobileLogin) btnMobileLogin.classList.add('hidden');
        if (linkMobileApp) linkMobileApp.classList.remove('hidden');
      } else {
        window.location.replace('app.html');
      }
    });
  }
}

function initHeroBackdropToggle() {
  const stage = document.getElementById('heroBgStage');
  const toggleBtn = document.getElementById('btnToggleHeroBg');
  if (!stage || !toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    const isPaused = stage.classList.toggle('is-paused');
    toggleBtn.setAttribute('aria-pressed', String(isPaused));
    toggleBtn.textContent = isPaused ? 'Putar latar' : 'Jeda latar';
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const onScrollFrame = initScrollHeaderAndActiveNav();
  initSmoothScroll(onScrollFrame);
  initHeroBackdropToggle();
  initTablist(document.getElementById('showcaseTabs'));
  const workbenchController = initTablist(document.getElementById('workbenchTabs'));

  document.querySelectorAll('[data-open-pabrik-sim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pabrikTab = document.getElementById('wb-tab-pabrik');
      const simSection = document.getElementById('simulasi');
      if (workbenchController && pabrikTab) workbenchController.selectTab(pabrikTab, false);
      if (lenisInstance && simSection) {
        lenisInstance.scrollTo(simSection, { offset: 0 });
      } else if (simSection) {
        simSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  initSimulator();
  initPabrikSimulator();
  initMobileMenu();
  initScrollReveal();
  initLandingAuthState();
});
