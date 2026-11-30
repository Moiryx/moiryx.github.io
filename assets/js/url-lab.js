/**
 * Moyrix Labs - URL Lab (url-lab.css / url-lab.js)
 * High-performance browser-native URL Inspector, Query Parameter Studio,
 * URL Component Encoder/Decoder, and URL Normalizer.
 * Zero external dependencies. Zero network calls. No telemetry.
 */

(function () {
  'use strict';

  // --- Sample URLs ---
  const SAMPLE_URLS = [
    'https://developer:secret_token@api.moyrixlabs.com:8443/v1/search?query=web+components&filter=active&tag=css&tag=javascript&sort=desc&page=1#results-panel',
    'https://cdn.example.com/assets/images/banner.png?v=2.4.0&auto=format&fit=crop&w=1200&h=630&q=85',
    'https://shop.example.org/checkout?item_id=sku-8921&qty=2&coupon=SUMMER_2026&redirect_uri=https%3A%2F%2Fapp.example.org%2Fcallback%3Fref%3Dpromo#payment',
    'http://localhost:3000/dashboard/analytics?view=realtime&metric=rps&metric=latency&duration=1h'
  ];
  let sampleIndex = 0;

  // --- State ---
  const state = {
    // Current active tab: 'inspector' | 'codec' | 'normalizer'
    activeTab: 'inspector',

    // Raw input
    rawUrl: '',
    isValid: false,
    isRelative: false,

    // Parsed components
    protocol: '',
    username: '',
    password: '',
    hostname: '',
    port: '',
    pathname: '',
    hash: '',
    origin: '',

    // Query parameters: array of { id, key, value } to preserve order and duplicates
    queryParams: [],
    paramFilterQuery: '',

    // Reconstructed URL
    reconstructedUrl: '',

    // Encoder/Decoder state
    codecMode: 'component', // 'component' | 'uri'
    codecInput: '',
    codecOutput: '',

    // Normalizer options
    normOptions: {
      removeDefaultPort: true,
      lowercaseHost: true,
      removeTrailingSlash: true,
      sortParams: true,
      dedupParams: false,
      removeFragment: false,
      stripUtm: true
    }
  };

  let paramIdCounter = 1;

  // --- DOM Elements ---
  let els = {};

  function initElements() {
    els = {
      // Tab Navigation
      tabInspector: document.getElementById('tabInspector'),
      tabCodec: document.getElementById('tabCodec'),
      tabNormalizer: document.getElementById('tabNormalizer'),
      paneInspector: document.getElementById('paneInspector'),
      paneCodec: document.getElementById('paneCodec'),
      paneNormalizer: document.getElementById('paneNormalizer'),

      // Inspector Controls
      urlInput: document.getElementById('urlInput'),
      btnParse: document.getElementById('btnParse'),
      btnPaste: document.getElementById('btnPaste'),
      btnSample: document.getElementById('btnSample'),
      btnClear: document.getElementById('btnClear'),
      statusBadge: document.getElementById('statusBadge'),
      statusDetails: document.getElementById('statusDetails'),
      reconstructedDisplay: document.getElementById('reconstructedDisplay'),
      btnCopyReconstructed: document.getElementById('btnCopyReconstructed'),

      // Component Inputs
      fieldProtocol: document.getElementById('fieldProtocol'),
      fieldHostname: document.getElementById('fieldHostname'),
      fieldPort: document.getElementById('fieldPort'),
      fieldPathname: document.getElementById('fieldPathname'),
      fieldHash: document.getElementById('fieldHash'),
      fieldUsername: document.getElementById('fieldUsername'),
      fieldPassword: document.getElementById('fieldPassword'),
      fieldOrigin: document.getElementById('fieldOrigin'),

      // Query Parameter Controls
      paramCount: document.getElementById('paramCount'),
      paramFilterInput: document.getElementById('paramFilterInput'),
      paramsTableBody: document.getElementById('paramsTableBody'),
      btnAddParam: document.getElementById('btnAddParam'),
      btnClearParams: document.getElementById('btnClearParams'),
      btnCopyQueryString: document.getElementById('btnCopyQueryString'),
      btnExportJson: document.getElementById('btnExportJson'),
      btnImportJson: document.getElementById('btnImportJson'),

      // Codec Controls
      codecInput: document.getElementById('codecInput'),
      codecOutput: document.getElementById('codecOutput'),
      btnComponentMode: document.getElementById('btnComponentMode'),
      btnUriMode: document.getElementById('btnUriMode'),
      btnEncode: document.getElementById('btnEncode'),
      btnDecode: document.getElementById('btnDecode'),
      btnSwapCodec: document.getElementById('btnSwapCodec'),
      btnCopyCodec: document.getElementById('btnCopyCodec'),
      btnClearCodec: document.getElementById('btnClearCodec'),
      btnSampleCodec: document.getElementById('btnSampleCodec'),

      // Normalizer Controls
      normOriginal: document.getElementById('normOriginal'),
      normResult: document.getElementById('normResult'),
      btnNormalize: document.getElementById('btnNormalize'),
      btnCopyNormalized: document.getElementById('btnCopyNormalized'),
      btnUseNormalized: document.getElementById('btnUseNormalized'),
      optDefaultPort: document.getElementById('optDefaultPort'),
      optLowercaseHost: document.getElementById('optLowercaseHost'),
      optTrailingSlash: document.getElementById('optTrailingSlash'),
      optSortParams: document.getElementById('optSortParams'),
      optDedupParams: document.getElementById('optDedupParams'),
      optRemoveFragment: document.getElementById('optRemoveFragment'),
      optStripUtm: document.getElementById('optStripUtm'),

      // Toast Notifications
      toastContainer: document.getElementById('urlToastContainer')
    };
  }

  // --- Toast System ---
  function showToast(message, type = 'info') {
    if (!els.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `url-toast url-toast-${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    } else if (type === 'error') {
      iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
    } else {
      iconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-light)" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
    }

    toast.innerHTML = `${iconSvg}<span>${escapeHtml(message)}</span>`;
    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }

  // --- Clipboard Helper ---
  function copyTextToClipboard(text, successMsg) {
    if (!text) {
      showToast('Nothing to copy.', 'error');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(successMsg, 'success');
      }).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'success');
    } catch (e) {
      showToast('Failed to copy text.', 'error');
    } finally {
      document.body.removeChild(ta);
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Parsing Pipeline ---
  function parseUrlInput(urlString) {
    urlString = (urlString || '').trim();
    state.rawUrl = urlString;

    if (!urlString) {
      resetWorkspace();
      return;
    }

    try {
      // First try standard URL parsing
      const parsed = new URL(urlString);
      state.isValid = true;
      state.isRelative = false;

      state.protocol = parsed.protocol.replace(/:$/, '');
      state.username = parsed.username || '';
      state.password = parsed.password || '';
      state.hostname = parsed.hostname || '';
      state.port = parsed.port || '';
      state.pathname = parsed.pathname || '/';
      state.hash = parsed.hash.replace(/^#/, '');
      state.origin = parsed.origin || '';

      // Parse Query Parameters into array preserving duplicates
      state.queryParams = [];
      const search = parsed.search.replace(/^\?/, '');
      if (search) {
        const pairs = search.split('&');
        for (const pair of pairs) {
          if (!pair) continue;
          const eqIdx = pair.indexOf('=');
          let k, v;
          if (eqIdx >= 0) {
            k = decodeURIComponent(pair.slice(0, eqIdx).replace(/\+/g, ' '));
            v = decodeURIComponent(pair.slice(eqIdx + 1).replace(/\+/g, ' '));
          } else {
            k = decodeURIComponent(pair.replace(/\+/g, ' '));
            v = '';
          }
          state.queryParams.push({
            id: paramIdCounter++,
            key: k,
            value: v
          });
        }
      }

      updateStatusBadge('ready', 'Valid Absolute URL', `${state.protocol.toUpperCase()} · ${state.hostname}`);
      renderComponentFields();
      renderParamsTable();
      reconstructUrl();
    } catch (err) {
      // Check if user entered a relative URL like /path?query=1
      if (urlString.startsWith('/') || urlString.startsWith('?')) {
        try {
          const dummyBase = 'https://relative-parser.local';
          const relativeParsed = new URL(urlString, dummyBase);

          state.isValid = true;
          state.isRelative = true;
          state.protocol = '';
          state.username = '';
          state.password = '';
          state.hostname = '';
          state.port = '';
          state.pathname = relativeParsed.pathname || '';
          state.hash = relativeParsed.hash.replace(/^#/, '');
          state.origin = 'relative (none)';

          state.queryParams = [];
          const search = relativeParsed.search.replace(/^\?/, '');
          if (search) {
            const pairs = search.split('&');
            for (const pair of pairs) {
              if (!pair) continue;
              const eqIdx = pair.indexOf('=');
              let k, v;
              if (eqIdx >= 0) {
                k = decodeURIComponent(pair.slice(0, eqIdx).replace(/\+/g, ' '));
                v = decodeURIComponent(pair.slice(eqIdx + 1).replace(/\+/g, ' '));
              } else {
                k = decodeURIComponent(pair.replace(/\+/g, ' '));
                v = '';
              }
              state.queryParams.push({
                id: paramIdCounter++,
                key: k,
                value: v
              });
            }
          }

          updateStatusBadge('warning', 'Relative URL Detected', 'Parsed path and query without base scheme');
          renderComponentFields();
          renderParamsTable();
          reconstructUrl();
          return;
        } catch (e2) {
          // fall through to error
        }
      }

      // Truly invalid URL
      state.isValid = false;
      updateStatusBadge('error', 'Invalid URL Structure', err.message || 'Could not parse URL');
      if (els.reconstructedDisplay) {
        els.reconstructedDisplay.textContent = 'Unable to construct URL from invalid input';
      }
    }
  }

  function updateStatusBadge(statusType, label, details) {
    if (!els.statusBadge) return;
    els.statusBadge.className = `url-status-badge url-status-${statusType}`;
    els.statusBadge.textContent = label;
    if (els.statusDetails) {
      els.statusDetails.textContent = details;
    }
  }

  function renderComponentFields() {
    if (els.fieldProtocol) els.fieldProtocol.value = state.protocol;
    if (els.fieldHostname) els.fieldHostname.value = state.hostname;
    if (els.fieldPort) els.fieldPort.value = state.port;
    if (els.fieldPathname) els.fieldPathname.value = state.pathname;
    if (els.fieldHash) els.fieldHash.value = state.hash;
    if (els.fieldUsername) els.fieldUsername.value = state.username;
    if (els.fieldPassword) els.fieldPassword.value = state.password;
    if (els.fieldOrigin) els.fieldOrigin.value = state.origin;
  }

  // --- Live Reconstruction ---
  function reconstructUrl() {
    if (!state.isValid) return;

    let res = '';
    const proto = state.protocol ? state.protocol.trim() : '';
    const host = state.hostname ? state.hostname.trim() : '';

    if (proto || host) {
      res += (proto || 'https') + '://';

      if (state.username) {
        res += encodeURIComponent(state.username);
        if (state.password) {
          res += ':' + encodeURIComponent(state.password);
        }
        res += '@';
      }

      res += host;

      if (state.port) {
        res += ':' + state.port.trim();
      }
    }

    // Path
    let path = state.pathname ? state.pathname.trim() : '';
    if (res && path && !path.startsWith('/')) {
      path = '/' + path;
    }
    res += path;

    // Query string built from state.queryParams
    const queryParts = [];
    for (const p of state.queryParams) {
      const k = encodeURIComponent(p.key);
      if (p.value !== null && p.value !== undefined && p.value !== '') {
        const v = encodeURIComponent(p.value);
        queryParts.push(`${k}=${v}`);
      } else {
        queryParts.push(k);
      }
    }

    if (queryParts.length > 0) {
      res += '?' + queryParts.join('&');
    }

    // Fragment
    if (state.hash) {
      res += '#' + encodeURI(state.hash.trim());
    }

    state.reconstructedUrl = res;

    if (els.reconstructedDisplay) {
      els.reconstructedDisplay.textContent = res || '(empty)';
    }

    // Update normalizer diff if pane is visible
    updateNormalizerViews();
  }

  // --- Query Parameters Table Management ---
  function renderParamsTable() {
    if (!els.paramsTableBody) return;

    if (els.paramCount) {
      els.paramCount.textContent = `(${state.queryParams.length})`;
    }

    let items = state.queryParams;
    if (state.paramFilterQuery) {
      const q = state.paramFilterQuery.toLowerCase();
      items = items.filter(p => p.key.toLowerCase().includes(q) || p.value.toLowerCase().includes(q));
    }

    if (items.length === 0) {
      els.paramsTableBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 24px;">
            ${state.queryParams.length === 0 ? 'No query parameters present. Click "+ Add Param" to create one.' : 'No parameters match your search filter.'}
          </td>
        </tr>
      `;
      return;
    }

    let html = '';
    items.forEach((p, idx) => {
      html += `
        <tr data-param-id="${p.id}">
          <td style="width: 32px; color: var(--text-muted); font-family: var(--font-mono); text-align: center;">
            ${idx + 1}
          </td>
          <td style="width: 40%;">
            <input type="text" class="url-param-input" placeholder="key" value="${escapeHtml(p.key)}" 
                   oninput="window.MoyrixURL.updateParamKey(${p.id}, this.value)" aria-label="Parameter key">
          </td>
          <td>
            <input type="text" class="url-param-input" placeholder="value" value="${escapeHtml(p.value)}" 
                   oninput="window.MoyrixURL.updateParamValue(${p.id}, this.value)" aria-label="Parameter value">
          </td>
          <td style="width: 80px; text-align: right;">
            <div class="url-param-actions" style="justify-content: flex-end;">
              <button type="button" class="url-icon-btn" title="Duplicate parameter" onclick="window.MoyrixURL.duplicateParam(${p.id})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              </button>
              <button type="button" class="url-icon-btn url-icon-btn-danger" title="Delete parameter" onclick="window.MoyrixURL.deleteParam(${p.id})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    });

    els.paramsTableBody.innerHTML = html;
  }

  function addParamRow(key = '', value = '') {
    state.queryParams.push({
      id: paramIdCounter++,
      key: key,
      value: value
    });
    renderParamsTable();
    reconstructUrl();
  }

  function deleteParamRow(id) {
    state.queryParams = state.queryParams.filter(p => p.id !== id);
    renderParamsTable();
    reconstructUrl();
  }

  function duplicateParamRow(id) {
    const item = state.queryParams.find(p => p.id === id);
    if (item) {
      const idx = state.queryParams.indexOf(item);
      state.queryParams.splice(idx + 1, 0, {
        id: paramIdCounter++,
        key: item.key,
        value: item.value
      });
      renderParamsTable();
      reconstructUrl();
    }
  }

  function updateParamKey(id, newKey) {
    const item = state.queryParams.find(p => p.id === id);
    if (item) {
      item.key = newKey;
      reconstructUrl();
    }
  }

  function updateParamValue(id, newVal) {
    const item = state.queryParams.find(p => p.id === id);
    if (item) {
      item.value = newVal;
      reconstructUrl();
    }
  }

  // --- Reset Workspace ---
  function resetWorkspace() {
    state.rawUrl = '';
    state.isValid = false;
    state.isRelative = false;
    state.protocol = '';
    state.username = '';
    state.password = '';
    state.hostname = '';
    state.port = '';
    state.pathname = '';
    state.hash = '';
    state.origin = '';
    state.queryParams = [];
    state.reconstructedUrl = '';

    if (els.urlInput) els.urlInput.value = '';
    if (els.reconstructedDisplay) els.reconstructedDisplay.textContent = 'Paste or enter a URL above to begin';
    updateStatusBadge('waiting', 'Waiting for Input', 'Paste a URL to parse and inspect');
    renderComponentFields();
    renderParamsTable();
  }

  // --- Component Inputs Event Handling ---
  function bindComponentInputs() {
    const fields = [
      { el: els.fieldProtocol, prop: 'protocol' },
      { el: els.fieldHostname, prop: 'hostname' },
      { el: els.fieldPort, prop: 'port' },
      { el: els.fieldPathname, prop: 'pathname' },
      { el: els.fieldHash, prop: 'hash' },
      { el: els.fieldUsername, prop: 'username' },
      { el: els.fieldPassword, prop: 'password' }
    ];

    fields.forEach(({ el, prop }) => {
      if (el) {
        el.addEventListener('input', (e) => {
          state[prop] = e.target.value;
          state.isValid = true;
          reconstructUrl();
        });
      }
    });

    if (els.paramFilterInput) {
      els.paramFilterInput.addEventListener('input', (e) => {
        state.paramFilterQuery = e.target.value.trim();
        renderParamsTable();
      });
    }
  }

  // --- Encoder / Decoder Logic ---
  function handleEncode() {
    const input = els.codecInput ? els.codecInput.value : '';
    if (!input) {
      showToast('Input is empty.', 'error');
      return;
    }

    try {
      let result = '';
      if (state.codecMode === 'component') {
        result = encodeURIComponent(input);
      } else {
        result = encodeURI(input);
      }
      if (els.codecOutput) els.codecOutput.value = result;
      showToast(`Encoded using ${state.codecMode === 'component' ? 'encodeURIComponent' : 'encodeURI'}`, 'success');
    } catch (err) {
      showToast('Encoding error: ' + err.message, 'error');
    }
  }

  function handleDecode() {
    const input = els.codecInput ? els.codecInput.value : '';
    if (!input) {
      showToast('Input is empty.', 'error');
      return;
    }

    try {
      let result = '';
      if (state.codecMode === 'component') {
        result = decodeURIComponent(input.replace(/\+/g, ' '));
      } else {
        result = decodeURI(input);
      }
      if (els.codecOutput) els.codecOutput.value = result;
      showToast(`Decoded using ${state.codecMode === 'component' ? 'decodeURIComponent' : 'decodeURI'}`, 'success');
    } catch (err) {
      showToast('Malformed percent-encoding: ' + err.message, 'error');
    }
  }

  // --- URL Normalization Engine ---
  function normalizeUrl(targetUrl, opts) {
    if (!targetUrl || typeof targetUrl !== 'string') return '';

    try {
      const u = new URL(targetUrl.trim());

      // 1. Lowercase hostname
      if (opts.lowercaseHost) {
        u.hostname = u.hostname.toLowerCase();
        u.protocol = u.protocol.toLowerCase();
      }

      // 2. Remove default ports
      if (opts.removeDefaultPort) {
        if ((u.protocol === 'http:' && u.port === '80') ||
            (u.protocol === 'https:' && u.port === '443')) {
          u.port = '';
        }
      }

      // 3. Remove fragment
      if (opts.removeFragment) {
        u.hash = '';
      }

      // 4. Query parameter operations
      const pairs = [];
      u.searchParams.forEach((val, key) => {
        // Strip UTM tracking parameters
        if (opts.stripUtm && /^utm_|^fbclid$|^gclid$/i.test(key)) {
          return;
        }
        pairs.push({ key, val });
      });

      // Dedup params
      let finalPairs = pairs;
      if (opts.dedupParams) {
        const seen = new Set();
        finalPairs = [];
        for (const p of pairs) {
          const combo = `${p.key}=${p.val}`;
          if (!seen.has(combo)) {
            seen.add(combo);
            finalPairs.push(p);
          }
        }
      }

      // Sort params
      if (opts.sortParams) {
        finalPairs.sort((a, b) => a.key.localeCompare(b.key) || a.val.localeCompare(b.val));
      }

      // Rebuild query search
      if (finalPairs.length > 0) {
        const sp = new URLSearchParams();
        finalPairs.forEach(p => sp.append(p.key, p.val));
        u.search = '?' + sp.toString();
      } else {
        u.search = '';
      }

      let res = u.toString();

      // 5. Remove trailing slash
      if (opts.removeTrailingSlash) {
        if (u.pathname === '/' && !u.search && !u.hash) {
          // Standard origin form
          res = u.origin;
        } else if (res.endsWith('/') && !u.search && !u.hash) {
          res = res.slice(0, -1);
        }
      }

      return res;
    } catch (e) {
      return 'Cannot normalize: Invalid absolute URL';
    }
  }

  function updateNormalizerViews() {
    const inputUrl = state.reconstructedUrl || state.rawUrl || (els.urlInput ? els.urlInput.value.trim() : '');
    if (els.normOriginal) els.normOriginal.textContent = inputUrl || '(no URL provided)';

    if (!inputUrl) {
      if (els.normResult) els.normResult.textContent = '(no URL provided)';
      return;
    }

    const normalized = normalizeUrl(inputUrl, state.normOptions);
    if (els.normResult) els.normResult.textContent = normalized;
  }

  // --- Switch Tabs ---
  function switchTab(tabName) {
    state.activeTab = tabName;
    const tabs = [
      { name: 'inspector', btn: els.tabInspector, pane: els.paneInspector },
      { name: 'codec', btn: els.tabCodec, pane: els.paneCodec },
      { name: 'normalizer', btn: els.tabNormalizer, pane: els.paneNormalizer }
    ];

    tabs.forEach(t => {
      if (t.name === tabName) {
        if (t.btn) t.btn.classList.add('active');
        if (t.pane) t.pane.classList.add('active');
      } else {
        if (t.btn) t.btn.classList.remove('active');
        if (t.pane) t.pane.classList.remove('active');
      }
    });

    if (tabName === 'normalizer') {
      updateNormalizerViews();
    }
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Tab switching
    if (els.tabInspector) els.tabInspector.addEventListener('click', () => switchTab('inspector'));
    if (els.tabCodec) els.tabCodec.addEventListener('click', () => switchTab('codec'));
    if (els.tabNormalizer) els.tabNormalizer.addEventListener('click', () => switchTab('normalizer'));

    // Input URL input debounced
    if (els.urlInput) {
      let debounce = null;
      els.urlInput.addEventListener('input', (e) => {
        clearTimeout(debounce);
        const val = e.target.value.trim();
        if (!val) {
          resetWorkspace();
          return;
        }
        debounce = setTimeout(() => {
          parseUrlInput(val);
        }, 150);
      });
    }

    // Parse button
    if (els.btnParse) {
      els.btnParse.addEventListener('click', () => {
        const val = els.urlInput ? els.urlInput.value.trim() : '';
        if (!val) {
          showToast('Please enter a URL to parse.', 'error');
          return;
        }
        parseUrlInput(val);
        showToast('URL parsed successfully.', 'success');
      });
    }

    // Paste button
    if (els.btnPaste) {
      els.btnPaste.addEventListener('click', async () => {
        if (navigator.clipboard && navigator.clipboard.readText) {
          try {
            const clipText = await navigator.clipboard.readText();
            if (clipText && clipText.trim()) {
              if (els.urlInput) els.urlInput.value = clipText.trim();
              parseUrlInput(clipText.trim());
              showToast('Pasted URL from clipboard.', 'success');
            } else {
              showToast('Clipboard is empty.', 'info');
            }
          } catch (e) {
            showToast('Clipboard read access was blocked or denied.', 'error');
            if (els.urlInput) els.urlInput.focus();
          }
        } else {
          showToast('Clipboard API unavailable in this browser.', 'info');
          if (els.urlInput) els.urlInput.focus();
        }
      });
    }

    // Sample button
    if (els.btnSample) {
      els.btnSample.addEventListener('click', () => {
        const sample = SAMPLE_URLS[sampleIndex % SAMPLE_URLS.length];
        sampleIndex++;
        if (els.urlInput) els.urlInput.value = sample;
        parseUrlInput(sample);
        showToast('Loaded sample URL.', 'success');
      });
    }

    // Clear button
    if (els.btnClear) {
      els.btnClear.addEventListener('click', () => {
        resetWorkspace();
        showToast('Workspace cleared.', 'info');
      });
    }

    // Copy Reconstructed URL
    if (els.btnCopyReconstructed) {
      els.btnCopyReconstructed.addEventListener('click', () => {
        copyTextToClipboard(state.reconstructedUrl, 'Copied reconstructed URL.');
      });
    }

    // Add Param Button
    if (els.btnAddParam) {
      els.btnAddParam.addEventListener('click', () => {
        addParamRow('', '');
      });
    }

    // Clear Params Button
    if (els.btnClearParams) {
      els.btnClearParams.addEventListener('click', () => {
        state.queryParams = [];
        renderParamsTable();
        reconstructUrl();
        showToast('All query parameters cleared.', 'info');
      });
    }

    // Copy Query String Button
    if (els.btnCopyQueryString) {
      els.btnCopyQueryString.addEventListener('click', () => {
        const qParts = state.queryParams.map(p => {
          return `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`;
        });
        const qs = qParts.length > 0 ? '?' + qParts.join('&') : '';
        copyTextToClipboard(qs, 'Copied query string.');
      });
    }

    // Export Params as JSON
    if (els.btnExportJson) {
      els.btnExportJson.addEventListener('click', () => {
        const jsonExport = state.queryParams.map(p => ({
          key: p.key,
          value: p.value
        }));
        const jsonStr = JSON.stringify(jsonExport, null, 2);
        copyTextToClipboard(jsonStr, 'Copied query parameters JSON array.');
      });
    }

    // Import Params from JSON
    if (els.btnImportJson) {
      els.btnImportJson.addEventListener('click', () => {
        const input = prompt('Paste a JSON array of query parameters (e.g. [{"key":"id","value":"1"}]):');
        if (!input) return;
        try {
          const parsed = JSON.parse(input);
          if (Array.isArray(parsed)) {
            state.queryParams = parsed.map(item => ({
              id: paramIdCounter++,
              key: String(item.key || item.name || ''),
              value: String(item.value !== undefined ? item.value : '')
            }));
            renderParamsTable();
            reconstructUrl();
            showToast(`Imported ${state.queryParams.length} parameters from JSON.`, 'success');
          } else {
            showToast('Invalid JSON: expected an array of objects.', 'error');
          }
        } catch (e) {
          showToast('Failed to parse JSON: ' + e.message, 'error');
        }
      });
    }

    // Codec Modes
    if (els.btnComponentMode) {
      els.btnComponentMode.addEventListener('click', () => {
        state.codecMode = 'component';
        els.btnComponentMode.classList.add('url-btn-primary');
        if (els.btnUriMode) els.btnUriMode.classList.remove('url-btn-primary');
      });
    }

    if (els.btnUriMode) {
      els.btnUriMode.addEventListener('click', () => {
        state.codecMode = 'uri';
        els.btnUriMode.classList.add('url-btn-primary');
        if (els.btnComponentMode) els.btnComponentMode.classList.remove('url-btn-primary');
      });
    }

    if (els.btnEncode) els.btnEncode.addEventListener('click', handleEncode);
    if (els.btnDecode) els.btnDecode.addEventListener('click', handleDecode);

    if (els.btnSwapCodec) {
      els.btnSwapCodec.addEventListener('click', () => {
        const inp = els.codecInput ? els.codecInput.value : '';
        const out = els.codecOutput ? els.codecOutput.value : '';
        if (els.codecInput) els.codecInput.value = out;
        if (els.codecOutput) els.codecOutput.value = inp;
        showToast('Swapped input and output.', 'info');
      });
    }

    if (els.btnCopyCodec) {
      els.btnCopyCodec.addEventListener('click', () => {
        const out = els.codecOutput ? els.codecOutput.value : '';
        copyTextToClipboard(out, 'Copied output to clipboard.');
      });
    }

    if (els.btnClearCodec) {
      els.btnClearCodec.addEventListener('click', () => {
        if (els.codecInput) els.codecInput.value = '';
        if (els.codecOutput) els.codecOutput.value = '';
        showToast('Codec workspace cleared.', 'info');
      });
    }

    if (els.btnSampleCodec) {
      els.btnSampleCodec.addEventListener('click', () => {
        const sampleText = 'https://example.com/search?q=Moyrix Labs & High-Speed "Queries" &tag=test#anchor';
        if (els.codecInput) els.codecInput.value = sampleText;
        showToast('Loaded sample text for encoding.', 'info');
      });
    }

    // Normalizer Checkbox Options
    const optCheckboxes = [
      { el: els.optDefaultPort, key: 'removeDefaultPort' },
      { el: els.optLowercaseHost, key: 'lowercaseHost' },
      { el: els.optTrailingSlash, key: 'removeTrailingSlash' },
      { el: els.optSortParams, key: 'sortParams' },
      { el: els.optDedupParams, key: 'dedupParams' },
      { el: els.optRemoveFragment, key: 'removeFragment' },
      { el: els.optStripUtm, key: 'stripUtm' }
    ];

    optCheckboxes.forEach(({ el, key }) => {
      if (el) {
        el.checked = state.normOptions[key];
        el.addEventListener('change', (e) => {
          state.normOptions[key] = e.target.checked;
          updateNormalizerViews();
        });
      }
    });

    if (els.btnCopyNormalized) {
      els.btnCopyNormalized.addEventListener('click', () => {
        const val = els.normResult ? els.normResult.textContent : '';
        copyTextToClipboard(val, 'Copied normalized URL.');
      });
    }

    if (els.btnUseNormalized) {
      els.btnUseNormalized.addEventListener('click', () => {
        const val = els.normResult ? els.normResult.textContent : '';
        if (val && !val.startsWith('Cannot normalize')) {
          if (els.urlInput) els.urlInput.value = val;
          parseUrlInput(val);
          switchTab('inspector');
          showToast('Applied normalized URL to Inspector.', 'success');
        } else {
          showToast('No valid normalized URL to apply.', 'error');
        }
      });
    }

    // Bind editable component fields
    bindComponentInputs();
  }

  // --- Global Public API ---
  window.MoyrixURL = {
    updateParamKey: updateParamKey,
    updateParamValue: updateParamValue,
    deleteParam: deleteParamRow,
    duplicateParam: duplicateParamRow
  };

  // --- Auto-Initialize on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    initElements();
    bindEvents();
    resetWorkspace();
  });
})();
