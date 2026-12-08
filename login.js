/* SiKaret Dedicated Login Page: SolidJS Fine-Grained Reactivity + Firebase Auth */
import { createSignal, onMount } from 'https://esm.sh/solid-js@1.9.5';
import { render } from 'https://esm.sh/solid-js@1.9.5/web?deps=solid-js@1.9.5';
import html from 'https://esm.sh/solid-js@1.9.5/html?deps=solid-js@1.9.5';

const WA_CONTACT_URL =
  'https://wa.me/6285236877149?text=Halo%20pengelola%20SiKaret%2C%20saya%20ingin%20mendaftarkan%20akun%20operator.';

function getNextAppUrl() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('next') === 'penjualan') {
    return 'app.html#penjualan/penjualan-kpi';
  }
  return 'app.html';
}

function mapAuthError(err) {
  const code = err && err.code ? err.code : '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Email atau kata sandi salah. Cek lagi penulisan atau hubungi pengelola di WhatsApp 0852-3687-7149.';
  }
  if (code === 'auth/invalid-email') {
    return 'Format email belum benar, contohnya operator@sikaret.id.';
  }
  if (code === 'auth/user-disabled') {
    return 'Akun ini sedang dinonaktifkan. Hubungi pengelola di WhatsApp 0852-3687-7149.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu sering mencoba masuk. Tunggu beberapa menit sebelum mencoba lagi.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Login Email dan Kata Sandi belum diaktifkan di Firebase Console proyek sikaret-app.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Internet terputus. Cek koneksi lalu coba masuk lagi.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain alamat ini belum diizinkan di Firebase Authentication (Authorized domains). Gunakan localhost atau domain hosting resmi.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Halaman login harus dibuka lewat server HTTP (misalnya http://localhost:8095/login.html), bukan langsung dari file://.';
  }
  if (code === 'auth/invalid-api-key' || code === 'auth/api-key-not-valid' || code === 'auth/configuration-not-found') {
    return 'Konfigurasi Firebase Authentication belum sesuai (' + code + ').';
  }
  return code
    ? 'Belum bisa masuk ke akun (' + code + '). Cek koneksi dan coba sebentar lagi.'
    : 'Belum bisa masuk ke akun. Cek koneksi dan coba sebentar lagi.';
}

function initFirebaseAuth() {
  const activeConfig =
    typeof firebaseConfig !== 'undefined'
      ? firebaseConfig
      : typeof window.firebaseConfig !== 'undefined'
        ? window.firebaseConfig
        : null;
  if (
    typeof window.firebase !== 'undefined' &&
    activeConfig &&
    activeConfig.apiKey &&
    activeConfig.apiKey !== 'YOUR_API_KEY'
  ) {
    try {
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(activeConfig);
      }
      if (typeof window.firebase.auth === 'function') {
        return window.firebase.auth();
      }
    } catch (err) {
      console.error('Firebase Auth init error:', err);
    }
  }
  return null;
}

function LoginPage() {
  const [email, setEmail] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [showPassword, setShowPassword] = createSignal(false);
  const [capsLockOn, setCapsLockOn] = createSignal(false);
  const [emailError, setEmailError] = createSignal('');
  const [passwordError, setPasswordError] = createSignal('');
  const [formError, setFormError] = createSignal('');
  const [formNotice, setFormNotice] = createSignal('');
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  let emailInputEl = null;
  let passwordInputEl = null;
  let firebaseAuth = null;

  onMount(() => {
    firebaseAuth = initFirebaseAuth();
    if (firebaseAuth) {
      firebaseAuth.onAuthStateChanged((user) => {
        if (user) {
          window.location.replace(getNextAppUrl());
        }
      });
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'auth' || params.get('login') === '1') {
      setFormNotice('Masuk terlebih dahulu untuk membuka halaman pembukuan SiKaret.');
    }

    if (emailInputEl && window.matchMedia('(pointer: fine)').matches) {
      emailInputEl.focus();
    }
  });

  function handleEmailInput(e) {
    setEmail(e.currentTarget.value);
    if (emailError()) setEmailError('');
    if (formError()) setFormError('');
  }

  function handlePasswordInput(e) {
    setPassword(e.currentTarget.value);
    if (passwordError()) setPasswordError('');
    if (formError()) setFormError('');
  }

  function handlePasswordKeyState(e) {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  }

  function togglePasswordVisibility() {
    setShowPassword((prev) => !prev);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setFormError('');

    const trimmedEmail = email().trim();
    const currentPassword = password();
    setEmail(trimmedEmail);

    let firstInvalidEl = null;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedEmail) {
      setEmailError('Isi alamat email Anda.');
      firstInvalidEl = firstInvalidEl || emailInputEl;
    } else if (!emailPattern.test(trimmedEmail)) {
      setEmailError('Format email belum benar, contohnya operator@sikaret.id.');
      firstInvalidEl = firstInvalidEl || emailInputEl;
    }

    if (!currentPassword) {
      setPasswordError('Isi kata sandi Anda.');
      firstInvalidEl = firstInvalidEl || passwordInputEl;
    }

    if (firstInvalidEl) {
      firstInvalidEl.focus();
      return;
    }

    if (!firebaseAuth) {
      firebaseAuth = initFirebaseAuth();
    }

    if (!firebaseAuth) {
      setFormError('Konfigurasi Firebase Auth belum siap. Pastikan firebase-config.js terpasang.');
      return;
    }

    setIsSubmitting(true);
    try {
      await firebaseAuth.signInWithEmailAndPassword(trimmedEmail, currentPassword);
      window.location.replace(getNextAppUrl());
    } catch (err) {
      console.error('Firebase sign-in error:', err);
      setIsSubmitting(false);
      setFormError(mapAuthError(err));
    }
  }

  return html`
    <div class="login-minimal-page">
      <header class="login-minimal-header">
        <a href="index.html?view=landing" class="login-brand" translate="no">
          <img src="assets/images/sikaret-logo.svg" alt="" width="24" height="24" class="brand-mark" aria-hidden="true" />
          <span>SiKaret</span>
        </a>
        <a href="index.html?view=landing" class="login-back-link">Kembali ke halaman depan</a>
      </header>

      <main id="konten-login" class="login-minimal-main">
        <section class="login-minimal-box" aria-labelledby="loginPageTitle">
          <div class="login-minimal-head">
            <h1 id="loginPageTitle" class="login-minimal-title">Masuk ke <span translate="no">SiKaret</span></h1>
            <p class="login-minimal-sub">
              Akun operator didaftarkan oleh pengelola, <a href=${WA_CONTACT_URL} target="_blank" rel="noopener noreferrer" class="login-inline-link">hubungi kami</a>.
            </p>
          </div>

          <form id="formLogin" class="login-form" onSubmit=${handleSubmit} novalidate>
            ${() =>
              formNotice()
                ? html`
                    <div id="loginFormNotice" class="form-notice" role="status" aria-live="polite">
                      ${() => formNotice()}
                    </div>
                  `
                : null}

            ${() =>
              formError()
                ? html`
                    <div id="loginFormError" class="form-alert" role="alert" aria-live="polite">
                      ${() => formError()}
                    </div>
                  `
                : null}

            <div class="field-group">
              <label class="field-label" for="loginEmail">Email</label>
              <input
                ref=${(el) => (emailInputEl = el)}
                type="email"
                id="loginEmail"
                name="email"
                class="field-input"
                autocomplete="email"
                inputmode="email"
                spellcheck="false"
                placeholder="operator@sikaret.id…"
                value=${() => email()}
                onInput=${handleEmailInput}
                aria-invalid=${() => (emailError() ? 'true' : undefined)}
                aria-describedby="loginEmailError"
                required
              />
              ${() =>
                emailError()
                  ? html`<p id="loginEmailError" class="field-error" aria-live="polite">${() => emailError()}</p>`
                  : null}
            </div>

            <div class="field-group">
              <label class="field-label" for="loginPassword">Kata sandi</label>
              <div class="password-wrap">
                <input
                  ref=${(el) => (passwordInputEl = el)}
                  type=${() => (showPassword() ? 'text' : 'password')}
                  id="loginPassword"
                  name="password"
                  class="field-input password-input"
                  autocomplete="current-password"
                  spellcheck="false"
                  placeholder="Masukkan kata sandi…"
                  value=${() => password()}
                  onInput=${handlePasswordInput}
                  onKeyUp=${handlePasswordKeyState}
                  onKeyDown=${handlePasswordKeyState}
                  onBlur=${() => setCapsLockOn(false)}
                  aria-invalid=${() => (passwordError() ? 'true' : undefined)}
                  aria-describedby="loginPasswordError"
                  required
                />
                <button
                  type="button"
                  id="btnTogglePassword"
                  class="password-toggle-btn"
                  onClick=${togglePasswordVisibility}
                  aria-label=${() => (showPassword() ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi')}
                  aria-pressed=${() => String(showPassword())}
                >
                  ${() => (showPassword() ? 'Sembunyikan' : 'Tampilkan')}
                </button>
              </div>
              ${() =>
                capsLockOn() ? html`<p class="login-capslock-note" role="status">Caps Lock sedang aktif.</p>` : null}
              ${() =>
                passwordError()
                  ? html`<p id="loginPasswordError" class="field-error" aria-live="polite">${() => passwordError()}</p>`
                  : null}
            </div>

            <button
              type="submit"
              id="btnSubmitLogin"
              class="btn-primary w-full btn-login-submit"
              disabled=${() => isSubmitting()}
            >
              ${() => (isSubmitting() ? html`<span class="btn-spinner" aria-hidden="true"></span>` : null)}
              <span class="btn-label">Masuk ke pembukuan</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  `;
}

const mountEl = document.getElementById('loginApp');
if (mountEl) {
  render(() => LoginPage(), mountEl);
}
