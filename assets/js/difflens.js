/**
 * Moiryx Labs - DiffLens (difflens.js)
 * 100% Client-Side Text and Code Comparison • Myers Diff Algorithm • Character-Level Highlighting
 */

(function () {
  'use strict';

  // Sample data showing added, removed, and modified sections
  const SAMPLE_ORIGINAL = `// User Authentication Service
function authenticateUser(email, password) {
  if (!email || !password) {
    return { success: false, error: "Missing credentials" };
  }

  const user = database.findUserByEmail(email);
  if (!user) {
    logger.warn("Authentication failed for: " + email);
    return { success: false, error: "User not found" };
  }

  // Deprecated plain MD5 check
  const hash = crypto.md5(password);
  if (user.passwordHash !== hash) {
    return { success: false, error: "Invalid password" };
  }

  return { success: true, token: generateToken(user.id) };
}`;

  const SAMPLE_MODIFIED = `// Secure User Authentication Service
async function authenticateUser(email, password) {
  if (!email || !password) {
    return { success: false, error: "Email and password are required" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await database.findUserByEmail(normalizedEmail);
  if (!user) {
    logger.warn("Authentication attempt for non-existent account");
    return { success: false, error: "Invalid credentials" };
  }

  // Modern argon2 password verification
  const isValid = await crypto.verifyArgon2(password, user.passwordHash);
  if (!isValid) {
    return { success: false, error: "Invalid credentials" };
  }

  const session = await createSecureSession(user.id, { role: user.role });
  return { success: true, token: session.token, expiresAt: session.expiresAt };
}`;

  // --- Helper: HTML Escaping ---
  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str);
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Myers Line Diff Algorithm ---
  // Standard, reliable shortest-edit-script algorithm: O((N+M)*D)
  function myersDiff(aLines, bLines, options) {
    const N = aLines.length;
    const M = bLines.length;
    const MAX = N + M;

    // Normalization helper for comparison equality
    function normalizeLine(line) {
      let l = line;
      if (options.ignoreLeadingTrailing) l = l.trim();
      if (options.ignoreWhitespace) l = l.replace(/\s+/g, ' ').trim();
      if (options.ignoreCase) l = l.toLowerCase();
      return l;
    }

    // Fast-path: Both empty
    if (N === 0 && M === 0) return [];

    // Setup V array for diagonal endpoints
    const V = {};
    const trace = [];

    V[1] = 0;

    for (let D = 0; D <= MAX; D++) {
      const vCopy = { ...V };
      trace.push(vCopy);

      for (let k = -D; k <= D; k += 2) {
        let x;
        if (k === -D || (k !== D && (V[k - 1] === undefined ? -Infinity : V[k - 1]) < (V[k + 1] === undefined ? -Infinity : V[k + 1]))) {
          x = V[k + 1];
        } else {
          x = V[k - 1] + 1;
        }

        let y = x - k;

        while (x < N && y < M && normalizeLine(aLines[x]) === normalizeLine(bLines[y])) {
          x++;
          y++;
        }

        V[k] = x;

        if (x >= N && y >= M) {
          // Reached target, backtrack to construct edit script
          return backtrack(trace, aLines, bLines);
        }
      }
    }

    return [];
  }

  function backtrack(trace, aLines, bLines) {
    const edits = [];
    let x = aLines.length;
    let y = bLines.length;

    for (let D = trace.length - 1; D >= 0; D--) {
      const V = trace[D];
      const k = x - y;

      let prevK;
      if (k === -D || (k !== D && (V[k - 1] === undefined ? -Infinity : V[k - 1]) < (V[k + 1] === undefined ? -Infinity : V[k + 1]))) {
        prevK = k + 1;
      } else {
        prevK = k - 1;
      }

      const prevX = V[prevK];
      const prevY = prevX - prevK;

      while (x > prevX && y > prevY) {
        x--;
        y--;
        edits.unshift({ type: 'equal', oldLine: x + 1, newLine: y + 1, text: aLines[x] });
      }

      if (D > 0) {
        if (x === prevX) {
          y--;
          edits.unshift({ type: 'insert', oldLine: null, newLine: y + 1, text: bLines[y] });
        } else if (y === prevY) {
          x--;
          edits.unshift({ type: 'delete', oldLine: x + 1, newLine: null, text: aLines[x] });
        }
      }
    }

    return edits;
  }

  // --- Character-Level Intraline Diff ---
  // Sub-line LCS algorithm for highlighting specific altered words/tokens
  function intralineCharDiff(oldStr, newStr) {
    // If strings are too long (> 600 chars), fall back to whole line to preserve responsiveness
    if (oldStr.length > 600 || newStr.length > 600) {
      return {
        oldHtml: escapeHtml(oldStr),
        newHtml: escapeHtml(newStr)
      };
    }

    // Tokenize by word boundaries / spaces for natural developer highlighting
    const tokenize = (s) => s.match(/([a-zA-Z0-9_$]+|[^\sa-zA-Z0-9_$]|\s+)/g) || [s];
    const aToks = tokenize(oldStr);
    const bToks = tokenize(newStr);

    const n = aToks.length;
    const m = bToks.length;

    // Standard DP Matrix for LCS
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        if (aToks[i - 1] === bToks[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    // Backtrack to build highlighted tokens
    let i = n;
    let j = m;
    const oldParts = [];
    const newParts = [];

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && aToks[i - 1] === bToks[j - 1]) {
        const text = escapeHtml(aToks[i - 1]);
        oldParts.unshift(text);
        newParts.unshift(text);
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        newParts.unshift(`<span class="diff-char-add">${escapeHtml(bToks[j - 1])}</span>`);
        j--;
      } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
        oldParts.unshift(`<span class="diff-char-del">${escapeHtml(aToks[i - 1])}</span>`);
        i--;
      }
    }

    return {
      oldHtml: oldParts.join(''),
      newHtml: newParts.join('')
    };
  }

  // --- Prepare Unified Diff Text for Clipboard & Export ---
  function generateUnifiedDiffText(edits) {
    const lines = [];
    lines.push('--- Original (A)');
    lines.push('+++ Modified (B)');

    edits.forEach(e => {
      if (e.type === 'equal') {
        lines.push(` ${e.text}`);
      } else if (e.type === 'delete') {
        lines.push(`-${e.text}`);
      } else if (e.type === 'insert') {
        lines.push(`+${e.text}`);
      }
    });

    return lines.join('\n');
  }

  // --- Main DiffLens Controller ---
  function initDiffLens() {
    // Pane Textareas
    const origTextarea = document.getElementById('dl-orig-text');
    const modTextarea = document.getElementById('dl-mod-text');

    // Counts
    const origCharsEl = document.getElementById('dl-orig-chars');
    const origLinesEl = document.getElementById('dl-orig-lines');
    const modCharsEl = document.getElementById('dl-mod-chars');
    const modLinesEl = document.getElementById('dl-mod-lines');

    // View toggles
    const btnModeSplit = document.getElementById('btn-mode-split');
    const btnModeUnified = document.getElementById('btn-mode-unified');

    // Options Checkboxes
    const optIgnoreWs = document.getElementById('opt-ignore-whitespace');
    const optIgnoreTrim = document.getElementById('opt-ignore-trim');
    const optIgnoreBlank = document.getElementById('opt-ignore-blank');
    const optIgnoreCase = document.getElementById('opt-ignore-case');
    const optCharHighlight = document.getElementById('opt-char-highlight');

    // Statistics elements
    const statAddedEl = document.getElementById('stat-diff-added');
    const statRemovedEl = document.getElementById('stat-diff-removed');
    const statUnchangedEl = document.getElementById('stat-diff-unchanged');
    const statTotalEl = document.getElementById('stat-diff-total');

    // Navigation elements
    const navCounterEl = document.getElementById('dl-nav-counter');
    const btnPrevChange = document.getElementById('btn-prev-change');
    const btnNextChange = document.getElementById('btn-next-change');

    // Results container
    const diffContainer = document.getElementById('dl-diff-container');
    const emptyState = document.getElementById('dl-empty-state');

    // Toast
    const toast = document.getElementById('dl-toast');
    const toastMsg = document.getElementById('dl-toast-msg');

    // State
    let currentMode = 'split'; // 'split' | 'unified'
    let currentEdits = [];
    let changeRowElements = [];
    let activeChangeIndex = -1;

    // Toast Helper
    function showToast(msg, type = 'success') {
      if (!toast) return;
      toast.className = `dl-toast ${type} visible`;
      if (toastMsg) toastMsg.textContent = msg;
      setTimeout(() => {
        toast.className = 'dl-toast';
      }, 2600);
    }

    // Split raw text into normalized line array
    function splitLines(text, options) {
      if (!text) return [];
      // Normalize line endings (\r\n -> \n)
      let normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      let lines = normalized.split('\n');

      if (options.ignoreBlank) {
        lines = lines.filter(l => l.trim().length > 0);
      }
      return lines;
    }

    // Update line and character counters
    function updateInputStats() {
      const origText = origTextarea.value;
      const modText = modTextarea.value;

      const origLines = origText ? origText.split(/\r\n|\r|\n/).length : 0;
      const modLines = modText ? modText.split(/\r\n|\r|\n/).length : 0;

      if (origCharsEl) origCharsEl.textContent = `${origText.length.toLocaleString()} chars`;
      if (origLinesEl) origLinesEl.textContent = `${origLines.toLocaleString()} lines`;
      if (modCharsEl) modCharsEl.textContent = `${modText.length.toLocaleString()} chars`;
      if (modLinesEl) modLinesEl.textContent = `${modLines.toLocaleString()} lines`;
    }

    // Core Comparison Engine Execution
    function runDiff() {
      const origVal = origTextarea.value;
      const modVal = modTextarea.value;

      updateInputStats();

      // Check empty state
      if (!origVal && !modVal) {
        currentEdits = [];
        changeRowElements = [];
        activeChangeIndex = -1;
        if (diffContainer) diffContainer.innerHTML = '';
        if (emptyState) emptyState.style.display = 'flex';
        updateStats(0, 0, 0, 0);
        updateNavCounter();
        return;
      }

      if (emptyState) emptyState.style.display = 'none';

      const options = {
        ignoreWhitespace: optIgnoreWs?.checked ?? false,
        ignoreLeadingTrailing: optIgnoreTrim?.checked ?? false,
        ignoreBlank: optIgnoreBlank?.checked ?? false,
        ignoreCase: optIgnoreCase?.checked ?? false,
        charHighlight: optCharHighlight?.checked ?? true
      };

      const aLines = splitLines(origVal, options);
      const bLines = splitLines(modVal, options);

      // Perform Myers diff
      currentEdits = myersDiff(aLines, bLines, options);

      // Compute statistics
      let added = 0;
      let removed = 0;
      let unchanged = 0;

      currentEdits.forEach(e => {
        if (e.type === 'insert') added++;
        else if (e.type === 'delete') removed++;
        else if (e.type === 'equal') unchanged++;
      });

      updateStats(added, removed, unchanged, aLines.length + bLines.length);

      // Render selected view mode
      renderDiffOutput(options);
    }

    function updateStats(added, removed, unchanged, total) {
      if (statAddedEl) statAddedEl.textContent = `+${added.toLocaleString()} added`;
      if (statRemovedEl) statRemovedEl.textContent = `-${removed.toLocaleString()} removed`;
      if (statUnchangedEl) statUnchangedEl.textContent = `${unchanged.toLocaleString()} unchanged`;
      if (statTotalEl) statTotalEl.textContent = `${total.toLocaleString()} lines evaluated`;
    }

    // Render Side-by-Side (Split) View
    function renderSplitView(options) {
      const table = document.createElement('table');
      table.className = 'dl-split-diff-table';

      changeRowElements = [];
      let i = 0;

      while (i < currentEdits.length) {
        const edit = currentEdits[i];

        // Check if next is a paired replacement (delete followed by insert, or vice versa)
        if (edit.type === 'delete' && currentEdits[i + 1] && currentEdits[i + 1].type === 'insert') {
          const delEdit = edit;
          const insEdit = currentEdits[i + 1];

          // Compute character diff if enabled
          let leftContentHtml = escapeHtml(delEdit.text);
          let rightContentHtml = escapeHtml(insEdit.text);

          if (options.charHighlight) {
            const charDiff = intralineCharDiff(delEdit.text, insEdit.text);
            leftContentHtml = charDiff.oldHtml;
            rightContentHtml = charDiff.newHtml;
          }

          const tr = document.createElement('tr');
          tr.className = 'dl-split-row diff-modified';
          tr.innerHTML = `
            <td class="dl-split-col diff-removed" style="display:flex;">
              <span class="dl-line-num">${delEdit.oldLine}</span>
              <span class="dl-line-marker">-</span>
              <span class="dl-line-content">${leftContentHtml}</span>
            </td>
            <td class="dl-split-col diff-added" style="display:flex;">
              <span class="dl-line-num">${insEdit.newLine}</span>
              <span class="dl-line-marker">+</span>
              <span class="dl-line-content">${rightContentHtml}</span>
            </td>
          `;
          table.appendChild(tr);
          changeRowElements.push(tr);
          i += 2;
        } else if (edit.type === 'delete') {
          // Pure line removal (empty placeholder on right)
          const tr = document.createElement('tr');
          tr.className = 'dl-split-row diff-removed';
          tr.innerHTML = `
            <td class="dl-split-col diff-removed" style="display:flex;">
              <span class="dl-line-num">${edit.oldLine}</span>
              <span class="dl-line-marker">-</span>
              <span class="dl-line-content">${escapeHtml(edit.text)}</span>
            </td>
            <td class="dl-split-col diff-empty" style="display:flex;">
              <span class="dl-line-num">&nbsp;</span>
              <span class="dl-line-marker">&nbsp;</span>
              <span class="dl-line-content">&nbsp;</span>
            </td>
          `;
          table.appendChild(tr);
          changeRowElements.push(tr);
          i++;
        } else if (edit.type === 'insert') {
          // Pure line addition (empty placeholder on left)
          const tr = document.createElement('tr');
          tr.className = 'dl-split-row diff-added';
          tr.innerHTML = `
            <td class="dl-split-col diff-empty" style="display:flex;">
              <span class="dl-line-num">&nbsp;</span>
              <span class="dl-line-marker">&nbsp;</span>
              <span class="dl-line-content">&nbsp;</span>
            </td>
            <td class="dl-split-col diff-added" style="display:flex;">
              <span class="dl-line-num">${edit.newLine}</span>
              <span class="dl-line-marker">+</span>
              <span class="dl-line-content">${escapeHtml(edit.text)}</span>
            </td>
          `;
          table.appendChild(tr);
          changeRowElements.push(tr);
          i++;
        } else {
          // Equal line on both sides
          const tr = document.createElement('tr');
          tr.className = 'dl-split-row';
          tr.innerHTML = `
            <td class="dl-split-col" style="display:flex;">
              <span class="dl-line-num">${edit.oldLine}</span>
              <span class="dl-line-marker">&nbsp;</span>
              <span class="dl-line-content">${escapeHtml(edit.text)}</span>
            </td>
            <td class="dl-split-col" style="display:flex;">
              <span class="dl-line-num">${edit.newLine}</span>
              <span class="dl-line-marker">&nbsp;</span>
              <span class="dl-line-content">${escapeHtml(edit.text)}</span>
            </td>
          `;
          table.appendChild(tr);
          i++;
        }
      }

      diffContainer.innerHTML = '';
      diffContainer.appendChild(table);
      activeChangeIndex = -1;
      updateNavCounter();
    }

    // Render Unified Diff View
    function renderUnifiedView(options) {
      const table = document.createElement('table');
      table.className = 'dl-unified-table';

      changeRowElements = [];

      currentEdits.forEach(edit => {
        const tr = document.createElement('tr');

        if (edit.type === 'insert') {
          tr.className = 'diff-added';
          tr.innerHTML = `
            <td class="dl-line-num">&nbsp;</td>
            <td class="dl-line-num">${edit.newLine}</td>
            <td class="dl-line-marker">+</td>
            <td class="dl-line-content">${escapeHtml(edit.text)}</td>
          `;
          changeRowElements.push(tr);
        } else if (edit.type === 'delete') {
          tr.className = 'diff-removed';
          tr.innerHTML = `
            <td class="dl-line-num">${edit.oldLine}</td>
            <td class="dl-line-num">&nbsp;</td>
            <td class="dl-line-marker">-</td>
            <td class="dl-line-content">${escapeHtml(edit.text)}</td>
          `;
          changeRowElements.push(tr);
        } else {
          tr.innerHTML = `
            <td class="dl-line-num">${edit.oldLine}</td>
            <td class="dl-line-num">${edit.newLine}</td>
            <td class="dl-line-marker">&nbsp;</td>
            <td class="dl-line-content">${escapeHtml(edit.text)}</td>
          `;
        }

        table.appendChild(tr);
      });

      diffContainer.innerHTML = '';
      diffContainer.appendChild(table);
      activeChangeIndex = -1;
      updateNavCounter();
    }

    function renderDiffOutput(options) {
      if (currentMode === 'split') {
        renderSplitView(options);
      } else {
        renderUnifiedView(options);
      }
    }

    // Change Navigation Helpers
    function updateNavCounter() {
      if (!navCounterEl) return;
      if (changeRowElements.length === 0) {
        navCounterEl.textContent = '0 differences';
      } else if (activeChangeIndex === -1) {
        navCounterEl.textContent = `${changeRowElements.length} differences`;
      } else {
        navCounterEl.textContent = `${activeChangeIndex + 1} of ${changeRowElements.length}`;
      }
    }

    function scrollToChange(index) {
      if (index < 0 || index >= changeRowElements.length) return;
      changeRowElements.forEach(r => r.classList.remove('active-change'));

      const target = changeRowElements[index];
      target.classList.add('active-change');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      activeChangeIndex = index;
      updateNavCounter();
    }

    btnNextChange?.addEventListener('click', () => {
      if (changeRowElements.length === 0) return;
      const nextIdx = (activeChangeIndex + 1) % changeRowElements.length;
      scrollToChange(nextIdx);
    });

    btnPrevChange?.addEventListener('click', () => {
      if (changeRowElements.length === 0) return;
      const prevIdx = activeChangeIndex <= 0 ? changeRowElements.length - 1 : activeChangeIndex - 1;
      scrollToChange(prevIdx);
    });

    // Toggle Display Mode (Split vs Unified)
    btnModeSplit?.addEventListener('click', () => {
      if (currentMode === 'split') return;
      currentMode = 'split';
      btnModeSplit.classList.add('active');
      btnModeUnified.classList.remove('active');
      runDiff();
    });

    btnModeUnified?.addEventListener('click', () => {
      if (currentMode === 'unified') return;
      currentMode = 'unified';
      btnModeUnified.classList.add('active');
      btnModeSplit.classList.remove('active');
      runDiff();
    });

    // Rerun on comparison option changes
    [optIgnoreWs, optIgnoreTrim, optIgnoreBlank, optIgnoreCase, optCharHighlight].forEach(chk => {
      chk?.addEventListener('change', runDiff);
    });

    // Swap Sides Action
    document.getElementById('btn-swap-panes')?.addEventListener('click', () => {
      const temp = origTextarea.value;
      origTextarea.value = modTextarea.value;
      modTextarea.value = temp;
      runDiff();
      showToast('Swapped Original and Modified panes.');
    });

    // Clear Both
    document.getElementById('btn-clear-both')?.addEventListener('click', () => {
      origTextarea.value = '';
      modTextarea.value = '';
      runDiff();
      showToast('Workspace cleared.');
    });

    // Clear Individual Panes
    document.getElementById('btn-clear-orig')?.addEventListener('click', () => {
      origTextarea.value = '';
      runDiff();
    });

    document.getElementById('btn-clear-mod')?.addEventListener('click', () => {
      modTextarea.value = '';
      runDiff();
    });

    // Load Sample Action
    document.getElementById('btn-load-sample')?.addEventListener('click', () => {
      origTextarea.value = SAMPLE_ORIGINAL;
      modTextarea.value = SAMPLE_MODIFIED;
      runDiff();
      showToast('Sample comparison loaded.');
    });

    // Copy Unified Diff
    document.getElementById('btn-copy-diff')?.addEventListener('click', () => {
      if (currentEdits.length === 0) {
        showToast('Nothing to copy.', 'error');
        return;
      }
      const patch = generateUnifiedDiffText(currentEdits);
      navigator.clipboard.writeText(patch).then(() => {
        showToast('Unified diff patch copied to clipboard.');
      }).catch(() => {
        showToast('Failed to copy to clipboard.', 'error');
      });
    });

    // Download Diff Patch
    document.getElementById('btn-download-diff')?.addEventListener('click', () => {
      if (currentEdits.length === 0) {
        showToast('Nothing to download.', 'error');
        return;
      }
      const patch = generateUnifiedDiffText(currentEdits);
      const blob = new Blob([patch], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'comparison.patch';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Downloaded comparison.patch');
    });

    // File Upload Handler Helper
    function setupFileUpload(inputId, textareaEl, nameLabel) {
      const fileInput = document.getElementById(inputId);
      fileInput?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Safety limit check (e.g. 10 MB)
        if (file.size > 10 * 1024 * 1024) {
          showToast('File exceeds 10 MB limit for browser comparison.', 'error');
          e.target.value = '';
          return;
        }

        const reader = new FileReader();
        reader.onload = (evt) => {
          textareaEl.value = evt.target.result;
          runDiff();
          showToast(`Loaded "${file.name}" into ${nameLabel}`);
        };
        reader.readAsText(file);
        e.target.value = '';
      });
    }

    setupFileUpload('dl-upload-orig', origTextarea, 'Original');
    setupFileUpload('dl-upload-mod', modTextarea, 'Modified');

    // Debounced Live Comparison on typing
    let debounceTimer = null;
    [origTextarea, modTextarea].forEach(txt => {
      txt?.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(runDiff, 160);
      });
    });

    // Initial Load: populate with sample comparison
    origTextarea.value = SAMPLE_ORIGINAL;
    modTextarea.value = SAMPLE_MODIFIED;
    runDiff();
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDiffLens);
  } else {
    initDiffLens();
  }
})();
