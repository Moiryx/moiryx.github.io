/**
 * Moyrix Labs - QuickQR (quickqr.js)
 * Standalone browser-native QR code generator with multiple payload modes,
 * color & error-correction customization, and SVG/PNG vector/raster export.
 * Zero external network dependencies. 100% client-side execution.
 */

(function () {
  'use strict';

  // --- State ---
  const state = {
    mode: 'url', // 'url' | 'text' | 'wifi' | 'email' | 'phone' | 'sms' | 'vcard'
    payload: '',
    errorCorrection: 'M', // 'L' (7%) | 'M' (15%) | 'Q' (25%) | 'H' (30%)
    size: 320, // Export dimension in px
    margin: 4, // Modules of quiet zone
    fgColor: '#000000',
    bgColor: '#ffffff',
    currentQrObj: null
  };

  // --- Sample Payloads for Quick Demonstration ---
  const SAMPLES = {
    url: { url: 'https://moiryx.github.io/tools/quickqr/' },
    text: { text: 'Moyrix Labs: High-speed, privacy-first developer utilities built for modern web standards.' },
    wifi: { ssid: 'MoyrixGuest_5G', pass: 's3cur3_p@ssw0rd', enc: 'WPA', hidden: false },
    email: { recipient: 'hello@moyrixlabs.com', subject: 'Inquiry regarding Developer Utilities', body: 'Hi Moyrix Labs team,\n\nI tested QuickQR and found it very fast and convenient.' },
    phone: { number: '+1 (555) 234-5678' },
    sms: { number: '+1 (555) 234-5678', message: 'Hello from QuickQR!' },
    vcard: {
      name: 'Alex Vance',
      phone: '+1 555-0199',
      email: 'alex.vance@moyrixlabs.com',
      org: 'Moyrix Labs Inc.',
      url: 'https://moiryx.github.io'
    }
  };

  // --- DOM Elements ---
  let els = {};

  function initElements() {
    els = {
      // Modes
      modeBtns: document.querySelectorAll('.qr-mode-btn'),
      modeForms: document.querySelectorAll('.qr-mode-form'),

      // Input Fields
      inputUrl: document.getElementById('inputUrl'),
      inputText: document.getElementById('inputText'),

      // Wi-Fi Fields
      wifiSsid: document.getElementById('wifiSsid'),
      wifiPass: document.getElementById('wifiPass'),
      wifiEnc: document.getElementById('wifiEnc'),
      wifiHidden: document.getElementById('wifiHidden'),

      // Email Fields
      emailRecipient: document.getElementById('emailRecipient'),
      emailSubject: document.getElementById('emailSubject'),
      emailBody: document.getElementById('emailBody'),

      // Phone & SMS Fields
      phoneNumber: document.getElementById('phoneNumber'),
      smsNumber: document.getElementById('smsNumber'),
      smsMessage: document.getElementById('smsMessage'),

      // vCard Fields
      vcardName: document.getElementById('vcardName'),
      vcardPhone: document.getElementById('vcardPhone'),
      vcardEmail: document.getElementById('vcardEmail'),
      vcardOrg: document.getElementById('vcardOrg'),
      vcardUrl: document.getElementById('vcardUrl'),

      // Customization Controls
      selectEcc: document.getElementById('selectEcc'),
      selectSize: document.getElementById('selectSize'),
      selectMargin: document.getElementById('selectMargin'),
      fgColorPicker: document.getElementById('fgColorPicker'),
      fgColorText: document.getElementById('fgColorText'),
      bgColorPicker: document.getElementById('bgColorPicker'),
      bgColorText: document.getElementById('bgColorText'),
      btnResetStyle: document.getElementById('btnResetStyle'),

      // Action Buttons
      btnSample: document.getElementById('btnSample'),
      btnClear: document.getElementById('btnClear'),
      btnCopyPayload: document.getElementById('btnCopyPayload'),
      btnDownloadPng: document.getElementById('btnDownloadPng'),
      btnDownloadSvg: document.getElementById('btnDownloadSvg'),

      // Preview Elements
      displayCard: document.getElementById('qrDisplayCard'),
      emptyPreview: document.getElementById('qrEmptyPreview'),
      qrOutputContainer: document.getElementById('qrOutputContainer'),
      payloadDisplay: document.getElementById('qrPayloadDisplay'),

      // Toast Container
      toastContainer: document.getElementById('qrToastContainer')
    };
  }

  // --- Payload Formatters ---
  function escapeWifiStr(str) {
    if (!str) return '';
    return str.replace(/\\/g, '\\\\')
              .replace(/;/g, '\\;')
              .replace(/,/g, '\\,')
              .replace(/:/g, '\\:')
              .replace(/"/g, '\\"');
  }

  function computePayload() {
    switch (state.mode) {
      case 'url': {
        const u = els.inputUrl ? els.inputUrl.value.trim() : '';
        return u;
      }
      case 'text': {
        const t = els.inputText ? els.inputText.value : '';
        return t;
      }
      case 'wifi': {
        const ssid = els.wifiSsid ? els.wifiSsid.value : '';
        if (!ssid) return '';
        const enc = els.wifiEnc ? els.wifiEnc.value : 'WPA';
        const pass = els.wifiPass ? els.wifiPass.value : '';
        const hidden = els.wifiHidden && els.wifiHidden.checked ? 'true' : 'false';

        let res = `WIFI:T:${enc};S:${escapeWifiStr(ssid)};`;
        if (enc !== 'nopass' && pass) {
          res += `P:${escapeWifiStr(pass)};`;
        }
        if (hidden === 'true') {
          res += `H:true;`;
        }
        res += ';';
        return res;
      }
      case 'email': {
        const recipient = els.emailRecipient ? els.emailRecipient.value.trim() : '';
        if (!recipient) return '';
        const subject = els.emailSubject ? els.emailSubject.value.trim() : '';
        const body = els.emailBody ? els.emailBody.value : '';

        const params = [];
        if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
        if (body) params.push(`body=${encodeURIComponent(body)}`);

        return `mailto:${recipient}${params.length > 0 ? '?' + params.join('&') : ''}`;
      }
      case 'phone': {
        const num = els.phoneNumber ? els.phoneNumber.value.trim() : '';
        if (!num) return '';
        return `tel:${num}`;
      }
      case 'sms': {
        const num = els.smsNumber ? els.smsNumber.value.trim() : '';
        if (!num) return '';
        const msg = els.smsMessage ? els.smsMessage.value : '';
        if (msg) {
          return `sms:${num}?body=${encodeURIComponent(msg)}`;
        }
        return `sms:${num}`;
      }
      case 'vcard': {
        const name = els.vcardName ? els.vcardName.value.trim() : '';
        if (!name) return '';
        const phone = els.vcardPhone ? els.vcardPhone.value.trim() : '';
        const email = els.vcardEmail ? els.vcardEmail.value.trim() : '';
        const org = els.vcardOrg ? els.vcardOrg.value.trim() : '';
        const url = els.vcardUrl ? els.vcardUrl.value.trim() : '';

        const lines = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${name}`
        ];
        if (org) lines.push(`ORG:${org}`);
        if (phone) lines.push(`TEL;TYPE=WORK,VOICE:${phone}`);
        if (email) lines.push(`EMAIL;TYPE=PREF,INTERNET:${email}`);
        if (url) lines.push(`URL:${url}`);
        lines.push('END:VCARD');

        return lines.join('\n');
      }
      default:
        return '';
    }
  }

  // --- QR Generator Engine ---
  function generateQRCode() {
    const rawPayload = computePayload();
    state.payload = rawPayload;

    if (!rawPayload || !rawPayload.trim()) {
      showEmptyState();
      return;
    }

    try {
      if (typeof window.qrcode !== 'function') {
        throw new Error('QR encoding library not loaded.');
      }

      // typeNumber 0 = auto-detect version based on data length
      const qr = window.qrcode(0, state.errorCorrection);
      qr.addData(rawPayload);
      qr.make();
      state.currentQrObj = qr;

      renderQRVisuals(qr);
      updatePayloadDisplay(rawPayload);
    } catch (err) {
      showEmptyState();
      if (els.payloadDisplay) {
        els.payloadDisplay.textContent = `Error: ${err.message || 'Payload exceeds QR capacity for selected error correction'}`;
      }
    }
  }

  function showEmptyState() {
    state.currentQrObj = null;
    if (els.emptyPreview) els.emptyPreview.style.display = 'flex';
    if (els.qrOutputContainer) {
      els.qrOutputContainer.style.display = 'none';
      els.qrOutputContainer.innerHTML = '';
    }
    if (els.payloadDisplay) {
      els.payloadDisplay.textContent = 'Awaiting input...';
    }
    if (els.btnDownloadPng) els.btnDownloadPng.disabled = true;
    if (els.btnDownloadSvg) els.btnDownloadSvg.disabled = true;
    if (els.btnCopyPayload) els.btnCopyPayload.disabled = true;
  }

  function updatePayloadDisplay(text) {
    if (els.payloadDisplay) {
      els.payloadDisplay.textContent = text;
    }
    if (els.btnDownloadPng) els.btnDownloadPng.disabled = false;
    if (els.btnDownloadSvg) els.btnDownloadSvg.disabled = false;
    if (els.btnCopyPayload) els.btnCopyPayload.disabled = false;
  }

  function renderQRVisuals(qr) {
    if (els.emptyPreview) els.emptyPreview.style.display = 'none';
    if (!els.qrOutputContainer) return;

    els.qrOutputContainer.style.display = 'flex';
    els.qrOutputContainer.innerHTML = '';

    // Update outer card background
    if (els.displayCard) {
      els.displayCard.style.backgroundColor = state.bgColor;
    }

    // Generate Crisp SVG
    const svgElement = buildSvgElement(qr);
    els.qrOutputContainer.appendChild(svgElement);
  }

  function buildSvgElement(qr) {
    const moduleCount = qr.getModuleCount();
    const margin = parseInt(state.margin, 10);
    const totalDim = moduleCount + margin * 2;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${totalDim} ${totalDim}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('shape-rendering', 'crispEdges');

    // Background rect
    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bgRect.setAttribute('width', `${totalDim}`);
    bgRect.setAttribute('height', `${totalDim}`);
    bgRect.setAttribute('fill', state.bgColor);
    svg.appendChild(bgRect);

    // Dark modules path for unified crisp vector rendering
    let pathD = '';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qr.isDark(r, c)) {
          const x = c + margin;
          const y = r + margin;
          pathD += `M${x},${y}h1v1h-1z `;
        }
      }
    }

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD.trim());
    path.setAttribute('fill', state.fgColor);
    svg.appendChild(path);

    return svg;
  }

  // --- Export Implementations ---
  function exportSvg() {
    if (!state.currentQrObj || !state.payload) {
      showToast('No QR code available to export.', 'error');
      return;
    }

    const svgEl = buildSvgElement(state.currentQrObj);
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);

    // Add XML header
    if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const filename = `quickqr_${state.mode}_${Date.now()}.svg`;
    downloadBlob(svgBlob, filename);
    showToast(`Exported vector ${filename}`, 'success');
  }

  function exportPng() {
    if (!state.currentQrObj || !state.payload) {
      showToast('No QR code available to export.', 'error');
      return;
    }

    const targetSize = parseInt(state.size, 10) || 512;
    const moduleCount = state.currentQrObj.getModuleCount();
    const margin = parseInt(state.margin, 10);
    const totalModules = moduleCount + margin * 2;
    const modulePx = targetSize / totalModules;

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, targetSize, targetSize);

    // Modules
    ctx.fillStyle = state.fgColor;
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (state.currentQrObj.isDark(r, c)) {
          const x = Math.round((c + margin) * modulePx);
          const y = Math.round((r + margin) * modulePx);
          const w = Math.ceil(modulePx);
          const h = Math.ceil(modulePx);
          ctx.fillRect(x, y, w, h);
        }
      }
    }

    canvas.toBlob((blob) => {
      if (blob) {
        const filename = `quickqr_${state.mode}_${targetSize}px.png`;
        downloadBlob(blob, filename);
        showToast(`Exported ${filename} (${targetSize}×${targetSize})`, 'success');
      } else {
        showToast('PNG export generation failed.', 'error');
      }
    }, 'image/png');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  // --- Toast System ---
  function showToast(message, type = 'info') {
    if (!els.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `qr-toast qr-toast-${type}`;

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

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Copy Clipboard ---
  function copyPayload() {
    if (!state.payload) {
      showToast('No payload available to copy.', 'error');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.payload).then(() => {
        showToast('Copied QR payload to clipboard.', 'success');
      }).catch(() => fallbackCopy(state.payload));
    } else {
      fallbackCopy(state.payload);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied QR payload to clipboard.', 'success');
    } catch (e) {
      showToast('Failed to copy to clipboard.', 'error');
    } finally {
      document.body.removeChild(ta);
    }
  }

  // --- Mode Switching ---
  function switchMode(newMode) {
    state.mode = newMode;
    els.modeBtns.forEach(btn => {
      if (btn.getAttribute('data-mode') === newMode) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    els.modeForms.forEach(form => {
      if (form.getAttribute('data-mode') === newMode) {
        form.classList.add('active');
      } else {
        form.classList.remove('active');
      }
    });

    generateQRCode();
  }

  // --- Load Sample Data ---
  function loadSampleData() {
    const sample = SAMPLES[state.mode];
    if (!sample) return;

    switch (state.mode) {
      case 'url':
        if (els.inputUrl) els.inputUrl.value = sample.url;
        break;
      case 'text':
        if (els.inputText) els.inputText.value = sample.text;
        break;
      case 'wifi':
        if (els.wifiSsid) els.wifiSsid.value = sample.ssid;
        if (els.wifiPass) els.wifiPass.value = sample.pass;
        if (els.wifiEnc) els.wifiEnc.value = sample.enc;
        if (els.wifiHidden) els.wifiHidden.checked = sample.hidden;
        break;
      case 'email':
        if (els.emailRecipient) els.emailRecipient.value = sample.recipient;
        if (els.emailSubject) els.emailSubject.value = sample.subject;
        if (els.emailBody) els.emailBody.value = sample.body;
        break;
      case 'phone':
        if (els.phoneNumber) els.phoneNumber.value = sample.number;
        break;
      case 'sms':
        if (els.smsNumber) els.smsNumber.value = sample.number;
        if (els.smsMessage) els.smsMessage.value = sample.message;
        break;
      case 'vcard':
        if (els.vcardName) els.vcardName.value = sample.name;
        if (els.vcardPhone) els.vcardPhone.value = sample.phone;
        if (els.vcardEmail) els.vcardEmail.value = sample.email;
        if (els.vcardOrg) els.vcardOrg.value = sample.org;
        if (els.vcardUrl) els.vcardUrl.value = sample.url;
        break;
    }

    generateQRCode();
    showToast(`Loaded sample data for ${state.mode.toUpperCase()}`, 'success');
  }

  function clearActiveModeInputs() {
    const activeForm = document.querySelector(`.qr-mode-form[data-mode="${state.mode}"]`);
    if (activeForm) {
      const inputs = activeForm.querySelectorAll('input, textarea');
      inputs.forEach(inp => {
        if (inp.type === 'checkbox') inp.checked = false;
        else inp.value = '';
      });
    }
    generateQRCode();
    showToast('Inputs cleared.', 'info');
  }

  function resetCustomizations() {
    state.errorCorrection = 'M';
    state.size = 320;
    state.margin = 4;
    state.fgColor = '#000000';
    state.bgColor = '#ffffff';

    if (els.selectEcc) els.selectEcc.value = 'M';
    if (els.selectSize) els.selectSize.value = '320';
    if (els.selectMargin) els.selectMargin.value = '4';
    if (els.fgColorPicker) els.fgColorPicker.value = '#000000';
    if (els.fgColorText) els.fgColorText.value = '#000000';
    if (els.bgColorPicker) els.bgColorPicker.value = '#ffffff';
    if (els.bgColorText) els.bgColorText.value = '#ffffff';

    generateQRCode();
    showToast('Customization settings reset.', 'info');
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Mode Buttons
    els.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.getAttribute('data-mode');
        switchMode(m);
      });
    });

    // Debounced input listener across all inputs inside form body
    const formBody = document.querySelector('.qr-form-body');
    if (formBody) {
      let debounce = null;
      formBody.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          generateQRCode();
        }, 120);
      });
      formBody.addEventListener('change', () => {
        generateQRCode();
      });
    }

    // Customization controls
    if (els.selectEcc) {
      els.selectEcc.addEventListener('change', (e) => {
        state.errorCorrection = e.target.value;
        generateQRCode();
      });
    }
    if (els.selectSize) {
      els.selectSize.addEventListener('change', (e) => {
        state.size = parseInt(e.target.value, 10);
      });
    }
    if (els.selectMargin) {
      els.selectMargin.addEventListener('change', (e) => {
        state.margin = parseInt(e.target.value, 10);
        generateQRCode();
      });
    }

    // Colors
    if (els.fgColorPicker && els.fgColorText) {
      els.fgColorPicker.addEventListener('input', (e) => {
        state.fgColor = e.target.value;
        els.fgColorText.value = e.target.value.toUpperCase();
        generateQRCode();
      });
      els.fgColorText.addEventListener('input', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
          state.fgColor = e.target.value;
          els.fgColorPicker.value = e.target.value;
          generateQRCode();
        }
      });
    }

    if (els.bgColorPicker && els.bgColorText) {
      els.bgColorPicker.addEventListener('input', (e) => {
        state.bgColor = e.target.value;
        els.bgColorText.value = e.target.value.toUpperCase();
        generateQRCode();
      });
      els.bgColorText.addEventListener('input', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
          state.bgColor = e.target.value;
          els.bgColorPicker.value = e.target.value;
          generateQRCode();
        }
      });
    }

    if (els.btnResetStyle) {
      els.btnResetStyle.addEventListener('click', resetCustomizations);
    }

    // Top action buttons
    if (els.btnSample) els.btnSample.addEventListener('click', loadSampleData);
    if (els.btnClear) els.btnClear.addEventListener('click', clearActiveModeInputs);
    if (els.btnCopyPayload) els.btnCopyPayload.addEventListener('click', copyPayload);
    if (els.btnDownloadPng) els.btnDownloadPng.addEventListener('click', exportPng);
    if (els.btnDownloadSvg) els.btnDownloadSvg.addEventListener('click', exportSvg);
  }

  // --- Auto-Initialize on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    initElements();
    bindEvents();
    // Initialize default mode with sample URL
    if (els.inputUrl) els.inputUrl.value = 'https://moiryx.github.io';
    generateQRCode();
  });
})();
