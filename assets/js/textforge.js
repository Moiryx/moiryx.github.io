/**
 * TextForge - Complete Browser-Native Text Transformation Suite
 * Part of Moiryx Labs (https://moiryx.github.io)
 *
 * 100% Client-Side Processing. No external APIs or telemetry.
 */

(function () {
  'use strict';

  // --- PRESETS & SAMPLE DATA ---
  const PRESETS = [
    {
      id: 'emails',
      name: 'Deduplicate & Sort Email List',
      text: `support@moiryx.com
admin@example.org
support@moiryx.com
hello@world.com
admin@example.org
developer@moiryx.com
support@moiryx.com
alpha@beta.co.uk`
    },
    {
      id: 'dirty-lines',
      name: 'Clean Dirty Copied List (Whitespace & Blanks)',
      text: `   Item 1: Data Analytics   
   
       Item 2: Machine Learning    

Item 3: Neural Networks   
   
   Item 4: Deep Learning
       `
    },
    {
      id: 'case-demo',
      name: 'Case Conversion Sample',
      text: `api_user_profile_response
getUserAccountDetails
CUSTOMER-BILLING-ID
application.system.config.settings
database/connection/pool`
    },
    {
      id: 'numbered-code',
      name: 'Code Snippet (Add/Strip Line Numbers)',
      text: `function calculateTotal(items) {
  let sum = 0;
  for (const item of items) {
    sum += item.price * item.quantity;
  }
  return sum;
}`
    },
    {
      id: 'unicode-base64',
      name: 'Unicode & International Text',
      text: `Moiryx Labs: Fast, Private, Offline Developer Tools.
Multilingual test: नमस्ते दुनिया (Hindi), こんにちは世界 (Japanese), Привет мир (Russian), Bonjour le monde (French).
Symbols: 🚀 ⚡ 🔬 💻 & 100% Client-Side.`
    }
  ];

  const DEFAULT_SAMPLE_TEXT = `Welcome to TextForge on Moiryx Labs!
A complete browser-native suite for text cleanup, sorting, case formatting, and encoding.

Features available:
- Line Operations: Sort (A-Z, Z-A, Natural, Numeric), Deduplicate, Filter, Trim, Number lines.
- Case Converter: UPPER, lower, Title Case, camelCase, PascalCase, snake_case, kebab-case.
- Whitespace Tools: Normalize spaces, convert tabs to spaces, remove blank lines.
- Encoding: URL encode/decode, Base64 (UTF-8 safe), HTML entity escape, JSON string escaping.
- Find & Replace: Case-sensitive and regular expression matching with preview.

Select a preset or paste your text to begin!`;

  // --- APPLICATION STATE ---
  const state = {
    input: DEFAULT_SAMPLE_TEXT,
    output: '',
    history: [], // For undo
    activeTab: 'lines',
    lastAction: 'Initialized'
  };

  // --- DOM REFERENCES ---
  const elements = {};

  function cacheDOMElements() {
    // Top Stats
    elements.statChars = document.getElementById('tf-stat-chars');
    elements.statCharsNoSpace = document.getElementById('tf-stat-chars-nospace');
    elements.statWords = document.getElementById('tf-stat-words');
    elements.statLines = document.getElementById('tf-stat-lines');
    elements.statUniqueLines = document.getElementById('tf-stat-unique-lines');
    elements.statParagraphs = document.getElementById('tf-stat-paras');

    // Preset & Workflow Bar
    elements.presetSelect = document.getElementById('tf-preset-select');
    elements.btnSwap = document.getElementById('tf-btn-swap');
    elements.btnUndo = document.getElementById('tf-btn-undo');
    elements.btnReset = document.getElementById('tf-btn-reset');

    // Editors
    elements.inputEditor = document.getElementById('tf-input-editor');
    elements.outputEditor = document.getElementById('tf-output-editor');
    elements.btnSample = document.getElementById('tf-btn-sample');
    elements.btnUpload = document.getElementById('tf-btn-upload');
    elements.fileInput = document.getElementById('tf-file-input');
    elements.btnCopyInput = document.getElementById('tf-btn-copy-input');
    elements.btnClearInput = document.getElementById('tf-btn-clear-input');
    elements.btnCopyOutput = document.getElementById('tf-btn-copy-output');
    elements.btnDownloadOutput = document.getElementById('tf-btn-dl-output');
    elements.outputStatus = document.getElementById('tf-output-status');

    // Tabs
    elements.tabButtons = document.querySelectorAll('.tf-tab-btn');
    elements.tabPanes = document.querySelectorAll('.tf-tab-pane');

    // Line Operations Inputs
    elements.prefixInput = document.getElementById('tf-prefix-input');
    elements.suffixInput = document.getElementById('tf-suffix-input');
    elements.stripPrefixInput = document.getElementById('tf-strip-prefix-input');
    elements.stripSuffixInput = document.getElementById('tf-strip-suffix-input');
    elements.filterTextInput = document.getElementById('tf-filter-text-input');
    elements.joinDelimiterInput = document.getElementById('tf-join-delimiter');
    elements.splitDelimiterInput = document.getElementById('tf-split-delimiter');

    // Find & Replace Inputs
    elements.findInput = document.getElementById('tf-find-input');
    elements.replaceInput = document.getElementById('tf-replace-input');
    elements.findCaseSensitive = document.getElementById('tf-find-case');
    elements.findRegex = document.getElementById('tf-find-regex');
    elements.findMatchCount = document.getElementById('tf-find-match-count');
    elements.btnDoReplace = document.getElementById('tf-btn-do-replace');
  }

  // --- STATS CALCULATION ---
  function updateStats() {
    const text = state.input || '';
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, '').length;
    const words = (text.trim().match(/[\p{L}\p{N}_'-]+/gu) || []).length;

    const linesArr = text.length === 0 ? [] : text.split(/\r\n|\r|\n/);
    const lines = linesArr.length;
    const uniqueLines = new Set(linesArr).size;

    const paras = text.length === 0 ? 0 : text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;

    if (elements.statChars) elements.statChars.textContent = chars.toLocaleString();
    if (elements.statCharsNoSpace) elements.statCharsNoSpace.textContent = charsNoSpace.toLocaleString();
    if (elements.statWords) elements.statWords.textContent = words.toLocaleString();
    if (elements.statLines) elements.statLines.textContent = lines.toLocaleString();
    if (elements.statUniqueLines) elements.statUniqueLines.textContent = uniqueLines.toLocaleString();
    if (elements.statParagraphs) elements.statParagraphs.textContent = paras.toLocaleString();
  }

  // --- OUTPUT & HISTORY MANAGEMENT ---
  function setOutput(result, actionName) {
    state.history.push({ input: state.input, output: state.output });
    if (state.history.length > 20) state.history.shift();

    state.output = result;
    if (elements.outputEditor) elements.outputEditor.value = result;

    state.lastAction = actionName || 'Transformed';
    if (elements.outputStatus) {
      elements.outputStatus.textContent = `${state.lastAction} (${result.length.toLocaleString()} chars)`;
    }

    if (elements.btnUndo) elements.btnUndo.disabled = false;
  }

  function applyOutputToInput() {
    if (!state.output) return;
    state.input = state.output;
    if (elements.inputEditor) elements.inputEditor.value = state.output;
    updateStats();
    if (elements.outputStatus) {
      elements.outputStatus.textContent = 'Output synced back to input';
    }
  }

  // --- CASE CONVERSION ALGORITHMS ---
  /**
   * Split string into words considering camelCase, snake_case, kebab-case, punctuation
   */
  function splitIntoWords(str) {
    if (!str) return [];
    // Handle camelCase boundaries (e.g. fooBar -> foo Bar, HTMLParser -> HTML Parser)
    let s = str.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
    s = s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
    // Split on spaces, underscores, hyphens, dots, slashes, punctuation
    return s.split(/[\s_\-./\\:]+/).filter(w => w.length > 0);
  }

  const CaseConverters = {
    upper: text => text.toUpperCase(),
    lower: text => text.toLowerCase(),
    title: text => {
      return text.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    },
    sentence: text => {
      return text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase());
    },
    capitalizeWords: text => {
      return text.replace(/\b\w/g, c => c.toUpperCase());
    },
    camel: text => {
      const words = splitIntoWords(text);
      if (words.length === 0) return '';
      return words[0].toLowerCase() + words.slice(1).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
    },
    pascal: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
    },
    snake: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toLowerCase()).join('_');
    },
    screamingSnake: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toUpperCase()).join('_');
    },
    kebab: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toLowerCase()).join('-');
    },
    screamingKebab: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toUpperCase()).join('-');
    },
    dot: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toLowerCase()).join('.');
    },
    path: text => {
      const words = splitIntoWords(text);
      return words.map(w => w.toLowerCase()).join('/');
    },
    alternating: text => {
      let result = '';
      let upper = true;
      for (const char of text) {
        if (/[a-zA-Z]/.test(char)) {
          result += upper ? char.toUpperCase() : char.toLowerCase();
          upper = !upper;
        } else {
          result += char;
        }
      }
      return result;
    }
  };

  // --- LINE OPERATIONS ---
  const LineOperations = {
    sortAsc: text => text.split(/\r?\n/).sort().join('\n'),
    sortDesc: text => text.split(/\r?\n/).sort().reverse().join('\n'),
    sortCaseInsensitive: text => {
      return text.split(/\r?\n/).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())).join('\n');
    },
    sortNatural: text => {
      const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
      return text.split(/\r?\n/).sort(collator.compare).join('\n');
    },
    sortNumeric: text => {
      return text.split(/\r?\n/).sort((a, b) => {
        const numA = parseFloat(a) || 0;
        const numB = parseFloat(b) || 0;
        return numA - numB;
      }).join('\n');
    },
    reverseOrder: text => text.split(/\r?\n/).reverse().join('\n'),

    // Deduplication
    dedup: (text, caseInsensitive = false, keepLast = false) => {
      const lines = text.split(/\r?\n/);
      const seen = new Set();
      const result = [];

      const processLines = keepLast ? [...lines].reverse() : lines;

      for (const line of processLines) {
        const key = caseInsensitive ? line.toLowerCase() : line;
        if (!seen.has(key)) {
          seen.add(key);
          result.push(line);
        }
      }

      return (keepLast ? result.reverse() : result).join('\n');
    },

    // Cleanup
    removeEmptyLines: text => text.split(/\r?\n/).filter(l => l.length > 0).join('\n'),
    removeWhitespaceOnly: text => text.split(/\r?\n/).filter(l => l.trim().length > 0).join('\n'),
    trimLines: text => text.split(/\r?\n/).map(l => l.trim()).join('\n'),
    trimStart: text => text.split(/\r?\n/).map(l => l.trimStart()).join('\n'),
    trimEnd: text => text.split(/\r?\n/).map(l => l.trimEnd()).join('\n'),
    collapseBlankLines: text => text.replace(/\n\s*\n\s*\n/g, '\n\n'),
    removeConsecutiveDuplicates: text => {
      const lines = text.split(/\r?\n/);
      const res = [];
      for (let i = 0; i < lines.length; i++) {
        if (i === 0 || lines[i] !== lines[i - 1]) {
          res.push(lines[i]);
        }
      }
      return res.join('\n');
    },

    // Numbering & Prefixes
    addLineNumbers: (text, pad = true) => {
      const lines = text.split(/\r?\n/);
      const padLen = pad ? String(lines.length).length : 1;
      return lines.map((l, i) => `${String(i + 1).padStart(padLen, '0')}. ${l}`).join('\n');
    },
    stripLineNumbers: text => {
      return text.split(/\r?\n/).map(l => l.replace(/^\s*\d+[\.\)\:\-]\s*/, '')).join('\n');
    },
    addPrefix: (text, prefix) => text.split(/\r?\n/).map(l => prefix + l).join('\n'),
    addSuffix: (text, suffix) => text.split(/\r?\n/).map(l => l + suffix).join('\n'),
    stripPrefix: (text, prefix) => {
      if (!prefix) return text;
      return text.split(/\r?\n/).map(l => l.startsWith(prefix) ? l.slice(prefix.length) : l).join('\n');
    },
    stripSuffix: (text, suffix) => {
      if (!suffix) return text;
      return text.split(/\r?\n/).map(l => l.endsWith(suffix) ? l.slice(0, -suffix.length) : l).join('\n');
    },

    // Filter
    filterLines: (text, query, mode = 'contains') => {
      const lines = text.split(/\r?\n/);
      return lines.filter(line => {
        if (mode === 'contains') return line.includes(query);
        if (mode === 'not-contains') return !line.includes(query);
        if (mode === 'starts-with') return line.startsWith(query);
        if (mode === 'ends-with') return line.endsWith(query);
        return true;
      }).join('\n');
    },

    // Join & Split
    joinLines: (text, delimiter = ', ') => text.split(/\r?\n/).join(delimiter),
    splitToLines: (text, delimiter = ',') => text.split(delimiter).map(s => s.trim()).join('\n')
  };

  // --- WHITESPACE OPERATIONS ---
  const WhitespaceOperations = {
    trimEntire: text => text.trim(),
    trimEveryLine: text => text.split(/\r?\n/).map(l => l.trim()).join('\n'),
    removeAllWhitespace: text => text.replace(/\s+/g, ''),
    collapseSpaces: text => text.replace(/[ \t]+/g, ' '),
    tabsToSpaces: (text, count = 2) => text.replace(/\t/g, ' '.repeat(count)),
    spacesToTabs: (text, count = 2) => {
      const regex = new RegExp(' '.repeat(count), 'g');
      return text.replace(regex, '\t');
    },
    normalizeLineEndingsLF: text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
    normalizeLineEndingsCRLF: text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '\r\n'),
    removeBOM: text => text.replace(/^\uFEFF/, '')
  };

  // --- ENCODING & DECODING OPERATIONS ---
  const EncodingOperations = {
    urlEncode: text => encodeURIComponent(text),
    urlDecode: text => {
      try {
        return decodeURIComponent(text);
      } catch (e) {
        return `URL Decode Error: ${e.message}`;
      }
    },
    base64Encode: text => {
      try {
        // UTF-8 safe Base64 encoding via TextEncoder
        const bytes = new TextEncoder().encode(text);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
      } catch (e) {
        return `Base64 Encode Error: ${e.message}`;
      }
    },
    base64Decode: text => {
      try {
        // Clean whitespace/newlines from base64
        const clean = text.replace(/\s+/g, '');
        const binary = atob(clean);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return new TextDecoder().decode(bytes);
      } catch (e) {
        return `Invalid Base64 Input: ${e.message}`;
      }
    },
    htmlEscape: text => {
      const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
      return text.replace(/[&<>"']/g, m => map[m]);
    },
    htmlUnescape: text => {
      const doc = new DOMParser().parseFromString(text, 'text/html');
      return doc.documentElement.textContent;
    },
    jsonStringEscape: text => JSON.stringify(text).slice(1, -1),
    jsonStringUnescape: text => {
      try {
        return JSON.parse(`"${text}"`);
      } catch (e) {
        return `JSON Unescape Error: ${e.message}`;
      }
    },
    unicodeNormalizeNFC: text => text.normalize('NFC'),
    unicodeNormalizeNFD: text => text.normalize('NFD'),
    unicodeNormalizeNFKC: text => text.normalize('NFKC'),
    unicodeNormalizeNFKD: text => text.normalize('NFKD')
  };

  // --- FIND & REPLACE ---
  function executeFindAndReplace() {
    const text = state.input;
    const findStr = elements.findInput ? elements.findInput.value : '';
    const repStr = elements.replaceInput ? elements.replaceInput.value : '';
    const caseSensitive = elements.findCaseSensitive ? elements.findCaseSensitive.checked : false;
    const isRegex = elements.findRegex ? elements.findRegex.checked : false;

    if (!findStr) {
      if (elements.findMatchCount) elements.findMatchCount.textContent = '0 matches';
      return;
    }

    try {
      let regex;
      if (isRegex) {
        regex = new RegExp(findStr, caseSensitive ? 'g' : 'gi');
      } else {
        // Escape literal search string
        const escaped = findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
      }

      const matches = text.match(regex);
      const count = matches ? matches.length : 0;
      if (elements.findMatchCount) {
        elements.findMatchCount.textContent = `${count.toLocaleString()} match${count === 1 ? '' : 'es'}`;
      }

      const result = text.replace(regex, repStr);
      setOutput(result, `Replaced ${count} occurrences`);
    } catch (err) {
      if (elements.findMatchCount) {
        elements.findMatchCount.textContent = `Regex Error: ${err.message}`;
      }
    }
  }

  // --- EVENT ATTACHMENTS ---
  function setupEventListeners() {
    // Input editor change
    if (elements.inputEditor) {
      elements.inputEditor.addEventListener('input', function () {
        state.input = elements.inputEditor.value;
        updateStats();
      });
    }

    // Tabs
    elements.tabButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const tab = btn.dataset.tab;
        state.activeTab = tab;

        elements.tabButtons.forEach(b => b.classList.remove('active'));
        elements.tabPanes.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const target = document.getElementById(`tf-pane-${tab}`);
        if (target) target.classList.add('active');
      });
    });

    // Preset selector
    if (elements.presetSelect) {
      elements.presetSelect.addEventListener('change', function () {
        const val = elements.presetSelect.value;
        const p = PRESETS.find(item => item.id === val);
        if (p) {
          state.input = p.text;
          if (elements.inputEditor) elements.inputEditor.value = p.text;
          updateStats();
          setOutput('', 'Loaded preset: ' + p.name);
        }
      });
    }

    // Top Action Buttons
    if (elements.btnSample) {
      elements.btnSample.addEventListener('click', function () {
        state.input = DEFAULT_SAMPLE_TEXT;
        if (elements.inputEditor) elements.inputEditor.value = DEFAULT_SAMPLE_TEXT;
        updateStats();
        setOutput('', 'Loaded sample text');
      });
    }

    if (elements.btnClearInput) {
      elements.btnClearInput.addEventListener('click', function () {
        state.input = '';
        if (elements.inputEditor) elements.inputEditor.value = '';
        updateStats();
        setOutput('', 'Cleared');
      });
    }

    if (elements.btnCopyInput) {
      elements.btnCopyInput.addEventListener('click', function () {
        if (!state.input) return;
        navigator.clipboard.writeText(state.input).then(() => {
          const orig = elements.btnCopyInput.innerHTML;
          elements.btnCopyInput.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyInput.innerHTML = orig; }, 1800);
        });
      });
    }

    if (elements.btnCopyOutput) {
      elements.btnCopyOutput.addEventListener('click', function () {
        if (!state.output) return;
        navigator.clipboard.writeText(state.output).then(() => {
          const orig = elements.btnCopyOutput.innerHTML;
          elements.btnCopyOutput.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyOutput.innerHTML = orig; }, 1800);
        });
      });
    }

    if (elements.btnDownloadOutput) {
      elements.btnDownloadOutput.addEventListener('click', function () {
        if (!state.output) return;
        const blob = new Blob([state.output], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'textforge-transformed.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    // Swap Input & Output
    if (elements.btnSwap) {
      elements.btnSwap.addEventListener('click', function () {
        if (!state.output) return;
        const tmp = state.input;
        state.input = state.output;
        state.output = tmp;

        if (elements.inputEditor) elements.inputEditor.value = state.input;
        if (elements.outputEditor) elements.outputEditor.value = state.output;
        updateStats();
      });
    }

    // Undo button
    if (elements.btnUndo) {
      elements.btnUndo.addEventListener('click', function () {
        if (state.history.length === 0) return;
        const prev = state.history.pop();
        state.input = prev.input;
        state.output = prev.output;

        if (elements.inputEditor) elements.inputEditor.value = state.input;
        if (elements.outputEditor) elements.outputEditor.value = state.output;
        updateStats();

        if (state.history.length === 0) elements.btnUndo.disabled = true;
      });
    }

    // Upload file
    if (elements.btnUpload && elements.fileInput) {
      elements.btnUpload.addEventListener('click', function () {
        elements.fileInput.click();
      });

      elements.fileInput.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function (evt) {
          state.input = evt.target.result;
          if (elements.inputEditor) elements.inputEditor.value = state.input;
          updateStats();
          setOutput('', 'Loaded file: ' + file.name);
        };
        reader.readAsText(file);
        elements.fileInput.value = '';
      });
    }

    // Generic Action Button Handler using data-action attribute
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const act = btn.dataset.action;
      const text = state.input;

      // Case Operations
      if (CaseConverters.hasOwnProperty(act)) {
        const res = CaseConverters[act](text);
        setOutput(res, `Converted to ${btn.querySelector('.tf-action-title')?.textContent || act}`);
        return;
      }

      // Line Sort & Deduplicate
      if (act === 'sort-asc') setOutput(LineOperations.sortAsc(text), 'Sorted A → Z');
      else if (act === 'sort-desc') setOutput(LineOperations.sortDesc(text), 'Sorted Z → A');
      else if (act === 'sort-ci') setOutput(LineOperations.sortCaseInsensitive(text), 'Sorted (Case-Insensitive)');
      else if (act === 'sort-natural') setOutput(LineOperations.sortNatural(text), 'Sorted (Natural)');
      else if (act === 'sort-numeric') setOutput(LineOperations.sortNumeric(text), 'Sorted Numerically');
      else if (act === 'reverse-lines') setOutput(LineOperations.reverseOrder(text), 'Reversed Line Order');
      else if (act === 'dedup') setOutput(LineOperations.dedup(text, false, false), 'Removed Duplicate Lines');
      else if (act === 'dedup-ci') setOutput(LineOperations.dedup(text, true, false), 'Removed Duplicates (Case-Insensitive)');
      else if (act === 'dedup-last') setOutput(LineOperations.dedup(text, false, true), 'Deduplicated (Kept Last)');
      else if (act === 'remove-empty') setOutput(LineOperations.removeEmptyLines(text), 'Removed Empty Lines');
      else if (act === 'remove-whitespace-lines') setOutput(LineOperations.removeWhitespaceOnly(text), 'Removed Blank & Whitespace Lines');
      else if (act === 'trim-lines') setOutput(LineOperations.trimLines(text), 'Trimmed Every Line');
      else if (act === 'trim-start-lines') setOutput(LineOperations.trimStart(text), 'Trimmed Line Starts');
      else if (act === 'trim-end-lines') setOutput(LineOperations.trimEnd(text), 'Trimmed Line Ends');
      else if (act === 'collapse-blanks') setOutput(LineOperations.collapseBlankLines(text), 'Collapsed Consecutive Blank Lines');
      else if (act === 'remove-consecutive-dups') setOutput(LineOperations.removeConsecutiveDuplicates(text), 'Removed Consecutive Duplicates');
      else if (act === 'add-numbers') setOutput(LineOperations.addLineNumbers(text, true), 'Added Line Numbers');
      else if (act === 'strip-numbers') setOutput(LineOperations.stripLineNumbers(text), 'Stripped Line Numbers');

      // Prefix / Suffix
      else if (act === 'apply-prefix') {
        const p = elements.prefixInput ? elements.prefixInput.value : '';
        setOutput(LineOperations.addPrefix(text, p), `Added prefix "${p}"`);
      } else if (act === 'apply-suffix') {
        const s = elements.suffixInput ? elements.suffixInput.value : '';
        setOutput(LineOperations.addSuffix(text, s), `Added suffix "${s}"`);
      } else if (act === 'apply-strip-prefix') {
        const p = elements.stripPrefixInput ? elements.stripPrefixInput.value : '';
        setOutput(LineOperations.stripPrefix(text, p), `Stripped prefix "${p}"`);
      } else if (act === 'apply-strip-suffix') {
        const s = elements.stripSuffixInput ? elements.stripSuffixInput.value : '';
        setOutput(LineOperations.stripSuffix(text, s), `Stripped suffix "${s}"`);
      }

      // Filter Lines
      else if (act.startsWith('filter-')) {
        const mode = act.replace('filter-', '');
        const q = elements.filterTextInput ? elements.filterTextInput.value : '';
        setOutput(LineOperations.filterLines(text, q, mode), `Filtered lines by ${mode} "${q}"`);
      }

      // Join & Split
      else if (act === 'join-lines') {
        const delim = elements.joinDelimiterInput ? elements.joinDelimiterInput.value : ', ';
        setOutput(LineOperations.joinLines(text, delim), `Joined lines with "${delim}"`);
      } else if (act === 'split-lines') {
        const delim = elements.splitDelimiterInput ? elements.splitDelimiterInput.value : ',';
        setOutput(LineOperations.splitToLines(text, delim), `Split into lines by "${delim}"`);
      }

      // Whitespace
      else if (act === 'trim-entire') setOutput(WhitespaceOperations.trimEntire(text), 'Trimmed Entire Text');
      else if (act === 'remove-all-ws') setOutput(WhitespaceOperations.removeAllWhitespace(text), 'Removed All Whitespace');
      else if (act === 'collapse-spaces') setOutput(WhitespaceOperations.collapseSpaces(text), 'Collapsed Multiple Spaces');
      else if (act === 'tabs-to-spaces-2') setOutput(WhitespaceOperations.tabsToSpaces(text, 2), 'Converted Tabs to 2 Spaces');
      else if (act === 'tabs-to-spaces-4') setOutput(WhitespaceOperations.tabsToSpaces(text, 4), 'Converted Tabs to 4 Spaces');
      else if (act === 'spaces-to-tabs') setOutput(WhitespaceOperations.spacesToTabs(text, 2), 'Converted Spaces to Tabs');
      else if (act === 'line-endings-lf') setOutput(WhitespaceOperations.normalizeLineEndingsLF(text), 'Normalized Line Endings to LF (Unix)');
      else if (act === 'line-endings-crlf') setOutput(WhitespaceOperations.normalizeLineEndingsCRLF(text), 'Normalized Line Endings to CRLF (Windows)');
      else if (act === 'remove-bom') setOutput(WhitespaceOperations.removeBOM(text), 'Removed Byte Order Mark (BOM)');

      // Encoding
      else if (act === 'url-encode') setOutput(EncodingOperations.urlEncode(text), 'URL Encoded');
      else if (act === 'url-decode') setOutput(EncodingOperations.urlDecode(text), 'URL Decoded');
      else if (act === 'base64-encode') setOutput(EncodingOperations.base64Encode(text), 'Base64 Encoded (UTF-8)');
      else if (act === 'base64-decode') setOutput(EncodingOperations.base64Decode(text), 'Base64 Decoded');
      else if (act === 'html-escape') setOutput(EncodingOperations.htmlEscape(text), 'HTML Entities Escaped');
      else if (act === 'html-unescape') setOutput(EncodingOperations.htmlUnescape(text), 'HTML Entities Unescaped');
      else if (act === 'json-escape') setOutput(EncodingOperations.jsonStringEscape(text), 'Escaped for JSON String');
      else if (act === 'json-unescape') setOutput(EncodingOperations.jsonStringUnescape(text), 'Unescaped JSON String Content');
      else if (act === 'norm-nfc') setOutput(EncodingOperations.unicodeNormalizeNFC(text), 'Unicode Normalized (NFC)');
      else if (act === 'norm-nfd') setOutput(EncodingOperations.unicodeNormalizeNFD(text), 'Unicode Normalized (NFD)');
      else if (act === 'norm-nfkc') setOutput(EncodingOperations.unicodeNormalizeNFKC(text), 'Unicode Normalized (NFKC)');
      else if (act === 'norm-nfkd') setOutput(EncodingOperations.unicodeNormalizeNFKD(text), 'Unicode Normalized (NFKD)');
    });

    // Find and Replace execution
    if (elements.btnDoReplace) {
      elements.btnDoReplace.addEventListener('click', executeFindAndReplace);
    }
  }

  // --- INITIALIZATION ---
  function init() {
    cacheDOMElements();
    setupEventListeners();
    updateStats();

    // Default sample output
    setOutput(LineOperations.sortAsc(state.input), 'Initial Sort A → Z');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
