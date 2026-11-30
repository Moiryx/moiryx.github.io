/**
 * Regex Studio - Browser-Native Regular Expression Tester & Debugger
 * Part of Moiryx Labs (https://moiryx.github.io)
 *
 * 100% Client-Side Processing. No external APIs or telemetry.
 */

(function () {
  'use strict';

  // --- PRESETS LIBRARY ---
  const PRESETS = [
    {
      id: 'email',
      category: 'Common Patterns',
      name: 'Email Address',
      pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
      flags: 'g',
      desc: 'Matches common email address formats.',
      sample: 'Contact us at support@moiryx.com, dev-team@example.co.uk or user.name+tag@gmail.com for assistance.'
    },
    {
      id: 'url',
      category: 'Common Patterns',
      name: 'HTTP / HTTPS URL',
      pattern: 'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)',
      flags: 'gi',
      desc: 'Matches standard web URLs with protocol, domain, and optional path/query.',
      sample: 'Explore tools at https://moiryx.github.io/tools/ or documentation at http://example.org:8080/path?query=val#section.'
    },
    {
      id: 'ipv4',
      category: 'Common Patterns',
      name: 'IPv4 Address',
      pattern: '\\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\b',
      flags: 'g',
      desc: 'Matches valid IPv4 addresses ranging from 0.0.0.0 to 255.255.255.255.',
      sample: 'DNS servers: 8.8.8.8, 1.1.1.1, gateway: 192.168.1.1, invalid IP: 999.12.34.5.'
    },
    {
      id: 'phone-in',
      category: 'Common Patterns',
      name: 'Indian Phone Number (+91)',
      pattern: '(?:\\+91[\\-\\s]?)?[6-9]\\d{9}',
      flags: 'g',
      desc: 'Matches standard 10-digit Indian mobile numbers starting with 6-9, with optional +91 prefix.',
      sample: 'Reach out on +91 9876543210, 9123456789 or local desk +91-8012345678.'
    },
    {
      id: 'pincode-in',
      category: 'Common Patterns',
      name: 'Indian PIN Code',
      pattern: '\\b[1-9][0-9]{2}\\s?[0-9]{3}\\b',
      flags: 'g',
      desc: 'Matches 6-digit Indian Postal Index Numbers (PIN codes).',
      sample: 'Office locations: Bengaluru 560001, Hyderabad 500 081, New Delhi 110001.'
    },
    {
      id: 'uuid',
      category: 'Common Patterns',
      name: 'UUID / GUID',
      pattern: '\\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\\b',
      flags: 'g',
      desc: 'Matches standard RFC-4122 canonical UUIDs (v1 through v5).',
      sample: 'Session: 18180b08-897c-48e8-99a9-85b898009832, User: c9b2f480-1a2b-4c5d-8e6f-7a8b9c0d1e2f.'
    },
    {
      id: 'date-iso',
      category: 'Common Patterns',
      name: 'ISO Date (YYYY-MM-DD)',
      pattern: '\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b',
      flags: 'g',
      desc: 'Matches ISO-8601 calendar date formats (YYYY-MM-DD).',
      sample: 'Sprint started on 2026-11-01 and scheduled release is 2026-11-30. Invalid: 2026-13-45.'
    },
    {
      id: 'hex-color',
      category: 'Common Patterns',
      name: 'Hex Color Code',
      pattern: '#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b',
      flags: 'g',
      desc: 'Matches 3, 4, 6, or 8-digit CSS hexadecimal color codes.',
      sample: 'Theme palette: #090a0f (bg), #141722 (surface), #8b80f9 (primary), #fff (white).'
    },
    {
      id: 'markdown-link',
      category: 'Developer Utilities',
      name: 'Markdown Link Extractor',
      pattern: '\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s\\)]+)\\)',
      flags: 'g',
      desc: 'Captures link text in Group 1 and URL in Group 2.',
      sample: 'Check out [Moiryx Labs](https://moiryx.github.io) and [GitHub Repo](https://github.com/Moiryx/moiryx.github.io).'
    },
    {
      id: 'html-tags',
      category: 'Developer Utilities',
      name: 'HTML Tag & Attributes',
      pattern: '<\\/?([a-zA-Z][a-zA-Z0-9]*)\\b([^>]*)>',
      flags: 'g',
      desc: 'Extracts opening/closing HTML tags, capturing tag name in Group 1 and attributes in Group 2.',
      sample: '<div class="container" id="main"><h1 style="color:red">Title</h1><p>Paragraph</p></div>'
    },
    {
      id: 'log-timestamp',
      category: 'Developer Utilities',
      name: 'Server Log Timestamp',
      pattern: '\\[(\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?Z?)\\]\\s+(ERROR|WARN|INFO|DEBUG)',
      flags: 'g',
      desc: 'Parses ISO log timestamps (Group 1) and severity levels (Group 2).',
      sample: '[2026-11-30T17:43:27Z] INFO Server initialized on port 8088\n[2026-11-30T17:45:12Z] ERROR Connection timeout on socket 4'
    },
    {
      id: 'duplicate-words',
      category: 'Developer Utilities',
      name: 'Repeated Words Detection',
      pattern: '\\b([a-zA-Z]+)\\s+\\1\\b',
      flags: 'gi',
      desc: 'Finds accidental repeated words like "the the" using backreference \\1.',
      sample: 'This is the the first test case and and we we should find all duplicates.'
    }
  ];

  const DEFAULT_SAMPLE_TEXT = `Welcome to Regex Studio on Moiryx Labs!
Test, debug, and visualize regular expressions client-side with real-time feedback.

Sample Data:
- Email: support@moiryx.com, engineering@subdomain.example.org
- Web: https://moiryx.github.io/tools/regex-studio/
- API Server: 192.168.1.100:8080 (IPv4)
- Timestamp: [2026-11-30T18:00:00Z] Status: 200 OK
- UUID: 18180b08-897c-48e8-99a9-85b898009832
- Phone: +91 9876543210
- Colors: #8b80f9, #10b981, #ef4444

Try selecting a preset from the dropdown above or enter custom patterns!`;

  // --- STATE ---
  const state = {
    pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
    flags: {
      g: true,
      i: false,
      m: false,
      s: false,
      u: false,
      y: false
    },
    testText: DEFAULT_SAMPLE_TEXT,
    compiledRegex: null,
    regexError: null,
    matches: [],
    currentMatchIndex: 0,
    activeTab: 'details',
    replaceText: '[$&]',
    replaceResult: '',
    splitResult: []
  };

  // --- DOM REFERENCES ---
  const elements = {};

  function cacheDOMElements() {
    // Inputs & Flags
    elements.patternInput = document.getElementById('rs-pattern-input');
    elements.regexBar = document.getElementById('rs-regex-bar');
    elements.presetSelect = document.getElementById('rs-preset-select');
    elements.flagButtons = document.querySelectorAll('.rs-flag-btn');
    elements.regexStatusBadge = document.getElementById('rs-regex-status');
    elements.errorContainer = document.getElementById('rs-error-container');
    elements.errorMsg = document.getElementById('rs-error-msg');
    elements.btnCopyRegex = document.getElementById('rs-btn-copy-regex');
    elements.btnCopyLiterals = document.getElementById('rs-btn-copy-literals');

    // Summary & Navigator
    elements.statMatchCount = document.getElementById('rs-stat-matches');
    elements.statGroupCount = document.getElementById('rs-stat-groups');
    elements.statExecutionTime = document.getElementById('rs-stat-time');
    elements.navCurrentIdx = document.getElementById('rs-nav-idx');
    elements.btnNavPrev = document.getElementById('rs-nav-prev');
    elements.btnNavNext = document.getElementById('rs-nav-next');

    // Test Text Editor & Highlight
    elements.testEditor = document.getElementById('rs-test-editor');
    elements.highlightStream = document.getElementById('rs-highlight-stream');
    elements.btnSampleText = document.getElementById('rs-btn-sample');
    elements.btnClearText = document.getElementById('rs-btn-clear');
    elements.btnCopyText = document.getElementById('rs-btn-copy-text');
    elements.fileInput = document.getElementById('rs-file-input');
    elements.btnUploadText = document.getElementById('rs-btn-upload');

    // Text Stats
    elements.statChars = document.getElementById('rs-txt-chars');
    elements.statWords = document.getElementById('rs-txt-words');
    elements.statLines = document.getElementById('rs-txt-lines');

    // Tabs
    elements.tabButtons = document.querySelectorAll('.rs-tab-btn');
    elements.tabPanes = document.querySelectorAll('.rs-tab-pane');

    // Tab 1: Match Details
    elements.detailsList = document.getElementById('rs-details-list');

    // Tab 2: Explanation
    elements.explainList = document.getElementById('rs-explain-list');

    // Tab 3: Replacement
    elements.replaceInput = document.getElementById('rs-replace-input');
    elements.replaceOutput = document.getElementById('rs-replace-output');
    elements.btnCopyReplace = document.getElementById('rs-btn-copy-replace');
    elements.btnDownloadReplace = document.getElementById('rs-btn-dl-replace');

    // Tab 4: Split & Utilities
    elements.splitOutput = document.getElementById('rs-split-output');
    elements.splitCount = document.getElementById('rs-split-count');
    elements.btnExtractMatches = document.getElementById('rs-btn-extract-matches');
    elements.extractOutput = document.getElementById('rs-extract-output');
  }

  // --- REGEX COMPILATION & EXECUTION ---

  function getFlagString() {
    let flags = '';
    if (state.flags.g) flags += 'g';
    if (state.flags.i) flags += 'i';
    if (state.flags.m) flags += 'm';
    if (state.flags.s) flags += 's';
    if (state.flags.u) flags += 'u';
    if (state.flags.y) flags += 'y';
    return flags;
  }

  function compileRegex() {
    const pattern = state.pattern;
    const flags = getFlagString();

    state.regexError = null;

    if (!pattern || pattern.length === 0) {
      state.compiledRegex = null;
      renderRegexStatus();
      return;
    }

    try {
      state.compiledRegex = new RegExp(pattern, flags);
    } catch (err) {
      state.compiledRegex = null;
      state.regexError = err.message || 'Invalid Regular Expression';
    }

    renderRegexStatus();
  }

  function renderRegexStatus() {
    if (!elements.regexStatusBadge) return;

    if (state.regexError) {
      elements.regexStatusBadge.textContent = 'Invalid Pattern';
      elements.regexStatusBadge.className = 'rs-badge rs-badge-invalid';
      if (elements.regexBar) elements.regexBar.classList.add('has-error');
      if (elements.errorContainer) elements.errorContainer.hidden = false;
      if (elements.errorMsg) elements.errorMsg.textContent = state.regexError;
    } else if (!state.pattern) {
      elements.regexStatusBadge.textContent = 'Empty Pattern';
      elements.regexStatusBadge.className = 'rs-badge rs-badge-neutral';
      if (elements.regexBar) elements.regexBar.classList.remove('has-error');
      if (elements.errorContainer) elements.errorContainer.hidden = true;
    } else {
      elements.regexStatusBadge.textContent = 'Valid Pattern (JS ECMAScript)';
      elements.regexStatusBadge.className = 'rs-badge rs-badge-valid';
      if (elements.regexBar) elements.regexBar.classList.remove('has-error');
      if (elements.errorContainer) elements.errorContainer.hidden = true;
    }
  }

  /**
   * Execute matching safely against test text
   */
  function executeMatching() {
    const text = state.testText;
    state.matches = [];

    updateTextMetrics();

    if (!state.compiledRegex || !text || text.length === 0) {
      renderSummary();
      renderHighlights();
      renderMatchDetails();
      updateReplacementPreview();
      updateSplitPreview();
      return;
    }

    const startTime = performance.now();
    const regex = state.compiledRegex;
    const isGlobal = regex.global;

    let match;
    let guard = 0;
    const maxMatches = 5000; // Safeguard against excessive execution or freezing

    try {
      if (isGlobal) {
        regex.lastIndex = 0;
        while ((match = regex.exec(text)) !== null && guard < maxMatches) {
          guard++;

          const matchObj = extractMatchObject(match, state.matches.length);
          state.matches.push(matchObj);

          // Safe progression for zero-length matches to prevent infinite loops
          if (match.index === regex.lastIndex) {
            regex.lastIndex++;
          }
        }
      } else {
        match = regex.exec(text);
        if (match) {
          state.matches.push(extractMatchObject(match, 0));
        }
      }
    } catch (err) {
      console.error('Regex Execution Error:', err);
    }

    const elapsed = (performance.now() - startTime).toFixed(1);
    if (elements.statExecutionTime) {
      elements.statExecutionTime.textContent = `${elapsed}ms`;
    }

    // Keep current match index in valid range
    if (state.currentMatchIndex >= state.matches.length) {
      state.currentMatchIndex = Math.max(0, state.matches.length - 1);
    }

    renderSummary();
    renderHighlights();
    renderMatchDetails();
    updateReplacementPreview();
    updateSplitPreview();
  }

  function extractMatchObject(match, index) {
    const fullText = match[0];
    const startIndex = match.index;
    const endIndex = startIndex + fullText.length;

    // Capture groups
    const groups = [];
    for (let i = 1; i < match.length; i++) {
      groups.push({
        index: i,
        name: null,
        value: match[i] !== undefined ? match[i] : null
      });
    }

    // Named capture groups
    const namedGroups = match.groups ? Object.assign({}, match.groups) : null;

    return {
      index,
      text: fullText,
      start: startIndex,
      end: endIndex,
      length: fullText.length,
      groups,
      namedGroups
    };
  }

  // --- UI RENDERING ---

  function updateTextMetrics() {
    const text = state.testText || '';
    const chars = text.length;
    const words = (text.trim().match(/[\p{L}\p{N}_'-]+/gu) || []).length;
    const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;

    if (elements.statChars) elements.statChars.textContent = `${chars.toLocaleString()} chars`;
    if (elements.statWords) elements.statWords.textContent = `${words.toLocaleString()} words`;
    if (elements.statLines) elements.statLines.textContent = `${lines.toLocaleString()} lines`;
  }

  function renderSummary() {
    const count = state.matches.length;
    if (elements.statMatchCount) {
      elements.statMatchCount.textContent = count.toLocaleString();
    }

    let totalGroups = 0;
    if (state.matches.length > 0) {
      totalGroups = state.matches[0].groups.length;
      if (state.matches[0].namedGroups) {
        totalGroups += Object.keys(state.matches[0].namedGroups).length;
      }
    }
    if (elements.statGroupCount) {
      elements.statGroupCount.textContent = totalGroups.toString();
    }

    if (elements.navCurrentIdx) {
      if (count === 0) {
        elements.navCurrentIdx.textContent = '0 / 0';
      } else {
        elements.navCurrentIdx.textContent = `${state.currentMatchIndex + 1} / ${count}`;
      }
    }

    if (elements.btnNavPrev) elements.btnNavPrev.disabled = count <= 1;
    if (elements.btnNavNext) elements.btnNavNext.disabled = count <= 1;
  }

  /**
   * Render HTML stream highlighting matches safely without breaking linebreaks or spacing
   */
  function renderHighlights() {
    if (!elements.highlightStream) return;

    const text = state.testText;
    if (!text || text.length === 0) {
      elements.highlightStream.innerHTML = '<div class="rs-empty-state"><p class="rs-empty-hint">Type or paste test string on the left to inspect matched segments.</p></div>';
      return;
    }

    if (!state.compiledRegex || state.matches.length === 0) {
      // Just escape and display plain text
      elements.highlightStream.textContent = text;
      return;
    }

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    for (let i = 0; i < state.matches.length; i++) {
      const m = state.matches[i];

      // Add preceding non-matching text chunk
      if (m.start > lastIndex) {
        const nonMatchText = text.substring(lastIndex, m.start);
        fragment.appendChild(document.createTextNode(nonMatchText));
      }

      // Handle zero-length match
      if (m.length === 0) {
        const zeroSpan = document.createElement('span');
        zeroSpan.className = 'rs-zero-match';
        if (i === state.currentMatchIndex) zeroSpan.classList.add('current');
        zeroSpan.dataset.matchIdx = i;
        zeroSpan.title = `Zero-length Match #${i + 1} at position ${m.start}`;
        fragment.appendChild(zeroSpan);
      } else {
        // Matched text chunk
        const matchSpan = document.createElement('span');
        matchSpan.className = `rs-match-chunk rs-m-${i % 6}`;
        if (i === state.currentMatchIndex) {
          matchSpan.classList.add('current');
        }
        matchSpan.dataset.matchIdx = i;
        matchSpan.textContent = m.text;
        matchSpan.title = `Match #${i + 1} [${m.start} - ${m.end}] (${m.length} chars)`;
        fragment.appendChild(matchSpan);
      }

      lastIndex = m.end;
    }

    // Remaining tail
    if (lastIndex < text.length) {
      fragment.appendChild(document.createTextNode(text.substring(lastIndex)));
    }

    elements.highlightStream.innerHTML = '';
    elements.highlightStream.appendChild(fragment);
  }

  /**
   * Render individual match items with capture groups in Tab 1
   */
  function renderMatchDetails() {
    if (!elements.detailsList) return;

    if (state.matches.length === 0) {
      elements.detailsList.innerHTML = '<div class="rs-empty-state"><p class="rs-empty-hint">No matches found in the current test string.</p></div>';
      return;
    }

    const fragment = document.createDocumentFragment();

    state.matches.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'rs-match-row';
      if (idx === state.currentMatchIndex) row.classList.add('active');
      row.dataset.matchIdx = idx;

      const header = document.createElement('div');
      header.className = 'rs-match-row-header';

      const badge = document.createElement('span');
      badge.className = 'rs-match-idx-badge';
      badge.textContent = `Match #${idx + 1}`;

      const pos = document.createElement('span');
      pos.className = 'rs-match-indices';
      pos.textContent = `Range: ${m.start}–${m.end} (${m.length} chars)`;

      header.appendChild(badge);
      header.appendChild(pos);
      row.appendChild(header);

      const content = document.createElement('div');
      content.className = 'rs-match-content';
      content.textContent = m.text.length === 0 ? '<Zero-Length Match>' : m.text;
      row.appendChild(content);

      // Groups container
      const hasGroups = m.groups.length > 0 || (m.namedGroups && Object.keys(m.namedGroups).length > 0);
      if (hasGroups) {
        const groupsBox = document.createElement('div');
        groupsBox.className = 'rs-groups-container';

        const gTitle = document.createElement('div');
        gTitle.className = 'rs-groups-title';
        gTitle.textContent = 'Capture Groups';
        groupsBox.appendChild(gTitle);

        // Numbered groups
        m.groups.forEach(g => {
          const gItem = document.createElement('div');
          gItem.className = 'rs-group-item';

          const gName = document.createElement('span');
          gName.className = 'rs-group-name';
          gName.textContent = `Group ${g.index}:`;

          const gVal = document.createElement('span');
          gVal.className = 'rs-group-val';
          if (g.value === null) {
            gVal.textContent = '<unmatched>';
            gVal.className += ' rs-group-empty';
          } else if (g.value === '') {
            gVal.textContent = '<empty>';
            gVal.className += ' rs-group-empty';
          } else {
            gVal.textContent = g.value;
          }

          gItem.appendChild(gName);
          gItem.appendChild(gVal);
          groupsBox.appendChild(gItem);
        });

        // Named groups
        if (m.namedGroups) {
          for (const [name, val] of Object.entries(m.namedGroups)) {
            const gItem = document.createElement('div');
            gItem.className = 'rs-group-item';

            const gName = document.createElement('span');
            gName.className = 'rs-group-name';
            gName.textContent = `<${name}>:`;

            const gVal = document.createElement('span');
            gVal.className = 'rs-group-val';
            if (val === undefined || val === null) {
              gVal.textContent = '<unmatched>';
              gVal.className += ' rs-group-empty';
            } else if (val === '') {
              gVal.textContent = '<empty>';
              gVal.className += ' rs-group-empty';
            } else {
              gVal.textContent = val;
            }

            gItem.appendChild(gName);
            gItem.appendChild(gVal);
            groupsBox.appendChild(gItem);
          }
        }

        row.appendChild(groupsBox);
      }

      fragment.appendChild(row);
    });

    elements.detailsList.innerHTML = '';
    elements.detailsList.appendChild(fragment);
  }

  /**
   * Explanation tokenizer for common regex syntax components
   */
  function explainPattern(pattern) {
    if (!pattern || pattern.length === 0) {
      return [{ piece: '', type: 'Empty', desc: 'No pattern provided.' }];
    }

    const tokens = [];
    let i = 0;

    while (i < pattern.length) {
      const ch = pattern[i];

      // Escape sequences
      if (ch === '\\' && i + 1 < pattern.length) {
        const next = pattern[i + 1];
        const seq = '\\' + next;
        i += 2;

        if (next === 'd') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches any ASCII digit [0-9].' });
        else if (next === 'D') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches any non-digit character.' });
        else if (next === 'w') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches word character (alphanumeric plus underscore).' });
        else if (next === 'W') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches any non-word character.' });
        else if (next === 's') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches whitespace character (space, tab, newline).' });
        else if (next === 'S') tokens.push({ piece: seq, type: 'Character Class', desc: 'Matches any non-whitespace character.' });
        else if (next === 'b') tokens.push({ piece: seq, type: 'Anchor', desc: 'Word boundary (start or end of word).' });
        else if (next === 'B') tokens.push({ piece: seq, type: 'Anchor', desc: 'Non-word boundary.' });
        else if (/[1-9]/.test(next)) tokens.push({ piece: seq, type: 'Backreference', desc: `Backreference to captured group #${next}.` });
        else tokens.push({ piece: seq, type: 'Escaped Character', desc: `Literal character "${next}".` });
        continue;
      }

      // Anchors
      if (ch === '^') {
        tokens.push({ piece: '^', type: 'Anchor', desc: 'Asserts position at start of line (or string without multiline flag).' });
        i++;
        continue;
      }
      if (ch === '$') {
        tokens.push({ piece: '$', type: 'Anchor', desc: 'Asserts position at end of line (or string without multiline flag).' });
        i++;
        continue;
      }
      if (ch === '.') {
        tokens.push({ piece: '.', type: 'Wildcard', desc: 'Matches any character except line breaks (or including line breaks with "s" dotAll flag).' });
        i++;
        continue;
      }

      // Alternation
      if (ch === '|') {
        tokens.push({ piece: '|', type: 'Alternation', desc: 'Acts like a boolean OR; matches either the expression before or after the pipe.' });
        i++;
        continue;
      }

      // Quantifiers
      if (ch === '+' || ch === '*' || ch === '?') {
        let q = ch;
        let isLazy = false;
        if (i + 1 < pattern.length && pattern[i + 1] === '?') {
          q += '?';
          isLazy = true;
          i += 2;
        } else {
          i++;
        }

        let desc = '';
        if (ch === '+') desc = 'Matches 1 or more times';
        else if (ch === '*') desc = 'Matches 0 or more times';
        else if (ch === '?') desc = 'Matches 0 or 1 time (optional)';

        if (isLazy) desc += ' (lazy: matches as few characters as possible).';
        else desc += ' (greedy: matches as many characters as possible).';

        tokens.push({ piece: q, type: 'Quantifier', desc });
        continue;
      }

      // Range Quantifier {n,m}
      if (ch === '{') {
        const close = pattern.indexOf('}', i);
        if (close !== -1) {
          const slice = pattern.substring(i, close + 1);
          tokens.push({ piece: slice, type: 'Quantifier Range', desc: `Repeats previous token ${slice.replace(/[{}]/g, '')} times.` });
          i = close + 1;
          continue;
        }
      }

      // Character Class [a-z]
      if (ch === '[') {
        let close = i + 1;
        while (close < pattern.length && pattern[close] !== ']') {
          if (pattern[close] === '\\') close += 2;
          else close++;
        }
        if (close < pattern.length && pattern[close] === ']') {
          const slice = pattern.substring(i, close + 1);
          const isNeg = slice.startsWith('[^');
          tokens.push({
            piece: slice,
            type: 'Character Class',
            desc: isNeg ? `Matches any character NOT present in the set: ${slice.slice(2, -1)}` : `Matches any single character present in the set: ${slice.slice(1, -1)}`
          });
          i = close + 1;
          continue;
        }
      }

      // Groups (...)
      if (ch === '(') {
        if (pattern.startsWith('(?:', i)) {
          tokens.push({ piece: '(?:...)', type: 'Non-Capturing Group', desc: 'Groups multiple tokens together without creating a capture group.' });
          i += 3;
          continue;
        } else if (pattern.startsWith('(?=', i)) {
          tokens.push({ piece: '(?=...)', type: 'Positive Lookahead', desc: 'Asserts that the contained expression matches immediately following the current position without consuming characters.' });
          i += 3;
          continue;
        } else if (pattern.startsWith('(?!', i)) {
          tokens.push({ piece: '(?!...)', type: 'Negative Lookahead', desc: 'Asserts that the contained expression does NOT match following the current position.' });
          i += 3;
          continue;
        } else if (pattern.startsWith('(?<=', i)) {
          tokens.push({ piece: '(?<=...)', type: 'Positive Lookbehind', desc: 'Asserts that the contained expression matches immediately preceding the current position.' });
          i += 4;
          continue;
        } else if (pattern.startsWith('(?<!', i)) {
          tokens.push({ piece: '(?<!...)', type: 'Negative Lookbehind', desc: 'Asserts that the contained expression does NOT match preceding the current position.' });
          i += 4;
          continue;
        } else if (pattern.startsWith('(?<', i)) {
          const endName = pattern.indexOf('>', i + 3);
          if (endName !== -1) {
            const groupName = pattern.substring(i + 3, endName);
            tokens.push({ piece: `(?<${groupName}>...)`, type: 'Named Capturing Group', desc: `Captures matched subpattern under group identifier "${groupName}".` });
            i = endName + 1;
            continue;
          }
        }

        tokens.push({ piece: '(', type: 'Capturing Group (Open)', desc: 'Begins a numbered capturing group.' });
        i++;
        continue;
      }

      if (ch === ')') {
        tokens.push({ piece: ')', type: 'Capturing Group (Close)', desc: 'Ends a group.' });
        i++;
        continue;
      }

      // Literals (consolidate consecutive alphanumeric characters)
      let lit = ch;
      i++;
      while (i < pattern.length && /[a-zA-Z0-9_\-\s]/.test(pattern[i])) {
        lit += pattern[i];
        i++;
      }
      tokens.push({ piece: lit, type: 'Literal Text', desc: `Matches the literal string "${lit}" exactly.` });
    }

    return tokens;
  }

  function renderExplanation() {
    if (!elements.explainList) return;

    const tokens = explainPattern(state.pattern);
    const fragment = document.createDocumentFragment();

    tokens.forEach(tok => {
      const row = document.createElement('div');
      row.className = 'rs-token-row';

      const piece = document.createElement('div');
      piece.className = 'rs-token-piece';
      piece.textContent = tok.piece;

      const info = document.createElement('div');
      info.className = 'rs-token-info';

      const type = document.createElement('div');
      type.className = 'rs-token-type';
      type.textContent = tok.type;

      const desc = document.createElement('div');
      desc.className = 'rs-token-desc';
      desc.textContent = tok.desc;

      info.appendChild(type);
      info.appendChild(desc);

      row.appendChild(piece);
      row.appendChild(info);

      fragment.appendChild(row);
    });

    elements.explainList.innerHTML = '';
    elements.explainList.appendChild(fragment);
  }

  // --- REPLACEMENT TESTER ---

  function updateReplacementPreview() {
    if (!elements.replaceOutput) return;

    if (!state.compiledRegex || !state.testText) {
      elements.replaceOutput.textContent = state.testText || '';
      return;
    }

    const replacement = elements.replaceInput ? elements.replaceInput.value : state.replaceText;

    try {
      // JavaScript standard string.replace(regex, replacement)
      const result = state.testText.replace(state.compiledRegex, replacement);
      state.replaceResult = result;
      elements.replaceOutput.textContent = result;
    } catch (err) {
      elements.replaceOutput.textContent = `Replacement Error: ${err.message}`;
    }
  }

  // --- SPLIT TESTER ---

  function updateSplitPreview() {
    if (!elements.splitOutput) return;

    if (!state.compiledRegex || !state.testText) {
      elements.splitOutput.innerHTML = '<div class="rs-empty-state"><p class="rs-empty-hint">Enter regex and test string to view split results.</p></div>';
      if (elements.splitCount) elements.splitCount.textContent = '0 items';
      return;
    }

    try {
      const parts = state.testText.split(state.compiledRegex);
      state.splitResult = parts;

      if (elements.splitCount) elements.splitCount.textContent = `${parts.length} item${parts.length === 1 ? '' : 's'}`;

      const fragment = document.createDocumentFragment();
      parts.forEach((p, idx) => {
        const item = document.createElement('div');
        item.className = 'rs-split-item';

        const idxSpan = document.createElement('span');
        idxSpan.className = 'rs-split-idx';
        idxSpan.textContent = `[${idx}]`;

        const valSpan = document.createElement('span');
        valSpan.textContent = p === '' ? '<empty string>' : p;
        if (p === '') valSpan.style.color = 'var(--text-muted)';

        item.appendChild(idxSpan);
        item.appendChild(valSpan);
        fragment.appendChild(item);
      });

      elements.splitOutput.innerHTML = '';
      elements.splitOutput.appendChild(fragment);
    } catch (err) {
      elements.splitOutput.textContent = `Split Error: ${err.message}`;
    }
  }

  // --- NAVIGATION & SCROLLING ---

  function navigateMatch(direction) {
    if (state.matches.length === 0) return;

    if (direction === 'next') {
      state.currentMatchIndex = (state.currentMatchIndex + 1) % state.matches.length;
    } else if (direction === 'prev') {
      state.currentMatchIndex = (state.currentMatchIndex - 1 + state.matches.length) % state.matches.length;
    }

    renderSummary();
    renderHighlights();
    renderMatchDetails();

    // Scroll active match into view in the highlight stream
    const activeSpan = elements.highlightStream.querySelector(`.rs-match-chunk[data-match-idx="${state.currentMatchIndex}"]`);
    if (activeSpan) {
      activeSpan.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // Scroll active match row into view in the details list
    const activeRow = elements.detailsList.querySelector(`.rs-match-row[data-match-idx="${state.currentMatchIndex}"]`);
    if (activeRow) {
      activeRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // --- EVENT HANDLERS ---

  function setupEventListeners() {
    // Pattern input
    if (elements.patternInput) {
      elements.patternInput.addEventListener('input', function () {
        state.pattern = elements.patternInput.value;
        compileRegex();
        executeMatching();
        renderExplanation();
      });
    }

    // Flags toggling
    elements.flagButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const flag = btn.dataset.flag;
        if (state.flags.hasOwnProperty(flag)) {
          state.flags[flag] = !state.flags[flag];
          btn.classList.toggle('active', state.flags[flag]);
          compileRegex();
          executeMatching();
        }
      });
    });

    // Preset selector
    if (elements.presetSelect) {
      elements.presetSelect.addEventListener('change', function () {
        const val = elements.presetSelect.value;
        const preset = PRESETS.find(p => p.id === val);
        if (preset) {
          state.pattern = preset.pattern;
          if (elements.patternInput) elements.patternInput.value = preset.pattern;

          // Update flags
          ['g', 'i', 'm', 's', 'u', 'y'].forEach(f => {
            state.flags[f] = preset.flags.includes(f);
            const btn = document.querySelector(`.rs-flag-btn[data-flag="${f}"]`);
            if (btn) btn.classList.toggle('active', state.flags[f]);
          });

          // Update test text
          if (preset.sample) {
            state.testText = preset.sample;
            if (elements.testEditor) elements.testEditor.value = preset.sample;
          }

          compileRegex();
          executeMatching();
          renderExplanation();
        }
      });
    }

    // Test text editor input
    if (elements.testEditor) {
      elements.testEditor.addEventListener('input', function () {
        state.testText = elements.testEditor.value;
        executeMatching();
      });
    }

    // Sample text button
    if (elements.btnSampleText) {
      elements.btnSampleText.addEventListener('click', function () {
        state.testText = DEFAULT_SAMPLE_TEXT;
        if (elements.testEditor) elements.testEditor.value = DEFAULT_SAMPLE_TEXT;
        executeMatching();
      });
    }

    // Clear text button
    if (elements.btnClearText) {
      elements.btnClearText.addEventListener('click', function () {
        state.testText = '';
        if (elements.testEditor) elements.testEditor.value = '';
        executeMatching();
      });
    }

    // Copy text button
    if (elements.btnCopyText) {
      elements.btnCopyText.addEventListener('click', function () {
        if (!state.testText) return;
        navigator.clipboard.writeText(state.testText).then(() => {
          const original = elements.btnCopyText.innerHTML;
          elements.btnCopyText.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyText.innerHTML = original; }, 1800);
        });
      });
    }

    // Upload text file
    if (elements.btnUploadText && elements.fileInput) {
      elements.btnUploadText.addEventListener('click', function () {
        elements.fileInput.click();
      });

      elements.fileInput.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function (evt) {
          state.testText = evt.target.result;
          if (elements.testEditor) elements.testEditor.value = state.testText;
          executeMatching();
        };
        reader.readAsText(file);
        elements.fileInput.value = '';
      });
    }

    // Match navigation
    if (elements.btnNavPrev) {
      elements.btnNavPrev.addEventListener('click', () => navigateMatch('prev'));
    }
    if (elements.btnNavNext) {
      elements.btnNavNext.addEventListener('click', () => navigateMatch('next'));
    }

    // Clicking highlight match chunk in preview
    if (elements.highlightStream) {
      elements.highlightStream.addEventListener('click', function (e) {
        const chunk = e.target.closest('.rs-match-chunk, .rs-zero-match');
        if (chunk && chunk.dataset.matchIdx) {
          state.currentMatchIndex = parseInt(chunk.dataset.matchIdx, 10);
          renderSummary();
          renderHighlights();
          renderMatchDetails();
        }
      });
    }

    // Tabs switching
    elements.tabButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const tabKey = btn.dataset.tab;
        state.activeTab = tabKey;

        elements.tabButtons.forEach(b => b.classList.remove('active'));
        elements.tabPanes.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const target = document.getElementById(`rs-pane-${tabKey}`);
        if (target) target.classList.add('active');
      });
    });

    // Replacement input
    if (elements.replaceInput) {
      elements.replaceInput.addEventListener('input', function () {
        state.replaceText = elements.replaceInput.value;
        updateReplacementPreview();
      });
    }

    // Copy replacement output
    if (elements.btnCopyReplace) {
      elements.btnCopyReplace.addEventListener('click', function () {
        if (!state.replaceResult) return;
        navigator.clipboard.writeText(state.replaceResult).then(() => {
          const original = elements.btnCopyReplace.innerHTML;
          elements.btnCopyReplace.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyReplace.innerHTML = original; }, 1800);
        });
      });
    }

    // Download replacement output
    if (elements.btnDownloadReplace) {
      elements.btnDownloadReplace.addEventListener('click', function () {
        if (!state.replaceResult) return;
        const blob = new Blob([state.replaceResult], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'regex-replacement-result.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    // Copy regex pattern buttons
    if (elements.btnCopyRegex) {
      elements.btnCopyRegex.addEventListener('click', function () {
        navigator.clipboard.writeText(state.pattern).then(() => {
          const original = elements.btnCopyRegex.innerHTML;
          elements.btnCopyRegex.innerHTML = '<span>✓ Copied Pattern</span>';
          setTimeout(() => { elements.btnCopyRegex.innerHTML = original; }, 1800);
        });
      });
    }

    if (elements.btnCopyLiterals) {
      elements.btnCopyLiterals.addEventListener('click', function () {
        const literal = `/${state.pattern}/${getFlagString()}`;
        navigator.clipboard.writeText(literal).then(() => {
          const original = elements.btnCopyLiterals.innerHTML;
          elements.btnCopyLiterals.innerHTML = '<span>✓ Copied /regex/flags</span>';
          setTimeout(() => { elements.btnCopyLiterals.innerHTML = original; }, 1800);
        });
      });
    }

    // Extract matches utility
    if (elements.btnExtractMatches && elements.extractOutput) {
      elements.btnExtractMatches.addEventListener('click', function () {
        if (state.matches.length === 0) {
          elements.extractOutput.value = 'No matches to extract.';
          return;
        }
        elements.extractOutput.value = state.matches.map(m => m.text).join('\n');
      });
    }
  }

  // --- INITIALIZATION ---

  function init() {
    cacheDOMElements();
    setupEventListeners();

    // Compile default preset and run initial match
    compileRegex();
    executeMatching();
    renderExplanation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
