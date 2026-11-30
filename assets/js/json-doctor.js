/**
 * Moiryx Labs - JSON Doctor (json-doctor.js)
 * 100% Client-Side JSON Processing • Safe Parsing • Heuristic Repair • Interactive Tree • Schema Validation
 */

(function () {
  'use strict';

  // Sample JSON payload for quick testing
  const SAMPLE_JSON = `{
  "app": "Moiryx Labs",
  "tool": "JSON Doctor",
  "version": 1.2,
  "active": true,
  "settings": {
    "theme": "deep-dark",
    "telemetry": null,
    "maxPayloadMb": 50,
    "features": [
      "syntax-formatting",
      "heuristic-repair",
      "interactive-tree",
      "schema-validation",
      "csv-export"
    ]
  },
  "metrics": [
    { "id": 101, "name": "Latency", "value": 0.42, "unit": "ms" },
    { "id": 102, "name": "Memory", "value": 12.8, "unit": "MB" },
    { "id": 103, "name": "SecurityAudit", "passed": true }
  ]
}`;

  // Sample malformed JSON to test the repair assistant
  const SAMPLE_MALFORMED = `{
  // Common malformed JSON issues:
  name: 'Moiryx Labs',
  tools: [
    'JSON Doctor',
    'CSV Studio',
    'QuickQR',
  ],
  version: 1.0,
}`;

  // Sample JSON Schema for the Schema Validator
  const SAMPLE_SCHEMA = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["app", "version", "active", "settings"],
  "properties": {
    "app": { "type": "string" },
    "version": { "type": "number", "minimum": 1 },
    "active": { "type": "boolean" },
    "settings": {
      "type": "object",
      "required": ["theme", "maxPayloadMb"],
      "properties": {
        "theme": { "type": "string" },
        "maxPayloadMb": { "type": "number" }
      }
    }
  }
}`;

  // --- Helper: Format Bytes ---
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // --- Helper: Escape HTML ---
  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str);
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- Precise Error Location Extraction ---
  function parseJsonWithLocation(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      return { success: true, data: parsed, error: null };
    } catch (err) {
      const message = err.message;
      let line = null;
      let col = null;
      let position = null;

      // Extract position if available: "at position 123"
      const posMatch = message.match(/at position (\d+)/i);
      if (posMatch) {
        position = parseInt(posMatch[1], 10);
        // Calculate line and column
        const textBefore = rawText.slice(0, position);
        const lines = textBefore.split('\n');
        line = lines.length;
        col = lines[lines.length - 1].length + 1;
      } else {
        // Look for "line X column Y" format
        const lineColMatch = message.match(/line (\d+) column (\d+)/i);
        if (lineColMatch) {
          line = parseInt(lineColMatch[1], 10);
          col = parseInt(lineColMatch[2], 10);
        }
      }

      return {
        success: false,
        data: null,
        error: {
          message: message,
          line: line,
          col: col,
          position: position
        }
      };
    }
  }

  // --- Heuristic JSON Repair Assistant ---
  function attemptJsonRepair(rawText) {
    if (!rawText || !rawText.trim()) {
      return { repaired: false, output: '', notes: ['Input is empty.'] };
    }

    const notes = [];
    let text = rawText.trim();

    // 1. Remove single-line comments (// ...) and multi-line comments (/* ... */) outside string literals
    let inString = false;
    let stringChar = '';
    let escaped = false;
    let cleaned = '';

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1] || '';

      if (inString) {
        cleaned += char;
        if (escaped) {
          escaped = false;
        } else if (char === '\\') {
          escaped = true;
        } else if (char === stringChar) {
          inString = false;
        }
      } else {
        if (char === '"' || char === "'") {
          inString = true;
          stringChar = char;
          cleaned += char;
        } else if (char === '/' && nextChar === '/') {
          // Skip until newline
          notes.push('Removed JavaScript-style single-line comment.');
          while (i < text.length && text[i] !== '\n') {
            i++;
          }
          cleaned += '\n';
        } else if (char === '/' && nextChar === '*') {
          // Skip until */
          notes.push('Removed block comment.');
          i += 2;
          while (i < text.length - 1 && !(text[i] === '*' && text[i + 1] === '/')) {
            i++;
          }
          i++; // skip trailing /
        } else {
          cleaned += char;
        }
      }
    }

    text = cleaned;

    // 2. Fix single quotes to double quotes for keys and string values
    // Replace 'value' with "value" when safe
    const singleQuotePattern = /'([^'\\]*(?:\\.[^'\\]*)*)'/g;
    if (singleQuotePattern.test(text)) {
      text = text.replace(singleQuotePattern, (match, inner) => {
        // Escape unescaped double quotes inside
        const fixedInner = inner.replace(/"/g, '\\"').replace(/\\'/g, "'");
        return `"${fixedInner}"`;
      });
      notes.push('Converted single-quoted strings to standard double quotes.');
    }

    // 3. Quote unquoted object keys: { key: 1 } -> { "key": 1 }
    // Matches word characters before a colon
    const unquotedKeyPattern = /([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$-]*)\s*:/g;
    if (unquotedKeyPattern.test(text)) {
      text = text.replace(unquotedKeyPattern, '$1"$2":');
      notes.push('Added double quotes around unquoted object keys.');
    }

    // 4. Strip trailing commas before closing braces or brackets: [1, 2, ] -> [1, 2]
    const trailingCommaPattern = /,\s*([\]}])/g;
    if (trailingCommaPattern.test(text)) {
      text = text.replace(trailingCommaPattern, '$1');
      notes.push('Removed trailing commas before closing brackets/braces.');
    }

    // 5. Replace undefined with null
    if (/\bundefined\b/.test(text)) {
      text = text.replace(/\bundefined\b/g, 'null');
      notes.push('Replaced JavaScript undefined with JSON null.');
    }

    // 6. Fix missing outer braces if payload looks like key-values
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[') && trimmed.includes(':')) {
      text = `{ ${text} }`;
      notes.push('Wrapped top-level key-value pairs in outer braces { ... }.');
    }

    // Validate if the repaired text is now strictly valid JSON
    try {
      const parsed = JSON.parse(text);
      const formatted = JSON.stringify(parsed, null, 2);
      return {
        repaired: true,
        output: formatted,
        notes: notes.length > 0 ? notes : ['Normalized syntax formatting.']
      };
    } catch (err) {
      return {
        repaired: false,
        output: text,
        error: err.message,
        notes: notes
      };
    }
  }

  // --- JSON Document Statistics Calculator ---
  function computeJsonStatistics(data) {
    const stats = {
      totalNodes: 0,
      objectsCount: 0,
      arraysCount: 0,
      stringsCount: 0,
      numbersCount: 0,
      booleansCount: 0,
      nullsCount: 0,
      totalKeys: 0,
      maxDepth: 0
    };

    function traverse(node, depth) {
      stats.totalNodes++;
      stats.maxDepth = Math.max(stats.maxDepth, depth);

      if (node === null) {
        stats.nullsCount++;
      } else if (typeof node === 'boolean') {
        stats.booleansCount++;
      } else if (typeof node === 'number') {
        stats.numbersCount++;
      } else if (typeof node === 'string') {
        stats.stringsCount++;
      } else if (Array.isArray(node)) {
        stats.arraysCount++;
        for (let i = 0; i < node.length; i++) {
          traverse(node[i], depth + 1);
        }
      } else if (typeof node === 'object') {
        stats.objectsCount++;
        const keys = Object.keys(node);
        stats.totalKeys += keys.length;
        for (let i = 0; i < keys.length; i++) {
          traverse(node[keys[i]], depth + 1);
        }
      }
    }

    traverse(data, 1);
    return stats;
  }

  // --- JSON to CSV Converter ---
  function convertJsonToCsv(data) {
    if (!Array.isArray(data)) {
      if (typeof data === 'object' && data !== null) {
        // Single object -> 1-row table
        data = [data];
      } else {
        throw new Error('CSV conversion requires a JSON array of objects.');
      }
    }

    if (data.length === 0) {
      throw new Error('JSON array is empty. No data to convert to CSV.');
    }

    // Collect all unique headers across all rows
    const headerSet = new Set();
    data.forEach(row => {
      if (typeof row === 'object' && row !== null) {
        Object.keys(row).forEach(k => headerSet.add(k));
      }
    });

    const headers = Array.from(headerSet);
    if (headers.length === 0) {
      throw new Error('No object keys found to form CSV columns.');
    }

    // Generate CSV lines
    const lines = [];
    // Header row
    lines.push(headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','));

    // Data rows
    data.forEach(row => {
      const line = headers.map(h => {
        let val = (row && typeof row === 'object') ? row[h] : '';
        if (val === undefined || val === null) {
          return '""';
        } else if (typeof val === 'object') {
          return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
        } else {
          return `"${String(val).replace(/"/g, '""')}"`;
        }
      });
      lines.push(line.join(','));
    });

    return lines.join('\n');
  }

  // --- Lightweight Client-Side JSON Schema Validator ---
  function validateJsonAgainstSchema(instance, schema) {
    const errors = [];

    function validateNode(inst, sch, path) {
      if (!sch || typeof sch !== 'object') return;

      // 1. Type check
      if (sch.type) {
        const types = Array.isArray(sch.type) ? sch.type : [sch.type];
        let actualType = typeof inst;
        if (inst === null) actualType = 'null';
        else if (Array.isArray(inst)) actualType = 'array';

        let matches = false;
        for (const t of types) {
          if (t === 'integer' && typeof inst === 'number' && Number.isInteger(inst)) matches = true;
          else if (t === actualType) matches = true;
        }

        if (!matches) {
          errors.push({
            path: path || 'root',
            message: `Expected type "${types.join(' | ')}", but found "${actualType}".`
          });
          return; // Skip deeper validation if type mismatches
        }
      }

      // 2. Object validation: required properties
      if (sch.type === 'object' || (typeof inst === 'object' && inst !== null && !Array.isArray(inst))) {
        if (Array.isArray(sch.required)) {
          sch.required.forEach(reqKey => {
            if (!(reqKey in inst)) {
              errors.push({
                path: path ? `${path}.${reqKey}` : reqKey,
                message: `Missing required property: "${reqKey}".`
              });
            }
          });
        }

        // Validate properties
        if (sch.properties && typeof sch.properties === 'object') {
          Object.keys(sch.properties).forEach(propKey => {
            if (propKey in inst) {
              validateNode(inst[propKey], sch.properties[propKey], path ? `${path}.${propKey}` : propKey);
            }
          });
        }
      }

      // 3. Array validation
      if (Array.isArray(inst) && sch.items) {
        inst.forEach((item, idx) => {
          validateNode(item, sch.items, `${path}[${idx}]`);
        });
      }

      // 4. Numeric constraints
      if (typeof inst === 'number') {
        if (typeof sch.minimum === 'number' && inst < sch.minimum) {
          errors.push({ path: path || 'root', message: `Value ${inst} is less than minimum ${sch.minimum}.` });
        }
        if (typeof sch.maximum === 'number' && inst > sch.maximum) {
          errors.push({ path: path || 'root', message: `Value ${inst} is greater than maximum ${sch.maximum}.` });
        }
      }

      // 5. String constraints
      if (typeof inst === 'string') {
        if (typeof sch.minLength === 'number' && inst.length < sch.minLength) {
          errors.push({ path: path || 'root', message: `String length ${inst.length} is shorter than minLength ${sch.minLength}.` });
        }
        if (typeof sch.maxLength === 'number' && inst.length > sch.maxLength) {
          errors.push({ path: path || 'root', message: `String length ${inst.length} is longer than maxLength ${sch.maxLength}.` });
        }
        if (sch.pattern) {
          try {
            const reg = new RegExp(sch.pattern);
            if (!reg.test(inst)) {
              errors.push({ path: path || 'root', message: `String does not match pattern: ${sch.pattern}.` });
            }
          } catch (e) {}
        }
      }

      // 6. Enum validation
      if (Array.isArray(sch.enum)) {
        if (!sch.enum.includes(inst)) {
          errors.push({ path: path || 'root', message: `Value does not match any allowed enum values.` });
        }
      }
    }

    validateNode(instance, schema, '');
    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  // --- Interactive Tree View Renderer ---
  function renderTreeDOM(data, searchKeyword = '') {
    const rootEl = document.createElement('div');
    rootEl.className = 'jd-tree-node jd-tree-root';

    function buildNode(key, value, path, depth) {
      const container = document.createElement('div');
      container.className = 'jd-tree-item-wrap';

      const itemRow = document.createElement('div');
      itemRow.className = 'jd-tree-item';
      itemRow.dataset.path = path;

      const isObject = value !== null && typeof value === 'object' && !Array.isArray(value);
      const isArray = Array.isArray(value);
      const hasChildren = isObject || isArray;

      // Toggle button for objects/arrays
      if (hasChildren) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'jd-tree-toggle';
        toggleBtn.setAttribute('aria-label', 'Toggle expand/collapse');
        toggleBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>';
        itemRow.appendChild(toggleBtn);
      } else {
        const spacer = document.createElement('span');
        spacer.style.width = '16px';
        spacer.style.display = 'inline-block';
        itemRow.appendChild(spacer);
      }

      // Key display
      if (key !== null) {
        const keySpan = document.createElement('span');
        keySpan.className = 'jd-tree-key';
        keySpan.textContent = `"${key}"`;
        if (searchKeyword && key.toLowerCase().includes(searchKeyword.toLowerCase())) {
          keySpan.className += ' jd-tree-highlight';
        }
        itemRow.appendChild(keySpan);

        const colonSpan = document.createElement('span');
        colonSpan.className = 'jd-tree-colon';
        colonSpan.textContent = ': ';
        itemRow.appendChild(colonSpan);
      }

      // Value or opening bracket
      if (isObject) {
        const openSpan = document.createElement('span');
        const count = Object.keys(value).length;
        openSpan.className = 'jd-tree-bracket';
        openSpan.innerHTML = `{ <span class="jd-tree-type-badge">${count} ${count === 1 ? 'key' : 'keys'}</span>`;
        itemRow.appendChild(openSpan);
      } else if (isArray) {
        const openSpan = document.createElement('span');
        const count = value.length;
        openSpan.className = 'jd-tree-bracket';
        openSpan.innerHTML = `[ <span class="jd-tree-type-badge">${count} ${count === 1 ? 'item' : 'items'}</span>`;
        itemRow.appendChild(openSpan);
      } else {
        const valSpan = document.createElement('span');
        if (typeof value === 'string') {
          valSpan.className = 'jd-val-string';
          valSpan.textContent = `"${value}"`;
          if (searchKeyword && value.toLowerCase().includes(searchKeyword.toLowerCase())) {
            valSpan.className += ' jd-tree-highlight';
          }
        } else if (typeof value === 'number') {
          valSpan.className = 'jd-val-number';
          valSpan.textContent = String(value);
        } else if (typeof value === 'boolean') {
          valSpan.className = 'jd-val-boolean';
          valSpan.textContent = String(value);
        } else if (value === null) {
          valSpan.className = 'jd-val-null';
          valSpan.textContent = 'null';
        }
        itemRow.appendChild(valSpan);
      }

      container.appendChild(itemRow);

      // Children container
      if (hasChildren) {
        const childrenBox = document.createElement('div');
        childrenBox.className = 'jd-tree-node';

        if (isArray) {
          value.forEach((childVal, idx) => {
            const childNode = buildNode(String(idx), childVal, `${path}[${idx}]`, depth + 1);
            childrenBox.appendChild(childNode);
          });
        } else if (isObject) {
          Object.keys(value).forEach(childKey => {
            const childNode = buildNode(childKey, value[childKey], path ? `${path}.${childKey}` : childKey, depth + 1);
            childrenBox.appendChild(childNode);
          });
        }

        // Closing bracket
        const closingRow = document.createElement('div');
        closingRow.className = 'jd-tree-item';
        closingRow.innerHTML = `<span style="width:16px;display:inline-block;"></span><span class="jd-tree-bracket">${isArray ? ']' : '}'}</span>`;
        childrenBox.appendChild(closingRow);

        container.appendChild(childrenBox);

        // Click handler for toggle
        const toggleBtn = itemRow.querySelector('.jd-tree-toggle');
        if (toggleBtn) {
          toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isCollapsed = childrenBox.style.display === 'none';
            childrenBox.style.display = isCollapsed ? 'block' : 'none';
            toggleBtn.classList.toggle('collapsed', !isCollapsed);
          });
        }
      }

      return container;
    }

    const treeContent = buildNode(null, data, '$', 0);
    rootEl.appendChild(treeContent);
    return rootEl;
  }

  // --- Main JSON Doctor Controller ---
  function initJsonDoctor() {
    // Inputs & Editors
    const inputArea = document.getElementById('jd-input-editor');
    const outputArea = document.getElementById('jd-output-editor');

    // Panes
    const editorBodyPane = document.getElementById('jd-editor-pane');
    const treeBodyPane = document.getElementById('jd-tree-pane');
    const schemaBodyPane = document.getElementById('jd-schema-pane');
    const statsBodyPane = document.getElementById('jd-stats-pane');

    // Status bar & Error elements
    const statusBar = document.getElementById('jd-status-bar');
    const statusText = document.getElementById('jd-status-text');
    const statusIcon = document.getElementById('jd-status-icon');
    const statusMeta = document.getElementById('jd-status-meta');
    const errorBox = document.getElementById('jd-error-details');
    const errorMsg = document.getElementById('jd-error-msg');
    const repairInfoBox = document.getElementById('jd-repair-info');
    const repairInfoMsg = document.getElementById('jd-repair-msg');

    // Metrics elements
    const inputCharCount = document.getElementById('jd-input-char-count');
    const inputByteCount = document.getElementById('jd-input-byte-count');
    const outputCharCount = document.getElementById('jd-output-char-count');
    const outputByteCount = document.getElementById('jd-output-byte-count');

    // View tab buttons
    const viewTabBtns = document.querySelectorAll('.jd-view-tab-btn');

    // Indentation select
    const indentSelect = document.getElementById('jd-indent-select');

    // Tree elements
    const treeViewWrapper = document.getElementById('jd-tree-view-wrapper');
    const treeSearchInput = document.getElementById('jd-tree-search-input');

    // Schema elements
    const schemaInput = document.getElementById('jd-schema-input');
    const schemaResults = document.getElementById('jd-schema-results');

    // Stats elements
    const statTotalNodes = document.getElementById('stat-total-nodes');
    const statObjects = document.getElementById('stat-objects');
    const statArrays = document.getElementById('stat-arrays');
    const statStrings = document.getElementById('stat-strings');
    const statNumbers = document.getElementById('stat-numbers');
    const statBooleans = document.getElementById('stat-booleans');
    const statNulls = document.getElementById('stat-nulls');
    const statMaxDepth = document.getElementById('stat-max-depth');
    const statTotalKeys = document.getElementById('stat-total-keys');

    // Toast
    const toast = document.getElementById('jd-toast');
    const toastMsg = document.getElementById('jd-toast-msg');

    // Active state
    let activeParsedData = null;
    let activeViewMode = 'editor'; // 'editor' | 'tree' | 'schema' | 'stats'

    // Toast helper
    function showToast(msg, type = 'success') {
      if (!toast) return;
      toast.className = `jd-toast ${type} visible`;
      if (toastMsg) toastMsg.textContent = msg;
      setTimeout(() => {
        toast.className = 'jd-toast';
      }, 2600);
    }

    // Switch View Mode (Output Editor, Tree View, Schema, Stats)
    function setViewMode(mode) {
      activeViewMode = mode;
      viewTabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === mode);
      });

      if (editorBodyPane) editorBodyPane.style.display = mode === 'editor' ? 'flex' : 'none';
      if (treeBodyPane) treeBodyPane.style.display = mode === 'tree' ? 'flex' : 'none';
      if (schemaBodyPane) schemaBodyPane.style.display = mode === 'schema' ? 'flex' : 'none';
      if (statsBodyPane) statsBodyPane.style.display = mode === 'stats' ? 'flex' : 'none';

      if (mode === 'tree') renderTree();
      else if (mode === 'stats') updateStats();
      else if (mode === 'schema') runSchemaValidation();
    }

    viewTabBtns.forEach(btn => {
      btn.addEventListener('click', () => setViewMode(btn.dataset.view));
    });

    // Indentation Helper
    function getIndentation() {
      const val = indentSelect ? indentSelect.value : '2';
      if (val === 'tab') return '\t';
      return parseInt(val, 10) || 2;
    }

    // Main Validation and Parse Engine
    function validateAndProcess(options = { updateOutput: true, formatIndent: true }) {
      const raw = inputArea.value.trim();

      // Update input counters
      if (inputCharCount) inputCharCount.textContent = `${raw.length} chars`;
      if (inputByteCount) inputByteCount.textContent = formatBytes(new Blob([raw]).size);

      // Hide repair banner on manual edits
      if (repairInfoBox) repairInfoBox.classList.remove('visible');

      if (!raw) {
        activeParsedData = null;
        if (statusBar) statusBar.className = 'jd-status-bar idle';
        if (statusText) statusText.textContent = 'Paste or type JSON to validate and inspect';
        if (statusMeta) statusMeta.textContent = 'Ready';
        if (errorBox) errorBox.classList.remove('visible');
        if (outputArea && options.updateOutput) outputArea.value = '';
        if (outputCharCount) outputCharCount.textContent = '0 chars';
        if (outputByteCount) outputByteCount.textContent = '0 B';
        return;
      }

      const res = parseJsonWithLocation(raw);

      if (res.success) {
        activeParsedData = res.data;
        if (statusBar) statusBar.className = 'jd-status-bar valid';
        if (statusText) statusText.textContent = 'Valid JSON Syntax';
        if (statusMeta) statusMeta.textContent = typeof res.data === 'object' && res.data !== null ? (Array.isArray(res.data) ? `Array [${res.data.length}]` : `Object {${Object.keys(res.data).length}}`) : typeof res.data;
        if (errorBox) errorBox.classList.remove('visible');

        // Update output with formatted result
        if (options.updateOutput && outputArea) {
          const formatted = JSON.stringify(res.data, null, getIndentation());
          outputArea.value = formatted;
          if (outputCharCount) outputCharCount.textContent = `${formatted.length} chars`;
          if (outputByteCount) outputByteCount.textContent = formatBytes(new Blob([formatted]).size);
        }

        // If tree or stats active, refresh them
        if (activeViewMode === 'tree') renderTree();
        else if (activeViewMode === 'stats') updateStats();
        else if (activeViewMode === 'schema') runSchemaValidation();
      } else {
        activeParsedData = null;
        if (statusBar) statusBar.className = 'jd-status-bar invalid';
        if (statusText) statusText.textContent = 'Invalid JSON Syntax';
        
        let locText = '';
        if (res.error.line) locText = `Line ${res.error.line}, Col ${res.error.col}`;
        if (statusMeta) statusMeta.textContent = locText || 'Parse Error';

        if (errorBox) {
          errorBox.classList.add('visible');
          if (errorMsg) {
            errorMsg.textContent = `${res.error.message} ${locText ? `(at ${locText})` : ''}`;
          }
        }
      }
    }

    // Render Tree View
    function renderTree() {
      if (!treeViewWrapper) return;
      treeViewWrapper.innerHTML = '';

      if (!activeParsedData) {
        treeViewWrapper.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);">Please provide valid JSON to render the interactive tree hierarchy.</div>';
        return;
      }

      const searchKey = treeSearchInput ? treeSearchInput.value.trim() : '';
      const dom = renderTreeDOM(activeParsedData, searchKey);
      treeViewWrapper.appendChild(dom);
    }

    // Tree Expand / Collapse All
    document.getElementById('btn-tree-expand-all')?.addEventListener('click', () => {
      if (!treeViewWrapper) return;
      treeViewWrapper.querySelectorAll('.jd-tree-node').forEach(n => n.style.display = 'block');
      treeViewWrapper.querySelectorAll('.jd-tree-toggle').forEach(t => t.classList.remove('collapsed'));
    });

    document.getElementById('btn-tree-collapse-all')?.addEventListener('click', () => {
      if (!treeViewWrapper) return;
      treeViewWrapper.querySelectorAll('.jd-tree-node:not(.jd-tree-root)').forEach(n => n.style.display = 'none');
      treeViewWrapper.querySelectorAll('.jd-tree-toggle').forEach(t => t.classList.add('collapsed'));
    });

    treeSearchInput?.addEventListener('input', () => {
      renderTree();
    });

    // Update Statistics
    function updateStats() {
      if (!activeParsedData) return;
      const stats = computeJsonStatistics(activeParsedData);
      if (statTotalNodes) statTotalNodes.textContent = stats.totalNodes.toLocaleString();
      if (statObjects) statObjects.textContent = stats.objectsCount.toLocaleString();
      if (statArrays) statArrays.textContent = stats.arraysCount.toLocaleString();
      if (statStrings) statStrings.textContent = stats.stringsCount.toLocaleString();
      if (statNumbers) statNumbers.textContent = stats.numbersCount.toLocaleString();
      if (statBooleans) statBooleans.textContent = stats.booleansCount.toLocaleString();
      if (statNulls) statNulls.textContent = stats.nullsCount.toLocaleString();
      if (statMaxDepth) statMaxDepth.textContent = stats.maxDepth.toLocaleString();
      if (statTotalKeys) statTotalKeys.textContent = stats.totalKeys.toLocaleString();
    }

    // Schema Validation Logic
    function runSchemaValidation() {
      if (!schemaResults) return;
      const schemaText = schemaInput ? schemaInput.value.trim() : '';

      if (!schemaText) {
        schemaResults.className = 'jd-schema-results';
        schemaResults.style.display = 'none';
        return;
      }

      let parsedSchema = null;
      try {
        parsedSchema = JSON.parse(schemaText);
      } catch (e) {
        schemaResults.className = 'jd-schema-results invalid';
        schemaResults.innerHTML = `<strong>Invalid Schema JSON:</strong> ${escapeHtml(e.message)}`;
        return;
      }

      if (!activeParsedData) {
        schemaResults.className = 'jd-schema-results invalid';
        schemaResults.innerHTML = '<strong>No Valid JSON Payload:</strong> Provide a valid JSON document in the editor to validate against this schema.';
        return;
      }

      const res = validateJsonAgainstSchema(activeParsedData, parsedSchema);
      if (res.valid) {
        schemaResults.className = 'jd-schema-results valid';
        schemaResults.innerHTML = '<strong>Validation Passed:</strong> The active JSON document fully satisfies this JSON Schema.';
      } else {
        schemaResults.className = 'jd-schema-results invalid';
        const errorList = res.errors.map(err => `<li><code>${escapeHtml(err.path || 'root')}</code>: ${escapeHtml(err.message)}</li>`).join('');
        schemaResults.innerHTML = `<strong>Schema Violations Found (${res.errors.length}):</strong><ul style="margin:8px 0 0 18px;padding:0;">${errorList}</ul>`;
      }
    }

    document.getElementById('btn-validate-schema')?.addEventListener('click', runSchemaValidation);

    // --- Toolbar & Action Handlers ---

    // Load Sample JSON
    document.getElementById('btn-load-sample')?.addEventListener('click', () => {
      inputArea.value = SAMPLE_JSON;
      validateAndProcess({ updateOutput: true });
      showToast('Sample JSON payload loaded.');
    });

    // Load Malformed Sample (to test repair)
    document.getElementById('btn-load-malformed')?.addEventListener('click', () => {
      inputArea.value = SAMPLE_MALFORMED;
      validateAndProcess({ updateOutput: false });
      showToast('Loaded malformed JSON test case.');
    });

    // Format / Pretty-Print Action
    document.getElementById('btn-format-json')?.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) return;
      const res = parseJsonWithLocation(raw);
      if (res.success) {
        const formatted = JSON.stringify(res.data, null, getIndentation());
        inputArea.value = formatted;
        if (outputArea) outputArea.value = formatted;
        validateAndProcess({ updateOutput: true });
        showToast('JSON formatted.');
      } else {
        showToast('Cannot format invalid JSON. Use Repair Assistant first.', 'error');
      }
    });

    // Minify Action
    document.getElementById('btn-minify-json')?.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) return;
      const res = parseJsonWithLocation(raw);
      if (res.success) {
        const minified = JSON.stringify(res.data);
        if (outputArea) outputArea.value = minified;
        if (outputCharCount) outputCharCount.textContent = `${minified.length} chars`;
        if (outputByteCount) outputByteCount.textContent = formatBytes(new Blob([minified]).size);
        showToast('JSON minified.');
      } else {
        showToast('Cannot minify invalid JSON.', 'error');
      }
    });

    // Heuristic Repair Assistant
    document.getElementById('btn-repair-json')?.addEventListener('click', () => {
      const raw = inputArea.value.trim();
      if (!raw) {
        showToast('Please provide malformed JSON to repair.', 'error');
        return;
      }

      // Check if already valid
      if (parseJsonWithLocation(raw).success) {
        showToast('JSON is already valid. No repairs necessary.');
        return;
      }

      const repairResult = attemptJsonRepair(raw);

      if (repairResult.repaired) {
        if (outputArea) outputArea.value = repairResult.output;
        if (statusBar) statusBar.className = 'jd-status-bar repaired';
        if (statusText) statusText.textContent = 'Heuristically Repaired Valid JSON';
        if (statusMeta) statusMeta.textContent = `${repairResult.notes.length} corrections`;

        if (repairInfoBox) {
          repairInfoBox.classList.add('visible');
          if (repairInfoMsg) {
            repairInfoMsg.innerHTML = `<strong>Heuristic Corrections Applied:</strong><ul style="margin:4px 0 0 16px;padding:0;">${repairResult.notes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}</ul>`;
          }
        }

        if (outputCharCount) outputCharCount.textContent = `${repairResult.output.length} chars`;
        if (outputByteCount) outputByteCount.textContent = formatBytes(new Blob([repairResult.output]).size);

        // Update active parsed data
        activeParsedData = JSON.parse(repairResult.output);

        showToast('Repaired malformed JSON successfully!');
      } else {
        showToast('Heuristic repair could not resolve this syntax issue.', 'error');
        if (repairInfoBox) {
          repairInfoBox.classList.add('visible');
          if (repairInfoMsg) {
            repairInfoMsg.innerHTML = `<strong>Repair Attempt Failed:</strong> ${escapeHtml(repairResult.error || 'Ambiguous structural syntax.')}`;
          }
        }
      }
    });

    // Apply Repaired output back to Input Editor
    document.getElementById('btn-apply-repaired')?.addEventListener('click', () => {
      const out = outputArea ? outputArea.value.trim() : '';
      if (!out) {
        showToast('No output to apply.', 'error');
        return;
      }
      inputArea.value = out;
      validateAndProcess({ updateOutput: true });
      showToast('Output applied to main editor.');
    });

    // Copy Output Action
    document.getElementById('btn-copy-output')?.addEventListener('click', () => {
      const code = outputArea ? outputArea.value.trim() : '';
      if (!code) {
        showToast('Nothing to copy.', 'error');
        return;
      }
      navigator.clipboard.writeText(code).then(() => {
        showToast('JSON copied to clipboard.');
      }).catch(() => {
        showToast('Failed to copy to clipboard.', 'error');
      });
    });

    // Download JSON Action
    document.getElementById('btn-download-json')?.addEventListener('click', () => {
      const code = (outputArea && outputArea.value.trim()) || inputArea.value.trim();
      if (!code) {
        showToast('No JSON to download.', 'error');
        return;
      }
      const blob = new Blob([code], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Downloaded data.json');
    });

    // Convert to CSV Action
    document.getElementById('btn-convert-csv')?.addEventListener('click', () => {
      if (!activeParsedData) {
        showToast('Valid JSON is required for CSV conversion.', 'error');
        return;
      }
      try {
        const csv = convertJsonToCsv(activeParsedData);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dataset.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Downloaded dataset.csv');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Clear Workspace Action
    document.getElementById('btn-clear-workspace')?.addEventListener('click', () => {
      inputArea.value = '';
      if (outputArea) outputArea.value = '';
      validateAndProcess({ updateOutput: true });
      showToast('Workspace cleared.');
    });

    // File Upload Handler
    const fileUploadInput = document.getElementById('jd-file-upload');
    fileUploadInput?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        inputArea.value = evt.target.result;
        validateAndProcess({ updateOutput: true });
        showToast(`Loaded "${file.name}"`);
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Indentation Change
    indentSelect?.addEventListener('change', () => {
      if (activeParsedData && outputArea) {
        outputArea.value = JSON.stringify(activeParsedData, null, getIndentation());
      }
    });

    // Debounced Live Input Validation
    let debounceTimer = null;
    inputArea?.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        validateAndProcess({ updateOutput: true });
      }, 180);
    });

    // Initialize Schema Editor Sample
    if (schemaInput && !schemaInput.value) {
      schemaInput.value = SAMPLE_SCHEMA;
    }

    // Initial Load: Populate with sample JSON
    inputArea.value = SAMPLE_JSON;
    validateAndProcess({ updateOutput: true });
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initJsonDoctor);
  } else {
    initJsonDoctor();
  }
})();
