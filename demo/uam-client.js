/*
 * demo/uam-client.js — Lightweight User Administration & Access Management (UAM) UI
 * for PVPT (MANG_08 v42.0.0).
 *
 * Authorized UI surfaces ONLY (zero redesign of existing PVPT pages):
 * - Login & First-Run Primary Admin Bootstrap overlay (no public sign-up)
 * - Access-Denied / Schedule-Restricted screen
 * - Minimal authenticated user identity & Logout button in .topbar
 * - Compact Primary Admin panel inside Settings -> Roles & Access (sources / access)
 *
 * Tokens are NEVER stored in localStorage or sessionStorage (HttpOnly cookie + optional in-memory Bearer).
 */
(function () {
  'use strict';

  var inMemoryToken = '';
  var uamState = {
    checked: false,
    authEnabled: true,
    needsBootstrap: false,
    defaultTimeZone: 'Asia/Tehran',
    user: null,
    permissions: null,
    allowedCartables: [],
    denialCode: '',
    denialDetail: null,
    adminTab: 'users',
    adminData: null,
    adminError: '',
    adminNotice: '',
    editingUserUid: '',
    editingRoleId: '',
    logType: 'activity',
    logFilterEmail: '',
    logFilterAction: '',
    logFilterDate: '',
    activityLogs: [],
    auditLogs: [],
  };

  var DENIAL_TEXT = {
    BEFORE_START_DATE: 'دسترسی شما هنوز شروع نشده است (پیش از تاریخ مجاز).',
    AFTER_END_DATE: 'دوره دسترسی شما به پایان رسیده است.',
    WEEKDAY_NOT_PERMITTED: 'دسترسی در این روز هفته مجاز نیست.',
    OUTSIDE_PERMITTED_HOURS: 'خارج از بازه ساعت کاری مجاز هستید.',
    ACCOUNT_INACTIVE: 'حساب کاربری شما غیرفعال است.',
    ACCOUNT_SUSPENDED: 'حساب کاربری شما تعلیق شده است.',
    EMAIL_NOT_VERIFIED: 'ایمیل شما هنوز تأیید نشده است.',
    INVALID_ACCESS_POLICY: 'سیاست زمان‌بندی دسترسی نامعتبر است. با مدیر سیستم تماس بگیرید.',
    FORBIDDEN_PAGE: 'شما مجوز مشاهده این صفحه را ندارید.',
    FORBIDDEN_ACTION: 'شما مجوز اجرای این عملیات را ندارید.',
  };

  var WEEKDAY_LABELS = [
    [0, 'یک‌شنبه'],
    [1, 'دوشنبه'],
    [2, 'سه‌شنبه'],
    [3, 'چهارشنبه'],
    [4, 'پنج‌شنبه'],
    [5, 'جمعه'],
    [6, 'شنبه'],
  ];

  var PAGE_LABELS = {
    home: 'صفحه اصلی',
    decisions: 'تصمیم‌ها',
    risk: 'نقشه ریسک',
    value_reports: 'گزارشات',
    portfolio: 'محصولات',
    projects: 'پروژه‌ها',
    issues: 'چالش‌ها',
    solutions: 'راهکارها',
    interventions: 'مداخله',
    resources: 'منابع و ظرفیت',
    memory: 'دانش و تجربه',
    sources: 'تنظیمات',
  };

  function uamEsc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Helper fetch wrapper that attaches X-Requested-With and in-memory Bearer token for same-origin /api calls.
  // Never overwrite window.fetch because some runtime hosts expose it as a getter-only property.
  var nativeFetch = window.fetch.bind(window);
  function uamFetch(input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var isLocalApi = url.indexOf('/api/') === 0 || url.indexOf('/data/product-project-fixture.json') === 0;
    if (isLocalApi) {
      var opts = Object.assign({}, init || {});
      var headers = new Headers(opts.headers || {});
      headers.set('X-Requested-With', 'PVPT');
      if (inMemoryToken && !headers.has('Authorization')) {
        headers.set('Authorization', 'Bearer ' + inMemoryToken);
      }
      opts.headers = headers;
      opts.credentials = 'same-origin';
      return nativeFetch(input, opts);
    }
    return nativeFetch(input, init);
  }
  window.pvptUamFetch = uamFetch;

  function apiJson(url, opts) {
    opts = opts || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    return uamFetch(url, Object.assign({}, opts, { headers: headers })).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      });
    });
  }

  function injectStyles() {
    if (document.getElementById('pvpt-uam-styles')) return;
    var css = [
      '.uam-overlay{position:fixed;inset:0;z-index:9999;background:rgba(7,11,20,0.92);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit;direction:rtl;}',
      '.uam-card{width:100%;max-width:440px;background:var(--bg-panel,#0f172a);border:1px solid var(--border,rgba(148,163,184,0.22));border-radius:14px;padding:28px;color:var(--text-primary,#f1f5f9);box-shadow:0 24px 60px rgba(0,0,0,0.45);}',
      '.uam-card h2{margin:0 0 6px;font-size:19px;font-weight:800;}',
      '.uam-sub{margin:0 0 20px;font-size:12.5px;color:var(--text-secondary,#94a3b8);line-height:1.7;}',
      '.uam-field{display:flex;flex-direction:column;gap:6px;margin-bottom:13px;}',
      '.uam-field label{font-size:12px;font-weight:700;color:var(--text-primary,#e2e8f0);}',
      '.uam-field input,.uam-field select,.uam-field textarea{min-height:38px;border-radius:8px;border:1px solid var(--border,rgba(148,163,184,0.28));background:var(--bg-card,#111c33);color:var(--text-primary,#f8fafc);padding:6px 10px;font:inherit;font-size:13px;}',
      '.uam-btn{min-height:38px;padding:0 16px;border-radius:8px;border:1px solid transparent;background:var(--accent,#0ea5e9);color:#04111d;font:inherit;font-weight:800;font-size:13px;cursor:pointer;}',
      '.uam-btn:hover{filter:brightness(1.08);}',
      '.uam-btn-ghost{background:transparent;border:1px solid var(--border,rgba(148,163,184,0.32));color:var(--text-primary,#e2e8f0);font-weight:600;min-height:32px;padding:0 12px;border-radius:7px;font:inherit;font-size:12px;cursor:pointer;}',
      '.uam-btn-danger{background:rgba(239,68,68,0.16);border:1px solid rgba(239,68,68,0.45);color:#fca5a5;min-height:30px;padding:0 10px;border-radius:6px;font:inherit;font-size:11.5px;cursor:pointer;}',
      '.uam-banner-err{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.48);color:#fecaca;border-radius:8px;padding:10px 12px;font-size:12px;margin-bottom:12px;line-height:1.6;}',
      '.uam-banner-ok{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.45);color:#a7f3d0;border-radius:8px;padding:10px 12px;font-size:12px;margin-bottom:12px;}',
      '.uam-topbar-chip{display:inline-flex;align-items:center;gap:8px;padding:4px 10px;border-radius:8px;background:rgba(14,165,233,0.12);border:1px solid rgba(14,165,233,0.3);color:var(--text-primary,#e2e8f0);font-size:11px;white-space:nowrap;}',
      '.uam-admin-box{margin-top:16px;background:var(--bg-panel,#0f172a);border:1px solid var(--border,rgba(148,163,184,0.22));border-radius:12px;padding:16px;color:var(--text-primary,#f1f5f9);}',
      '.uam-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;border-bottom:1px solid var(--border,rgba(148,163,184,0.18));padding-bottom:10px;}',
      '.uam-tab{min-height:32px;padding:0 12px;border-radius:7px;border:1px solid var(--border,rgba(148,163,184,0.25));background:transparent;color:var(--text-secondary,#94a3b8);font:inherit;font-size:12px;font-weight:700;cursor:pointer;}',
      '.uam-tab.active{background:rgba(14,165,233,0.18);border-color:var(--accent,#0ea5e9);color:var(--text-primary,#f8fafc);}',
      '.uam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;}',
      '.uam-panel-sec{background:var(--bg-card,#111c33);border:1px solid var(--border,rgba(148,163,184,0.18));border-radius:10px;padding:14px;margin-bottom:12px;}',
      '.uam-panel-sec h4{margin:0 0 10px;font-size:13px;font-weight:800;}',
      '.uam-note{font-size:11.5px;color:var(--text-secondary,#94a3b8);margin:0 0 10px;line-height:1.6;}',
      '.uam-checks{display:flex;flex-wrap:wrap;gap:8px;}',
      '.uam-checks label{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;background:rgba(148,163,184,0.08);border:1px solid rgba(148,163,184,0.2);padding:4px 8px;border-radius:6px;cursor:pointer;}',
      '.uam-table-wrap{overflow:auto;max-height:380px;}',
      '.uam-table{width:100%;border-collapse:collapse;font-size:12px;}',
      '.uam-table th,.uam-table td{padding:7px 8px;border-bottom:1px solid var(--border,rgba(148,163,184,0.15));text-align:right;vertical-align:top;}',
      '.uam-table th{position:sticky;top:0;background:var(--bg-panel,#0f172a);font-size:11px;color:var(--text-secondary,#94a3b8);}',
      '.uam-badge{display:inline-block;padding:2px 7px;border-radius:5px;font-size:10.5px;font-weight:700;background:rgba(148,163,184,0.16);}',
      '.uam-badge.ok{background:rgba(16,185,129,0.18);color:#6ee7b7;}',
      '.uam-badge.warn{background:rgba(245,158,11,0.18);color:#fcd34d;}',
      '.uam-badge.bad{background:rgba(239,68,68,0.18);color:#fca5a5;}',
      '.uam-mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;direction:ltr;display:inline-block;}',
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'pvpt-uam-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function removeGate() {
    var existing = document.getElementById('pvptUamGate');
    if (existing) existing.remove();
  }

  function renderAuthGate(mode, message) {
    injectStyles();
    removeGate();
    var overlay = document.createElement('div');
    overlay.id = 'pvptUamGate';
    overlay.className = 'uam-overlay';

    if (mode === 'bootstrap') {
      overlay.innerHTML =
        '<div class="uam-card" role="dialog" aria-modal="true">' +
          '<h2>راه‌اندازی اولیه مدیر اصلی (PVPT)</h2>' +
          '<p class="uam-sub">برای محافظت از سامانه، رمز عبور حساب مدیر اصلی را تعیین کنید. این فرم پس از اولین ثبت به‌صورت دائم قفل می‌شود.</p>' +
          (message ? '<div class="uam-banner-err"><span>' + uamEsc(message) + '</span><button type="button" class="uam-btn-ghost" data-uam-dismiss-gate>×</button></div>' : '') +
          '<form id="uamBootstrapForm">' +
            '<div class="uam-field"><label>نام نمایشی مدیر</label><input name="displayName" value="Primary Admin" required maxlength="120"></div>' +
            '<div class="uam-field"><label>رمز عبور (حداقل ۸ کاراکتر)</label><input name="password" type="password" minlength="8" maxlength="200" required autocomplete="new-password"></div>' +
            '<button type="submit" class="uam-btn" style="width:100%;margin-top:6px;">تأیید و فعال‌سازی مدیر اصلی</button>' +
          '</form>' +
        '</div>';
    } else if (mode === 'denied') {
      var reason = DENIAL_TEXT[uamState.denialCode] || ('دسترسی رد شد: ' + (uamState.denialCode || 'UNAUTHORIZED'));
      overlay.innerHTML =
        '<div class="uam-card" role="alertdialog">' +
          '<h2>عدم دسترسی به سامانه</h2>' +
          '<p class="uam-sub">' + uamEsc(reason) + '</p>' +
          '<div class="uam-banner-err"><span>کد وضعیت: <span class="uam-mono">' + uamEsc(uamState.denialCode || 'FORBIDDEN') + '</span></span></div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="uam-btn-ghost" id="uamRecheckBtn">بررسی مجدد مجوز</button>' +
            '<button type="button" class="uam-btn-danger" id="uamLogoutDeniedBtn">خروج از حساب</button>' +
          '</div>' +
        '</div>';
    } else {
      overlay.innerHTML =
        '<div class="uam-card" role="dialog" aria-modal="true">' +
          '<h2>ورود به سامانه PVPT</h2>' +
          '<p class="uam-sub">سیستم بسته است؛ ثبت‌نام عمومی غیرفعال است. با حسابی که مدیر اصلی برای شما تعریف کرده وارد شوید.</p>' +
          (message ? '<div class="uam-banner-err"><span>' + uamEsc(message) + '</span><button type="button" class="uam-btn-ghost" data-uam-dismiss-gate>×</button></div>' : '') +
          '<form id="uamLoginForm">' +
            '<div class="uam-field"><label>ایمیل</label><input name="email" type="email" required autocomplete="username" placeholder="name@example.com" dir="ltr"></div>' +
            '<div class="uam-field"><label>رمز عبور</label><input name="password" type="password" required autocomplete="current-password" dir="ltr"></div>' +
            '<button type="submit" class="uam-btn" style="width:100%;margin-top:6px;">ورود به سامانه</button>' +
          '</form>' +
          '<div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;">' +
            '<button type="button" class="uam-btn-ghost" id="uamResetHintBtn">فراموشی رمز عبور</button>' +
            '<span class="uam-note" style="margin:0;">منطقه زمانی: ' + uamEsc(uamState.defaultTimeZone) + '</span>' +
          '</div>' +
          '<div id="uamResetInfo" style="margin-top:10px;display:none;" class="uam-note"></div>' +
        '</div>';
    }

    document.body.appendChild(overlay);

    var dismiss = overlay.querySelector('[data-uam-dismiss-gate]');
    if (dismiss) dismiss.addEventListener('click', function () { dismiss.parentElement.remove(); });

    var bootForm = document.getElementById('uamBootstrapForm');
    if (bootForm) {
      bootForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(bootForm);
        apiJson('/api/auth/bootstrap', {
          method: 'POST',
          body: JSON.stringify({
            displayName: String(fd.get('displayName') || '').trim(),
            password: String(fd.get('password') || ''),
          }),
        }).then(function (r) {
          if (!r.ok) {
            renderAuthGate('bootstrap', 'راه‌اندازی انجام نشد (' + (r.data.error || r.status) + '). رمز عبور باید حداقل ۸ کاراکتر باشد.');
            return;
          }
          inMemoryToken = r.data.token || '';
          uamState.user = r.data.user;
          uamState.permissions = r.data.permissions;
          uamState.allowedCartables = r.data.allowedCartables || [];
          uamState.needsBootstrap = false;
          removeGate();
          window.location.reload();
        });
      });
    }

    var loginForm = document.getElementById('uamLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(loginForm);
        apiJson('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: String(fd.get('email') || '').trim(),
            password: String(fd.get('password') || ''),
          }),
        }).then(function (r) {
          if (!r.ok) {
            if (r.status === 403 && r.data.error) {
              uamState.denialCode = r.data.error;
              renderAuthGate('denied');
              return;
            }
            var msg = r.status === 429
              ? 'تعداد تلاش ناموفق بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.'
              : 'ایمیل یا رمز عبور نامعتبر است.';
            renderAuthGate('login', msg);
            return;
          }
          inMemoryToken = r.data.token || '';
          uamState.user = r.data.user;
          uamState.permissions = r.data.permissions;
          uamState.allowedCartables = r.data.allowedCartables || [];
          removeGate();
          window.location.reload();
        });
      });
    }

    var resetBtn = document.getElementById('uamResetHintBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        var info = document.getElementById('uamResetInfo');
        var emailVal = (document.querySelector('#uamLoginForm [name="email"]') || {}).value || '';
        apiJson('/api/auth/password-reset-request', {
          method: 'POST',
          body: JSON.stringify({ email: emailVal }),
        }).then(function () {
          info.style.display = 'block';
          info.textContent = 'در صورت وجود حساب کاربری، برای بازنشانی رمز عبور با مدیر اصلی سیستم تماس بگیرید (ارسال خودکار ایمیل در حالت محلی پیکربندی نشده است).';
        });
      });
    }

    var recheckBtn = document.getElementById('uamRecheckBtn');
    if (recheckBtn) {
      recheckBtn.addEventListener('click', function () { window.location.reload(); });
    }
    var logoutDeniedBtn = document.getElementById('uamLogoutDeniedBtn');
    if (logoutDeniedBtn) {
      logoutDeniedBtn.addEventListener('click', doLogout);
    }
  }

  function doLogout() {
    apiJson('/api/auth/logout', { method: 'POST' }).finally(function () {
      inMemoryToken = '';
      uamState.user = null;
      uamState.permissions = null;
      window.location.reload();
    });
  }

  function mountTopbarIdentity() {
    if (!uamState.authEnabled || !uamState.user) return;
    injectStyles();
    var topbar = document.querySelector('.topbar');
    if (!topbar || document.getElementById('uamTopbarChip')) return;
    var chip = document.createElement('div');
    chip.id = 'uamTopbarChip';
    chip.className = 'uam-topbar-chip';
    chip.innerHTML =
      '<span>' + uamEsc(uamState.user.displayName) + (uamState.user.isPrimaryAdmin ? ' · مدیر اصلی' : '') + '</span>' +
      '<button type="button" class="uam-btn-ghost" id="uamLogoutBtn" style="min-height:24px;padding:0 8px;font-size:11px;">خروج</button>';
    topbar.appendChild(chip);
    document.getElementById('uamLogoutBtn').addEventListener('click', doLogout);
  }

  function applyPresentationPermissions() {
    if (!uamState.authEnabled || !uamState.user || uamState.user.isPrimaryAdmin) return;
    var allowedPages = new Set((uamState.permissions && uamState.permissions.pages) || []);
    document.querySelectorAll('.sidebar .nav[data-page]').forEach(function (btn) {
      var pageKey = btn.getAttribute('data-page');
      if (pageKey && !allowedPages.has(pageKey)) {
        btn.style.display = 'none';
      }
    });
    var sel = document.getElementById('cartableSelector');
    if (sel && uamState.allowedCartables.length) {
      Array.from(sel.options).forEach(function (opt) {
        opt.hidden = uamState.allowedCartables.indexOf(opt.value) === -1;
      });
    }
  }

  function loadAdminOverview(callback) {
    apiJson('/api/admin/uam/overview').then(function (r) {
      if (!r.ok) {
        uamState.adminError = 'دریافت اطلاعات مدیریت کاربران ناموفق بود (' + (r.data.error || r.status) + ').';
      } else {
        uamState.adminData = r.data;
      }
      if (callback) callback();
    });
  }

  function loadAdminLogs(callback) {
    var qs = new URLSearchParams();
    qs.set('limit', '100');
    if (uamState.logFilterEmail) qs.set('email', uamState.logFilterEmail);
    if (uamState.logFilterDate) {
      qs.set('fromDate', uamState.logFilterDate);
      qs.set('toDate', uamState.logFilterDate);
    }
    if (uamState.logFilterAction) {
      qs.set(uamState.logType === 'audit' ? 'action' : 'eventType', uamState.logFilterAction);
    }
    var endpoint = uamState.logType === 'audit' ? '/api/admin/uam/audit-logs?' : '/api/admin/uam/activity-logs?';
    apiJson(endpoint + qs.toString()).then(function (r) {
      if (!r.ok) {
        uamState.adminError = 'دریافت لاگ‌ها ناموفق بود (' + (r.data.error || r.status) + ').';
      } else if (uamState.logType === 'audit') {
        uamState.auditLogs = r.data.logs || [];
      } else {
        uamState.activityLogs = r.data.logs || [];
      }
      if (callback) callback();
    });
  }

  function renderAdminUsersTab(data) {
    var roles = data.roles || [];
    var users = data.users || [];
    var invites = data.invites || [];
    var roleChecks = function (selected) {
      return '<div class="uam-checks">' + roles.map(function (r) {
        var chk = selected && selected.indexOf(r.roleId) !== -1 ? ' checked' : '';
        return '<label><input type="checkbox" name="roles" value="' + uamEsc(r.roleId) + '"' + chk + '> ' + uamEsc(r.name) + '</label>';
      }).join('') + '</div>';
    };

    var editUser = users.find(function (u) { return u.uid === uamState.editingUserUid; });
    var editHtml = '';
    if (editUser) {
      editHtml =
        '<div class="uam-panel-sec" style="border-color:var(--accent,#0ea5e9);">' +
          '<h4>ویرایش کاربر: ' + uamEsc(editUser.email) + '</h4>' +
          '<form id="uamEditUserForm" data-uid="' + uamEsc(editUser.uid) + '">' +
            '<div class="uam-grid">' +
              '<div class="uam-field"><label>نام نمایشی</label><input name="displayName" value="' + uamEsc(editUser.displayName) + '" required></div>' +
              '<div class="uam-field"><label>وضعیت</label><select name="status">' +
                ['Active', 'Inactive', 'Suspended'].map(function (s) {
                  return '<option value="' + s + '"' + (editUser.status === s ? ' selected' : '') + '>' + s + '</option>';
                }).join('') +
              '</select></div>' +
              '<div class="uam-field"><label>رمز عبور جدید (اختیاری)</label><input name="newPassword" type="password" minlength="8" autocomplete="new-password" placeholder="بدون تغییر خالی بگذارید"></div>' +
            '</div>' +
            '<div class="uam-field"><label>نقش‌ها</label>' + roleChecks(editUser.roles) + '</div>' +
            '<div style="display:flex;gap:8px;"><button type="submit" class="uam-btn">ذخیره تغییرات</button><button type="button" class="uam-btn-ghost" data-uam-cancel-user>انصراف</button></div>' +
          '</form>' +
        '</div>';
    }

    return editHtml +
      '<div class="uam-grid">' +
        '<div class="uam-panel-sec">' +
          '<h4>ایجاد مستقیم حساب کاربری (ایمیل/رمز)</h4>' +
          '<p class="uam-note">حساب فوری در پایگاه داده ساخته می‌شود و نشست مدیر اصلی تغییر نمی‌کند.</p>' +
          '<form id="uamCreateUserForm">' +
            '<div class="uam-field"><label>نام نمایشی</label><input name="displayName" required maxlength="120"></div>' +
            '<div class="uam-field"><label>ایمیل</label><input name="email" type="email" required dir="ltr"></div>' +
            '<div class="uam-field"><label>رمز موقت (حداقل ۸ کاراکتر)</label><input name="password" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></div>' +
            '<div class="uam-field"><label>وضعیت</label><select name="status"><option value="Active">Active</option><option value="Inactive">Inactive</option><option value="Suspended">Suspended</option></select></div>' +
            '<div class="uam-field"><label>نقش‌ها</label>' + roleChecks([]) + '</div>' +
            '<button type="submit" class="uam-btn">ایجاد حساب کاربری</button>' +
          '</form>' +
        '</div>' +
        '<div class="uam-panel-sec">' +
          '<h4>دعوت‌نامهٔ پیش‌مجاز (بدون ایجاد رمز/ایمیل)</h4>' +
          '<p class="uam-note">توجه: در این حالت <strong>هیچ حساب کاربری ساخته نمی‌شود</strong> و <strong>هیچ ایمیلی خودکار ارسال نمی‌گردد</strong>؛ صرفاً پیش‌مجوز ثبت می‌شود.</p>' +
          '<form id="uamCreateInviteForm">' +
            '<div class="uam-field"><label>نام نمایشی</label><input name="displayName" required maxlength="120"></div>' +
            '<div class="uam-field"><label>ایمیل</label><input name="email" type="email" required dir="ltr"></div>' +
            '<div class="uam-field"><label>نقش‌های پیش‌مجاز</label>' + roleChecks([]) + '</div>' +
            '<button type="submit" class="uam-btn-ghost" style="border-color:var(--accent,#0ea5e9);">ثبت دعوت‌نامه پیش‌مجاز</button>' +
          '</form>' +
        '</div>' +
      '</div>' +
      '<div class="uam-panel-sec">' +
        '<h4>کاربران ثبت‌شده (' + users.length + ')</h4>' +
        '<div class="uam-table-wrap"><table class="uam-table"><thead><tr><th>ایمیل</th><th>نام</th><th>وضعیت</th><th>نقش‌ها</th><th>آخرین ورود</th><th>عملیات</th></tr></thead><tbody>' +
        users.map(function (u) {
          var badgeCls = u.status === 'Active' ? 'ok' : (u.status === 'Suspended' ? 'bad' : 'warn');
          return '<tr><td><span class="uam-mono">' + uamEsc(u.email) + '</span>' + (u.isPrimaryAdmin ? ' <span class="uam-badge ok">مدیر اصلی</span>' : '') + '</td>' +
            '<td>' + uamEsc(u.displayName) + '</td>' +
            '<td><span class="uam-badge ' + badgeCls + '">' + uamEsc(u.status) + '</span></td>' +
            '<td>' + uamEsc((u.roles || []).join(', ') || '—') + '</td>' +
            '<td><span class="uam-mono">' + uamEsc(u.lastLoginAt ? u.lastLoginAt.slice(0, 16).replace('T', ' ') : '—') + '</span></td>' +
            '<td><button type="button" class="uam-btn-ghost" data-uam-edit-user="' + uamEsc(u.uid) + '">ویرایش</button></td></tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</div>' +
      '<div class="uam-panel-sec">' +
        '<h4>دعوت‌نامه‌های پیش‌مجاز (' + invites.length + ')</h4>' +
        (invites.length ? '<div class="uam-table-wrap"><table class="uam-table"><thead><tr><th>شناسه</th><th>ایمیل</th><th>نام</th><th>نقش‌ها</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>' +
          invites.map(function (inv) {
            return '<tr><td><span class="uam-mono">' + uamEsc(inv.inviteId.slice(0, 14)) + '</span></td>' +
              '<td><span class="uam-mono">' + uamEsc(inv.email) + '</span></td>' +
              '<td>' + uamEsc(inv.displayName) + '</td>' +
              '<td>' + uamEsc((inv.roles || []).join(', ') || '—') + '</td>' +
              '<td><span class="uam-badge ' + (inv.claimed ? 'ok' : 'warn') + '">' + (inv.claimed ? 'Claimed' : 'Pending') + '</span></td>' +
              '<td><button type="button" class="uam-btn-danger" data-uam-del-invite="' + uamEsc(inv.inviteId) + '">حذف</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="uam-note">دعوت‌نامه‌ای ثبت نشده است.</p>') +
      '</div>';
  }

  function renderAdminRolesTab(data) {
    var roles = data.roles || [];
    var pages = data.pageAllowlist || [];
    var actions = data.actionAllowlist || [];
    var editRole = roles.find(function (r) { return r.roleId === uamState.editingRoleId; });
    var activePages = editRole ? editRole.permissions.pages : [];
    var activeActions = editRole ? editRole.permissions.actions : [];

    return '<div class="uam-panel-sec">' +
      '<h4>' + (editRole ? ('ویرایش نقش: ' + uamEsc(editRole.roleId)) : 'ایجاد نقش جدید') + '</h4>' +
      '<form id="uamRoleForm" data-mode="' + (editRole ? 'edit' : 'create') + '" data-role-id="' + uamEsc(editRole ? editRole.roleId : '') + '">' +
        '<div class="uam-grid">' +
          '<div class="uam-field"><label>شناسه نقش (a-z, 0-9, _)</label><input name="roleId" value="' + uamEsc(editRole ? editRole.roleId : '') + '"' + (editRole ? ' readonly' : ' required') + ' dir="ltr" pattern="[a-z0-9][a-z0-9_\\-]{1,47}"></div>' +
          '<div class="uam-field"><label>نام نقش</label><input name="name" value="' + uamEsc(editRole ? editRole.name : '') + '" required></div>' +
          '<div class="uam-field"><label>توضیحات</label><input name="description" value="' + uamEsc(editRole ? editRole.description : '') + '"></div>' +
        '</div>' +
        '<div class="uam-field"><label>صفحات مجاز (از لیست واقعی سامانه)</label><div class="uam-checks">' +
          pages.map(function (p) {
            return '<label><input type="checkbox" name="pages" value="' + uamEsc(p) + '"' + (activePages.indexOf(p) !== -1 ? ' checked' : '') + '> ' + uamEsc(PAGE_LABELS[p] || p) + '</label>';
          }).join('') +
        '</div></div>' +
        '<div class="uam-field"><label>عملیات مجاز (Allowlist واقعی)</label><div class="uam-checks">' +
          actions.map(function (a) {
            return '<label><input type="checkbox" name="actions" value="' + uamEsc(a) + '"' + (activeActions.indexOf(a) !== -1 ? ' checked' : '') + '> <span class="uam-mono">' + uamEsc(a) + '</span></label>';
          }).join('') +
        '</div></div>' +
        '<div style="display:flex;gap:8px;"><button type="submit" class="uam-btn">' + (editRole ? 'به‌روزرسانی نقش' : 'ذخیره نقش جدید') + '</button>' +
        (editRole ? '<button type="button" class="uam-btn-ghost" data-uam-cancel-role>انصراف</button>' : '') + '</div>' +
      '</form>' +
    '</div>' +
    '<div class="uam-panel-sec"><h4>نقش‌های فعلی (' + roles.length + ')</h4>' +
      '<div class="uam-table-wrap"><table class="uam-table"><thead><tr><th>شناسه</th><th>نام</th><th>صفحات</th><th>عملیات</th><th>کنترل</th></tr></thead><tbody>' +
      roles.map(function (r) {
        return '<tr><td><span class="uam-mono">' + uamEsc(r.roleId) + '</span></td>' +
          '<td>' + uamEsc(r.name) + '</td>' +
          '<td>' + uamEsc(String(r.permissions.pages.length)) + '</td>' +
          '<td>' + uamEsc(String(r.permissions.actions.length)) + '</td>' +
          '<td style="display:flex;gap:6px;"><button type="button" class="uam-btn-ghost" data-uam-edit-role="' + uamEsc(r.roleId) + '">ویرایش</button>' +
          '<button type="button" class="uam-btn-danger" data-uam-del-role="' + uamEsc(r.roleId) + '">حذف</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
    '</div>';
  }

  function renderAdminScheduleTab(data) {
    var users = (data.users || []).filter(function (u) { return !u.isPrimaryAdmin; });
    if (!users.length) {
      return '<div class="uam-panel-sec"><p class="uam-note">هنوز کاربر غیرادمینی برای تنظیم زمان‌بندی تعریف نشده است. مدیر اصلی هرگز با قوانین زمان‌بندی قفل نمی‌شود.</p></div>';
    }
    return users.map(function (u) {
      var p = u.accessPolicy || {};
      var days = Array.isArray(p.permittedWeekdays) ? p.permittedWeekdays : [0, 1, 2, 3, 4, 5, 6];
      return '<div class="uam-panel-sec">' +
        '<h4>' + uamEsc(u.displayName) + ' · <span class="uam-mono">' + uamEsc(u.email) + '</span></h4>' +
        '<form class="uamScheduleForm" data-uid="' + uamEsc(u.uid) + '">' +
          '<div class="uam-grid">' +
            '<div class="uam-field"><label>تاریخ شروع</label><input type="date" name="startDate" value="' + uamEsc(p.startDate || '2025-01-01') + '" required dir="ltr"></div>' +
            '<div class="uam-field"><label>تاریخ پایان</label><input type="date" name="endDate" value="' + uamEsc(p.endDate || '2035-12-31') + '" required dir="ltr"></div>' +
            '<div class="uam-field"><label>ساعت شروع</label><input type="time" name="dailyStartTime" value="' + uamEsc(p.dailyStartTime || '00:00') + '" required dir="ltr"></div>' +
            '<div class="uam-field"><label>ساعت پایان</label><input type="time" name="dailyEndTime" value="' + uamEsc(p.dailyEndTime || '23:59') + '" required dir="ltr"></div>' +
            '<div class="uam-field"><label>منطقه زمانی (IANA)</label><input name="timeZone" value="' + uamEsc(p.timeZone || data.defaultTimeZone || 'Asia/Tehran') + '" required dir="ltr"></div>' +
          '</div>' +
          '<div class="uam-field"><label>روزهای مجاز هفته</label><div class="uam-checks">' +
            WEEKDAY_LABELS.map(function (pair) {
              return '<label><input type="checkbox" name="weekdays" value="' + pair[0] + '"' + (days.indexOf(pair[0]) !== -1 ? ' checked' : '') + '> ' + pair[1] + '</label>';
            }).join('') +
          '</div></div>' +
          '<button type="submit" class="uam-btn">ذخیره زمان‌بندی</button>' +
        '</form>' +
      '</div>';
    }).join('');
  }

  function renderAdminLogsTab() {
    var rows = uamState.logType === 'audit' ? uamState.auditLogs : uamState.activityLogs;
    return '<div class="uam-panel-sec">' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">' +
        '<button type="button" class="uam-tab' + (uamState.logType === 'activity' ? ' active' : '') + '" data-uam-log-type="activity">لاگ فعالیت کاربران</button>' +
        '<button type="button" class="uam-tab' + (uamState.logType === 'audit' ? ' active' : '') + '" data-uam-log-type="audit">لاگ حسابرسی ادمین (before/after)</button>' +
      '</div>' +
      '<form id="uamLogFilterForm" class="uam-grid" style="margin-bottom:12px;">' +
        '<div class="uam-field"><label>فیلتر ایمیل</label><input name="email" value="' + uamEsc(uamState.logFilterEmail) + '" dir="ltr" placeholder="user@example.com"></div>' +
        '<div class="uam-field"><label>' + (uamState.logType === 'audit' ? 'اقدام (Action)' : 'نوع رویداد (Event)') + '</label><input name="action" value="' + uamEsc(uamState.logFilterAction) + '" dir="ltr"></div>' +
        '<div class="uam-field"><label>تاریخ (YYYY-MM-DD)</label><input name="date" type="date" value="' + uamEsc(uamState.logFilterDate) + '" dir="ltr"></div>' +
        '<div class="uam-field" style="justify-content:flex-end;"><button type="submit" class="uam-btn">اعمال فیلتر</button></div>' +
      '</form>' +
      '<div class="uam-table-wrap"><table class="uam-table"><thead><tr>' +
      (uamState.logType === 'audit'
        ? '<th>زمان</th><th>ادمین</th><th>اقدام</th><th>هدف</th><th>تغییرات</th>'
        : '<th>زمان</th><th>ایمیل</th><th>رویداد</th><th>نتیجه</th><th>شرح</th>') +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        if (uamState.logType === 'audit') {
          return '<tr><td><span class="uam-mono">' + uamEsc(r.createdAt.slice(0, 19).replace('T', ' ')) + '</span></td>' +
            '<td><span class="uam-mono">' + uamEsc(r.adminEmail) + '</span></td>' +
            '<td><span class="uam-mono">' + uamEsc(r.action) + '</span></td>' +
            '<td><span class="uam-mono">' + uamEsc(r.targetType + ':' + r.targetId) + '</span></td>' +
            '<td><span class="uam-mono" style="max-width:260px;word-break:break-all;">' + uamEsc(JSON.stringify({ before: r.before, after: r.after }).slice(0, 220)) + '</span></td></tr>';
        }
        var cls = r.result === 'SUCCESS' ? 'ok' : (r.result === 'DENIED' ? 'bad' : 'warn');
        return '<tr><td><span class="uam-mono">' + uamEsc(r.createdAt.slice(0, 19).replace('T', ' ')) + '</span></td>' +
          '<td><span class="uam-mono">' + uamEsc(r.userEmail || '—') + '</span></td>' +
          '<td><span class="uam-mono">' + uamEsc(r.eventType) + '</span></td>' +
          '<td><span class="uam-badge ' + cls + '">' + uamEsc(r.result) + '</span></td>' +
          '<td>' + uamEsc(r.description) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
    '</div>';
  }

  function renderAdminPanelInto(container) {
    if (!uamState.authEnabled || !uamState.user || !uamState.user.isPrimaryAdmin) return;
    injectStyles();
    var box = document.getElementById('pvptUamAdminPanel');
    if (!box) {
      box = document.createElement('section');
      box.id = 'pvptUamAdminPanel';
      box.className = 'uam-admin-box';
      container.appendChild(box);
    }
    if (!uamState.adminData) {
      box.innerHTML = '<p class="uam-note">در حال بارگذاری پنل مدیریت کاربران و دسترسی‌ها...</p>';
      loadAdminOverview(function () { renderAdminPanelInto(container); });
      return;
    }

    var body = '';
    if (uamState.adminTab === 'users') body = renderAdminUsersTab(uamState.adminData);
    else if (uamState.adminTab === 'roles') body = renderAdminRolesTab(uamState.adminData);
    else if (uamState.adminTab === 'schedule') body = renderAdminScheduleTab(uamState.adminData);
    else body = renderAdminLogsTab();

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">' +
        '<h3 style="margin:0;font-size:15px;">مدیریت کاربران، نقش‌ها و دسترسی‌ها (مخصوص مدیر اصلی)</h3>' +
        '<span class="uam-badge ok">Database-backed SQLite UAM</span>' +
      '</div>' +
      (uamState.adminError ? '<div class="uam-banner-err"><span>' + uamEsc(uamState.adminError) + '</span><button type="button" class="uam-btn-ghost" data-uam-clear-err>×</button></div>' : '') +
      (uamState.adminNotice ? '<div class="uam-banner-ok"><span>' + uamEsc(uamState.adminNotice) + '</span><button type="button" class="uam-btn-ghost" data-uam-clear-ok>×</button></div>' : '') +
      '<div class="uam-tabs">' +
        '<button type="button" class="uam-tab' + (uamState.adminTab === 'users' ? ' active' : '') + '" data-uam-tab="users">کاربران و دعوت‌نامه‌ها</button>' +
        '<button type="button" class="uam-tab' + (uamState.adminTab === 'roles' ? ' active' : '') + '" data-uam-tab="roles">نقش‌ها و دسترسی‌ها</button>' +
        '<button type="button" class="uam-tab' + (uamState.adminTab === 'schedule' ? ' active' : '') + '" data-uam-tab="schedule">زمان‌بندی دسترسی</button>' +
        '<button type="button" class="uam-tab' + (uamState.adminTab === 'logs' ? ' active' : '') + '" data-uam-tab="logs">لاگ فعالیت و حسابرسی</button>' +
      '</div>' +
      body;

    bindAdminEvents(box, container);
  }

  function bindAdminEvents(box, container) {
    var clearErr = box.querySelector('[data-uam-clear-err]');
    if (clearErr) clearErr.addEventListener('click', function () { uamState.adminError = ''; renderAdminPanelInto(container); });
    var clearOk = box.querySelector('[data-uam-clear-ok]');
    if (clearOk) clearOk.addEventListener('click', function () { uamState.adminNotice = ''; renderAdminPanelInto(container); });

    box.querySelectorAll('[data-uam-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        uamState.adminTab = b.getAttribute('data-uam-tab');
        if (uamState.adminTab === 'logs') {
          loadAdminLogs(function () { renderAdminPanelInto(container); });
        } else {
          renderAdminPanelInto(container);
        }
      });
    });

    box.querySelectorAll('[data-uam-edit-user]').forEach(function (b) {
      b.addEventListener('click', function () { uamState.editingUserUid = b.getAttribute('data-uam-edit-user'); renderAdminPanelInto(container); });
    });
    var cancelUser = box.querySelector('[data-uam-cancel-user]');
    if (cancelUser) cancelUser.addEventListener('click', function () { uamState.editingUserUid = ''; renderAdminPanelInto(container); });

    box.querySelectorAll('[data-uam-edit-role]').forEach(function (b) {
      b.addEventListener('click', function () { uamState.editingRoleId = b.getAttribute('data-uam-edit-role'); renderAdminPanelInto(container); });
    });
    var cancelRole = box.querySelector('[data-uam-cancel-role]');
    if (cancelRole) cancelRole.addEventListener('click', function () { uamState.editingRoleId = ''; renderAdminPanelInto(container); });

    box.querySelectorAll('[data-uam-del-invite]').forEach(function (b) {
      b.addEventListener('click', function () {
        apiJson('/api/admin/uam/invites/' + encodeURIComponent(b.getAttribute('data-uam-del-invite')), { method: 'DELETE' }).then(function (r) {
          if (!r.ok) uamState.adminError = 'حذف دعوت‌نامه ناموفق بود (' + (r.data.error || r.status) + ').';
          else uamState.adminNotice = 'دعوت‌نامه حذف شد.';
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    });

    box.querySelectorAll('[data-uam-del-role]').forEach(function (b) {
      b.addEventListener('click', function () {
        apiJson('/api/admin/uam/roles/' + encodeURIComponent(b.getAttribute('data-uam-del-role')), { method: 'DELETE' }).then(function (r) {
          if (!r.ok) {
            uamState.adminError = r.data.error === 'role_in_use_by_users'
              ? 'این نقش توسط کاربر فعال استفاده می‌شود و قابل حذف نیست.'
              : r.data.error === 'role_in_use_by_invites'
                ? 'این نقش توسط دعوت‌نامه در انتظار استفاده می‌شود و قابل حذف نیست.'
                : ('حذف نقش ناموفق بود (' + (r.data.error || r.status) + ').');
          } else {
            uamState.adminNotice = 'نقش حذف شد.';
          }
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    });

    var createUserForm = box.querySelector('#uamCreateUserForm');
    if (createUserForm) {
      createUserForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(createUserForm);
        apiJson('/api/admin/uam/users', {
          method: 'POST',
          body: JSON.stringify({
            displayName: String(fd.get('displayName') || '').trim(),
            email: String(fd.get('email') || '').trim(),
            password: String(fd.get('password') || ''),
            status: String(fd.get('status') || 'Active'),
            roles: fd.getAll('roles'),
          }),
        }).then(function (r) {
          if (!r.ok) {
            uamState.adminError = 'ایجاد کاربر ناموفق بود (' + (r.data.error || r.status) + ').';
          } else {
            uamState.adminNotice = 'حساب کاربری با موفقیت ساخته شد.';
            if (r.data.emailVerification && !r.data.emailVerification.sent) {
              uamState.adminError = 'توجه: حساب ساخته شد اما ایمیل تأیید ارسال نشد (سرویس ایمیل در حالت SQLite محلی پیکربندی نشده است).';
            }
          }
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    }

    var editUserForm = box.querySelector('#uamEditUserForm');
    if (editUserForm) {
      editUserForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(editUserForm);
        var uid = editUserForm.getAttribute('data-uid');
        var payload = {
          displayName: String(fd.get('displayName') || '').trim(),
          status: String(fd.get('status') || 'Active'),
          roles: fd.getAll('roles'),
        };
        var np = String(fd.get('newPassword') || '');
        if (np) payload.newPassword = np;
        apiJson('/api/admin/uam/users/' + encodeURIComponent(uid), { method: 'PATCH', body: JSON.stringify(payload) }).then(function (r) {
          if (!r.ok) uamState.adminError = 'ویرایش کاربر ناموفق بود (' + (r.data.error || r.status) + ').';
          else {
            uamState.adminNotice = 'تغییرات کاربر ذخیره شد.';
            uamState.editingUserUid = '';
          }
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    }

    var createInviteForm = box.querySelector('#uamCreateInviteForm');
    if (createInviteForm) {
      createInviteForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(createInviteForm);
        apiJson('/api/admin/uam/invites', {
          method: 'POST',
          body: JSON.stringify({
            displayName: String(fd.get('displayName') || '').trim(),
            email: String(fd.get('email') || '').trim(),
            roles: fd.getAll('roles'),
          }),
        }).then(function (r) {
          if (!r.ok) uamState.adminError = 'ثبت دعوت‌نامه ناموفق بود (' + (r.data.error || r.status) + ').';
          else uamState.adminNotice = 'دعوت‌نامه پیش‌مجاز ثبت شد (حساب/ایمیل ساخته نشد).';
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    }

    var roleForm = box.querySelector('#uamRoleForm');
    if (roleForm) {
      roleForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(roleForm);
        var mode = roleForm.getAttribute('data-mode');
        var roleId = roleForm.getAttribute('data-role-id') || String(fd.get('roleId') || '').trim().toLowerCase();
        var payload = {
          roleId: roleId,
          name: String(fd.get('name') || '').trim(),
          description: String(fd.get('description') || '').trim(),
          permissions: { pages: fd.getAll('pages'), actions: fd.getAll('actions') },
        };
        var url = mode === 'edit' ? '/api/admin/uam/roles/' + encodeURIComponent(roleId) : '/api/admin/uam/roles';
        apiJson(url, { method: mode === 'edit' ? 'PATCH' : 'POST', body: JSON.stringify(payload) }).then(function (r) {
          if (!r.ok) uamState.adminError = 'ذخیره نقش ناموفق بود (' + (r.data.error || r.status) + ').';
          else {
            uamState.adminNotice = 'نقش با موفقیت ذخیره شد.';
            uamState.editingRoleId = '';
          }
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    }

    box.querySelectorAll('.uamScheduleForm').forEach(function (sf) {
      sf.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(sf);
        var uid = sf.getAttribute('data-uid');
        var weekdays = fd.getAll('weekdays').map(Number);
        apiJson('/api/admin/uam/users/' + encodeURIComponent(uid), {
          method: 'PATCH',
          body: JSON.stringify({
            accessPolicy: {
              startDate: String(fd.get('startDate') || ''),
              endDate: String(fd.get('endDate') || ''),
              permittedWeekdays: weekdays,
              dailyStartTime: String(fd.get('dailyStartTime') || ''),
              dailyEndTime: String(fd.get('dailyEndTime') || ''),
              timeZone: String(fd.get('timeZone') || 'Asia/Tehran').trim(),
            },
          }),
        }).then(function (r) {
          if (!r.ok) uamState.adminError = 'زمان‌بندی نامعتبر است (' + (r.data.reason || r.data.error || r.status) + ').';
          else uamState.adminNotice = 'زمان‌بندی دسترسی کاربر ذخیره شد.';
          loadAdminOverview(function () { renderAdminPanelInto(container); });
        });
      });
    });

    box.querySelectorAll('[data-uam-log-type]').forEach(function (b) {
      b.addEventListener('click', function () {
        uamState.logType = b.getAttribute('data-uam-log-type');
        uamState.logFilterAction = '';
        loadAdminLogs(function () { renderAdminPanelInto(container); });
      });
    });

    var logFilterForm = box.querySelector('#uamLogFilterForm');
    if (logFilterForm) {
      logFilterForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(logFilterForm);
        uamState.logFilterEmail = String(fd.get('email') || '').trim();
        uamState.logFilterAction = String(fd.get('action') || '').trim();
        uamState.logFilterDate = String(fd.get('date') || '').trim();
        loadAdminLogs(function () { renderAdminPanelInto(container); });
      });
    }
  }

  function observeSettingsAccessTab() {
    var obs = new MutationObserver(function () {
      if (!uamState.authEnabled || !uamState.user) return;
      applyPresentationPermissions();
      if (!uamState.user.isPrimaryAdmin) return;
      var entity = document.getElementById('entityContent');
      if (!entity) return;
      var isAccessPage =
        document.querySelector('.sidebar .nav.active[data-page="sources"]') &&
        document.querySelector('.app-subnav button.active[data-view="access"], .v20-view-pill.active[data-view="access"]');
      if (isAccessPage && !document.getElementById('pvptUamAdminPanel')) {
        renderAdminPanelInto(entity);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function bootstrap() {
    apiJson('/api/auth/status').then(function (statusRes) {
      if (!statusRes.ok) return;
      uamState.authEnabled = Boolean(statusRes.data.authEnabled);
      uamState.needsBootstrap = Boolean(statusRes.data.needsBootstrap);
      uamState.defaultTimeZone = statusRes.data.defaultTimeZone || 'Asia/Tehran';
      uamState.checked = true;

      if (!uamState.authEnabled) return;

      if (uamState.needsBootstrap) {
        renderAuthGate('bootstrap');
        return;
      }

      apiJson('/api/auth/me').then(function (meRes) {
        if (meRes.status === 401) {
          renderAuthGate('login');
          return;
        }
        if (meRes.status === 403) {
          uamState.denialCode = (meRes.data && meRes.data.error) || 'FORBIDDEN';
          uamState.denialDetail = meRes.data && meRes.data.detail;
          renderAuthGate('denied');
          return;
        }
        if (meRes.ok && meRes.data.user) {
          uamState.user = meRes.data.user;
          uamState.permissions = meRes.data.permissions;
          uamState.allowedCartables = meRes.data.allowedCartables || [];
          mountTopbarIdentity();
          applyPresentationPermissions();
          observeSettingsAccessTab();
        }
      });
    });
  }

  window.PVPT_UAM = {
    getState: function () { return uamState; },
    resync: function () {
      return apiJson('/api/auth/resync', { method: 'POST' }).then(function (r) {
        if (r.ok) {
          uamState.user = r.data.user;
          uamState.permissions = r.data.permissions;
          uamState.allowedCartables = r.data.allowedCartables || [];
          applyPresentationPermissions();
        }
        return r;
      });
    },
    logout: doLogout,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
