/**
 * Moyrix Labs - JWT Inspector (jwt-inspector.js)
 * Standalone browser-native JWT decoding, header/payload inspection,
 * claim verification, and token analysis.
 * Zero external dependencies. Zero network calls. Tokens never uploaded or persisted.
 */

(function () {
  'use strict';

  // --- Dynamic Synthetic Sample JWT ---
  function generateSampleJWT() {
    const now = Math.floor(Date.now() / 1000);
    const header = {
      alg: "HS256",
      typ: "JWT",
      kid: "moyrix-dev-key-1"
    };
    const payload = {
      sub: "user_developer_789",
      iss: "https://auth.moyrixlabs.com",
      aud: "https://api.moyrixlabs.com",
      iat: now - 1800,        // Issued 30 minutes ago
      nbf: now - 1800,        // Not before 30 minutes ago
      exp: now + 7200,        // Expires in 2 hours
      jti: "c4b8-f02a-9e12",
      name: "Alex Vance",
      email: "alex.vance@example.com",
      roles: ["developer", "architect"],
      env: "staging"
    };

    function toB64Url(obj) {
      const jsonStr = JSON.stringify(obj);
      const bytes = new TextEncoder().encode(jsonStr);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    const headerPart = toB64Url(header);
    const payloadPart = toB64Url(payload);
    // Synthetic signature segment for demonstration
    const sigPart = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

    return `${headerPart}.${payloadPart}.${sigPart}`;
  }

  // --- State ---
  const state = {
    rawToken: '',
    segments: [], // [headerB64, payloadB64, sigB64]
    decodedHeader: null,
    decodedPayload: null,
    rawSignature: '',
    status: 'empty', // 'empty' | 'valid' | 'expired' | 'nbf' | 'error'
    statusMessage: '',
    errorDetails: ''
  };

  // --- DOM Elements ---
  let els = {};

  function initElements() {
    els = {
      // Inputs & Buttons
      jwtInput: document.getElementById('jwtInput'),
      btnPaste: document.getElementById('btnPaste'),
      btnSample: document.getElementById('btnSample'),
      btnClear: document.getElementById('btnClear'),
      btnDecode: document.getElementById('btnDecode'),

      // Status Bar
      statusBar: document.getElementById('jwtStatusBar'),
      statusBadge: document.getElementById('jwtStatusBadge'),
      statusDetails: document.getElementById('jwtStatusDetails'),
      errorBanner: document.getElementById('jwtErrorBanner'),
      errorMessage: document.getElementById('jwtErrorMessage'),

      // Panels
      colorSegments: document.getElementById('jwtColorSegments'),
      emptyState: document.getElementById('jwtEmptyState'),
      decodedPanels: document.getElementById('jwtDecodedPanels'),

      // Content blocks
      headerJson: document.getElementById('jwtHeaderJson'),
      payloadJson: document.getElementById('jwtPayloadJson'),
      claimsTableBody: document.getElementById('jwtClaimsTableBody'),
      signatureBox: document.getElementById('jwtSignatureBox'),
      signatureAlg: document.getElementById('jwtSignatureAlg'),

      // Copy buttons
      btnCopyToken: document.getElementById('btnCopyToken'),
      btnCopyHeader: document.getElementById('btnCopyHeader'),
      btnCopyPayload: document.getElementById('btnCopyPayload'),
      btnCopySignature: document.getElementById('btnCopySignature'),

      // Toast container
      toastContainer: document.getElementById('jwtToastContainer')
    };
  }

  // --- Safe Base64URL Decoder ---
  function base64UrlDecode(str) {
    if (!str || typeof str !== 'string') {
      throw new Error('Input is not a valid string.');
    }

    // Convert Base64URL characters to standard Base64
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');

    // Add necessary padding
    const pad = base64.length % 4;
    if (pad === 2) {
      base64 += '==';
    } else if (pad === 3) {
      base64 += '=';
    } else if (pad === 1) {
      throw new Error('Illegal Base64URL string length (segment is malformed).');
    }

    // Validate base64 character set
    if (!/^[A-Za-z0-9+/=]*$/.test(base64)) {
      throw new Error('Base64 decoding failed: contains invalid characters.');
    }

    // Decode binary string
    let binaryStr;
    try {
      binaryStr = atob(base64);
    } catch (e) {
      throw new Error('Base64 decoding failed: contains invalid characters.');
    }

    // Decode UTF-8 safely without byte corruption
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const decoder = new TextDecoder('utf-8', { fatal: false });
    return decoder.decode(bytes);
  }

  // --- HTML Escaping Helper ---
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Toast Notifications ---
  function showToast(message, type = 'info') {
    if (!els.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `jwt-toast jwt-toast-${type}`;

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
    }, 3000);
  }

  // --- Copy to Clipboard ---
  function copyTextToClipboard(text, successMessage) {
    if (!text) {
      showToast('Nothing to copy.', 'error');
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(successMessage, 'success');
      }).catch(() => {
        fallbackCopyText(text, successMessage);
      });
    } else {
      fallbackCopyText(text, successMessage);
    }
  }

  function fallbackCopyText(text, successMessage) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast(successMessage, 'success');
    } catch (err) {
      showToast('Failed to copy to clipboard.', 'error');
    } finally {
      document.body.removeChild(textarea);
    }
  }

  // --- Relative Time Helper ---
  function formatRelativeTime(secondsDiff) {
    const absDiff = Math.abs(secondsDiff);
    let timeStr = '';

    if (absDiff < 60) {
      timeStr = `${absDiff} second${absDiff !== 1 ? 's' : ''}`;
    } else if (absDiff < 3600) {
      const mins = Math.floor(absDiff / 60);
      timeStr = `${mins} minute${mins !== 1 ? 's' : ''}`;
    } else if (absDiff < 86400) {
      const hours = Math.floor(absDiff / 3600);
      timeStr = `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(absDiff / 86400);
      timeStr = `${days} day${days !== 1 ? 's' : ''}`;
    }

    return secondsDiff > 0 ? `in ${timeStr}` : `${timeStr} ago`;
  }

  function formatTimestamp(unixSeconds) {
    const num = Number(unixSeconds);
    if (isNaN(num)) return { raw: unixSeconds, formatted: 'Invalid Timestamp', dateObj: null };

    // Support both seconds and milliseconds if user passed 13-digit epoch
    const millis = num > 1e11 ? num : num * 1000;
    const d = new Date(millis);

    if (isNaN(d.getTime())) {
      return { raw: unixSeconds, formatted: 'Invalid Timestamp', dateObj: null };
    }

    const iso = d.toISOString();
    const local = d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short'
    });

    return {
      raw: unixSeconds,
      formatted: local,
      iso: iso,
      dateObj: d,
      seconds: Math.floor(millis / 1000)
    };
  }

  // --- JWT Inspection Pipeline ---
  function inspectToken(token) {
    token = (token || '').trim();
    state.rawToken = token;

    if (!token) {
      resetToEmpty();
      return;
    }

    // Hide error banner initially
    if (els.errorBanner) els.errorBanner.classList.remove('active');

    // Step 1: Validate Segment Structure
    const parts = token.split('.');
    state.segments = parts;

    if (parts.length !== 3) {
      showError(
        `Invalid token structure: expected exactly 3 segments separated by dots (header.payload.signature), but found ${parts.length}.`
      );
      renderColorVisualizer(parts);
      return;
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    state.rawSignature = signatureB64;

    // Step 2: Decode Header
    let headerJsonStr = '';
    let parsedHeader = null;
    try {
      headerJsonStr = base64UrlDecode(headerB64);
    } catch (err) {
      showError(`Malformed Header segment: ${err.message}`);
      renderColorVisualizer(parts);
      return;
    }

    try {
      parsedHeader = JSON.parse(headerJsonStr);
      state.decodedHeader = parsedHeader;
    } catch (err) {
      showError(`Header is not valid JSON: ${err.message}`);
      renderColorVisualizer(parts);
      return;
    }

    // Step 3: Decode Payload
    let payloadJsonStr = '';
    let parsedPayload = null;
    try {
      payloadJsonStr = base64UrlDecode(payloadB64);
    } catch (err) {
      showError(`Malformed Payload segment: ${err.message}`);
      renderColorVisualizer(parts);
      return;
    }

    try {
      parsedPayload = JSON.parse(payloadJsonStr);
      state.decodedPayload = parsedPayload;
    } catch (err) {
      showError(`Payload is not valid JSON: ${err.message}`);
      renderColorVisualizer(parts);
      return;
    }

    // Step 4: Validate Expiration & Timestamps
    const nowSeconds = Math.floor(Date.now() / 1000);
    let tokenStatus = 'ready';
    let statusMsg = 'Decoded successfully (Signature not verified)';
    let statusClass = 'jwt-status-ready';

    if (parsedPayload.exp !== undefined) {
      const expSec = Number(parsedPayload.exp);
      if (!isNaN(expSec)) {
        if (expSec < nowSeconds) {
          tokenStatus = 'expired';
          const diff = formatRelativeTime(expSec - nowSeconds);
          statusMsg = `Token Expired (${diff})`;
          statusClass = 'jwt-status-expired';
        } else {
          const diff = formatRelativeTime(expSec - nowSeconds);
          statusMsg = `Active &bull; Valid for ${diff}`;
          statusClass = 'jwt-status-ready';
        }
      }
    }

    if (parsedPayload.nbf !== undefined && tokenStatus !== 'expired') {
      const nbfSec = Number(parsedPayload.nbf);
      if (!isNaN(nbfSec) && nbfSec > nowSeconds) {
        tokenStatus = 'nbf';
        const diff = formatRelativeTime(nbfSec - nowSeconds);
        statusMsg = `Not Valid Yet (Valid ${diff})`;
        statusClass = 'jwt-status-nbf';
      }
    }

    state.status = tokenStatus;
    state.statusMessage = statusMsg;

    // Render UI Panels
    renderColorVisualizer(parts);
    renderDecodedViews(parsedHeader, parsedPayload, signatureB64, statusMsg, statusClass);
  }

  // --- Rendering Functions ---
  function renderColorVisualizer(parts) {
    if (!els.colorSegments) return;

    if (!parts || parts.length === 0 || (parts.length === 1 && !parts[0])) {
      els.colorSegments.style.display = 'none';
      els.colorSegments.innerHTML = '';
      return;
    }

    els.colorSegments.style.display = 'block';

    let html = '';
    if (parts.length >= 1) {
      html += `<span class="jwt-seg-header" title="Header Segment">${escapeHtml(parts[0])}</span>`;
    }
    if (parts.length >= 2) {
      html += `<span class="jwt-seg-dot">.</span><span class="jwt-seg-payload" title="Payload Segment">${escapeHtml(parts[1])}</span>`;
    }
    if (parts.length >= 3) {
      html += `<span class="jwt-seg-dot">.</span><span class="jwt-seg-signature" title="Signature Segment">${escapeHtml(parts[2])}</span>`;
    }
    if (parts.length > 3) {
      for (let i = 3; i < parts.length; i++) {
        html += `<span class="jwt-seg-dot">.</span><span style="color:#ef4444;" title="Extra Segment">${escapeHtml(parts[i])}</span>`;
      }
    }

    els.colorSegments.innerHTML = html;
  }

  function renderDecodedViews(header, payload, signature, statusMsg, statusClass) {
    if (els.emptyState) els.emptyState.style.display = 'none';
    if (els.decodedPanels) els.decodedPanels.style.display = 'flex';

    // Update Status Badge
    if (els.statusBadge) {
      els.statusBadge.className = `jwt-status-badge ${statusClass}`;
      els.statusBadge.innerHTML = statusMsg;
    }
    if (els.statusDetails) {
      els.statusDetails.textContent = `Algorithm: ${header.alg || 'None'} · Segments: 3`;
    }

    // 1. Header JSON
    if (els.headerJson) {
      els.headerJson.textContent = JSON.stringify(header, null, 2);
    }

    // 2. Payload JSON
    if (els.payloadJson) {
      els.payloadJson.textContent = JSON.stringify(payload, null, 2);
    }

    // 3. Claims Inspector Table
    renderClaimsTable(payload);

    // 4. Signature Segment
    if (els.signatureBox) {
      els.signatureBox.textContent = signature || '<Empty signature segment>';
    }
    if (els.signatureAlg) {
      els.signatureAlg.textContent = header.alg ? `Header declared algorithm: ${header.alg}` : 'No algorithm declared';
    }
  }

  function renderClaimsTable(payload) {
    if (!els.claimsTableBody) return;

    const standardClaimDefs = {
      iss: 'Issuer of the token',
      sub: 'Subject / Principal ID',
      aud: 'Audience / Recipient',
      exp: 'Expiration Time',
      nbf: 'Not Before Time',
      iat: 'Issued At Time',
      jti: 'JWT Unique ID'
    };

    let tableHtml = '';
    const nowSec = Math.floor(Date.now() / 1000);

    // List of keys: standard claims first in priority order, then custom claims
    const claimOrder = ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti'];
    const allKeys = Object.keys(payload);
    const sortedKeys = [];

    // Add standard claims in ordered sequence if present
    claimOrder.forEach(k => {
      if (allKeys.includes(k)) sortedKeys.push(k);
    });

    // Add any remaining custom claims
    allKeys.forEach(k => {
      if (!sortedKeys.includes(k)) sortedKeys.push(k);
    });

    if (sortedKeys.length === 0) {
      els.claimsTableBody.innerHTML = `
        <tr>
          <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 16px;">
            Payload contains no claims.
          </td>
        </tr>
      `;
      return;
    }

    sortedKeys.forEach(key => {
      const val = payload[key];
      const desc = standardClaimDefs[key] || 'Custom Claim';
      let valHtml = '';

      if (key === 'exp') {
        const timeInfo = formatTimestamp(val);
        const expSec = Number(val);
        let badge = '';
        if (!isNaN(expSec)) {
          if (expSec < nowSec) {
            const rel = formatRelativeTime(expSec - nowSec);
            badge = `<span class="jwt-claim-badge jwt-claim-expired">Expired ${rel}</span>`;
          } else {
            const rel = formatRelativeTime(expSec - nowSec);
            badge = `<span class="jwt-claim-badge jwt-claim-active">Expires ${rel}</span>`;
          }
        }
        valHtml = `
          <div><code>${escapeHtml(val)}</code> ${badge}</div>
          <div class="jwt-claim-date">${escapeHtml(timeInfo.formatted)}</div>
        `;
      } else if (key === 'iat') {
        const timeInfo = formatTimestamp(val);
        const iatSec = Number(val);
        let badge = '';
        if (!isNaN(iatSec)) {
          const rel = formatRelativeTime(iatSec - nowSec);
          badge = `<span class="jwt-claim-badge jwt-claim-active">${rel}</span>`;
        }
        valHtml = `
          <div><code>${escapeHtml(val)}</code> ${badge}</div>
          <div class="jwt-claim-date">${escapeHtml(timeInfo.formatted)}</div>
        `;
      } else if (key === 'nbf') {
        const timeInfo = formatTimestamp(val);
        const nbfSec = Number(val);
        let badge = '';
        if (!isNaN(nbfSec)) {
          if (nbfSec > nowSec) {
            const rel = formatRelativeTime(nbfSec - nowSec);
            badge = `<span class="jwt-claim-badge jwt-claim-future">Active ${rel}</span>`;
          } else {
            badge = `<span class="jwt-claim-badge jwt-claim-active">Active</span>`;
          }
        }
        valHtml = `
          <div><code>${escapeHtml(val)}</code> ${badge}</div>
          <div class="jwt-claim-date">${escapeHtml(timeInfo.formatted)}</div>
        `;
      } else if (typeof val === 'object' && val !== null) {
        valHtml = `<pre style="margin:0; font-size:0.78rem;">${escapeHtml(JSON.stringify(val, null, 2))}</pre>`;
      } else {
        valHtml = `<span>${escapeHtml(String(val))}</span>`;
      }

      tableHtml += `
        <tr>
          <td style="width: 25%;">
            <div class="jwt-claim-key">${escapeHtml(key)}</div>
            <div class="jwt-claim-desc">${escapeHtml(desc)}</div>
          </td>
          <td>${valHtml}</td>
        </tr>
      `;
    });

    els.claimsTableBody.innerHTML = tableHtml;
  }

  function showError(msg) {
    state.status = 'error';
    state.errorDetails = msg;

    if (els.emptyState) els.emptyState.style.display = 'flex';
    if (els.decodedPanels) els.decodedPanels.style.display = 'none';

    if (els.statusBadge) {
      els.statusBadge.className = 'jwt-status-badge jwt-status-error';
      els.statusBadge.textContent = 'Malformed Token';
    }
    if (els.statusDetails) {
      els.statusDetails.textContent = 'Check syntax and segment count';
    }

    if (els.errorBanner && els.errorMessage) {
      els.errorMessage.textContent = msg;
      els.errorBanner.classList.add('active');
    }
  }

  function resetToEmpty() {
    state.rawToken = '';
    state.segments = [];
    state.decodedHeader = null;
    state.decodedPayload = null;
    state.rawSignature = '';
    state.status = 'empty';
    state.errorDetails = '';

    if (els.jwtInput) els.jwtInput.value = '';
    if (els.errorBanner) els.errorBanner.classList.remove('active');
    if (els.colorSegments) {
      els.colorSegments.style.display = 'none';
      els.colorSegments.innerHTML = '';
    }

    if (els.emptyState) els.emptyState.style.display = 'flex';
    if (els.decodedPanels) els.decodedPanels.style.display = 'none';

    if (els.statusBadge) {
      els.statusBadge.className = 'jwt-status-badge jwt-status-waiting';
      els.statusBadge.textContent = 'Waiting for Input';
    }
    if (els.statusDetails) {
      els.statusDetails.textContent = 'Paste a token to inspect';
    }
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Input change / live decoding
    if (els.jwtInput) {
      let debounceTimeout = null;
      els.jwtInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimeout);
        const val = e.target.value.trim();
        if (!val) {
          resetToEmpty();
          return;
        }
        debounceTimeout = setTimeout(() => {
          inspectToken(val);
        }, 150);
      });
    }

    // Decode / Inspect Action
    if (els.btnDecode) {
      els.btnDecode.addEventListener('click', () => {
        const val = els.jwtInput ? els.jwtInput.value.trim() : '';
        if (!val) {
          showToast('Please enter or paste a JWT token.', 'error');
          return;
        }
        inspectToken(val);
      });
    }

    // Paste Action
    if (els.btnPaste) {
      els.btnPaste.addEventListener('click', async () => {
        if (navigator.clipboard && navigator.clipboard.readText) {
          try {
            const clipText = await navigator.clipboard.readText();
            if (clipText && clipText.trim()) {
              if (els.jwtInput) els.jwtInput.value = clipText.trim();
              inspectToken(clipText.trim());
              showToast('Pasted token from clipboard.', 'success');
            } else {
              showToast('Clipboard is empty.', 'info');
            }
          } catch (err) {
            showToast('Clipboard read access was blocked or denied.', 'error');
            if (els.jwtInput) els.jwtInput.focus();
          }
        } else {
          showToast('Clipboard API unavailable in this browser.', 'info');
          if (els.jwtInput) els.jwtInput.focus();
        }
      });
    }

    // Sample Token Action
    if (els.btnSample) {
      els.btnSample.addEventListener('click', () => {
        const sample = generateSampleJWT();
        if (els.jwtInput) els.jwtInput.value = sample;
        inspectToken(sample);
        showToast('Loaded synthetic sample JWT (valid for 2 hours).', 'success');
      });
    }

    // Clear Action
    if (els.btnClear) {
      els.btnClear.addEventListener('click', () => {
        resetToEmpty();
        showToast('Workspace cleared.', 'info');
      });
    }

    // Copy Actions
    if (els.btnCopyToken) {
      els.btnCopyToken.addEventListener('click', () => {
        copyTextToClipboard(state.rawToken, 'Copied full JWT to clipboard.');
      });
    }

    if (els.btnCopyHeader) {
      els.btnCopyHeader.addEventListener('click', () => {
        if (state.decodedHeader) {
          copyTextToClipboard(JSON.stringify(state.decodedHeader, null, 2), 'Copied decoded Header JSON.');
        } else {
          showToast('No decoded header to copy.', 'error');
        }
      });
    }

    if (els.btnCopyPayload) {
      els.btnCopyPayload.addEventListener('click', () => {
        if (state.decodedPayload) {
          copyTextToClipboard(JSON.stringify(state.decodedPayload, null, 2), 'Copied decoded Payload JSON.');
        } else {
          showToast('No decoded payload to copy.', 'error');
        }
      });
    }

    if (els.btnCopySignature) {
      els.btnCopySignature.addEventListener('click', () => {
        if (state.rawSignature) {
          copyTextToClipboard(state.rawSignature, 'Copied Signature segment.');
        } else {
          showToast('No signature segment to copy.', 'error');
        }
      });
    }
  }

  // --- Auto-Initialize on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    initElements();
    bindEvents();
    resetToEmpty();
  });
})();
