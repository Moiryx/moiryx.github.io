/**
 * Moiryx Labs - Shared Utilities & Helpers (shared.js)
 */

(function () {
  'use strict';

  // Global helper namespace
  window.Moyrix = window.Moyrix || {};

  /**
   * Escape HTML utility to prevent XSS
   */
  window.Moyrix.escapeHtml = function (str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  /**
   * Copy text to clipboard with simple feedback
   */
  window.Moyrix.copyToClipboard = async function (text, onSuccess, onError) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        if (typeof onSuccess === 'function') onSuccess();
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        if (typeof onSuccess === 'function') onSuccess();
      }
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      if (typeof onError === 'function') onError(err);
    }
  };

  /**
   * Debounce helper
   */
  window.Moyrix.debounce = function (fn, delay = 200) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  };
})();
