/**
 * Moyrix Labs - CSV Studio (csv-studio.js)
 * Standalone browser-native CSV workspace, parser, data grid, and exporter.
 * Zero external runtime dependencies. Zero remote transmission.
 */

(function () {
  'use strict';

  // --- State ---
  const state = {
    fileName: '',
    fileSize: 0,
    rawText: '',
    delimiter: ',',
    detectedDelimiter: ',',
    hasHeader: true,
    headers: [],
    rawRows: [], // 2D array of strings
    
    // Processed pipeline
    columnFilters: {}, // { colIndex: 'filterQuery' }
    globalSearch: '',
    sortColumn: null, // colIndex (number)
    sortDirection: 'asc', // 'asc' | 'desc'
    
    // Pagination
    pageSize: 50,
    currentPage: 1,

    // Active View: 'grid' | 'stats'
    activeView: 'grid',

    // Column types cache
    columnStats: []
  };

  // --- Sample Dataset ---
  const SAMPLE_CSV = `id,name,role,department,salary,status,joined_date
1001,Elena Rostova,Lead Architect,Engineering,145000,Active,2021-03-15
1002,Marcus Vance,Senior DevOps Engineer,Infrastructure,132000,Active,2020-08-01
1003,Aria Chen,"Product Designer, Staff",Design,128000,Active,2022-01-10
1004,Devon Patel,Data Analyst,Analytics,94000,Active,2023-05-20
1005,Sarah Jenkins,"Engineering Manager (Core, APIs)",Engineering,162000,Active,2019-11-12
1006,Lucas Moreau,Security Researcher,Infosec,138000,Active,2021-09-01
1007,Amara Okafor,Frontend Engineer,Engineering,115000,On Leave,2022-06-14
1008,Taro Yamada,QA Lead,Quality,108000,Active,2020-04-18
1009,Chloe Dubois,Content Strategist,Marketing,88000,Active,2023-02-01
1010,Siddharth Rao,Full Stack Engineer,Engineering,122000,Active,2022-10-15
1011,Nadia Kassem,Financial Analyst,Finance,97000,Active,2021-12-05
1012,Mateo Silva,"Site Reliability, EMEA",Infrastructure,126000,Active,2023-01-22
1013,Zoe Washington,People Ops Lead,HR,95000,Active,2020-02-14
1014,Liam O'Connor,Technical Writer,Documentation,82000,Active,2022-08-30
1015,Ananya Sharma,Machine Learning Engineer,AI Labs,155000,Active,2021-07-19`;

  // --- DOM Elements ---
  let els = {};

  function initElements() {
    els = {
      // Containers
      dropZone: document.getElementById('csvDropZone'),
      fileInput: document.getElementById('csvFileInput'),
      viewsContainer: document.getElementById('csvViewsContainer'),
      infoBar: document.getElementById('csvInfoBar'),
      activeFiltersBar: document.getElementById('csvActiveFiltersBar'),
      filterChips: document.getElementById('csvFilterChips'),
      tableHead: document.getElementById('csvTableHead'),
      tableBody: document.getElementById('csvTableBody'),
      loadingOverlay: document.getElementById('csvLoadingOverlay'),
      loadingTitle: document.getElementById('csvLoadingTitle'),
      loadingSubtitle: document.getElementById('csvLoadingSubtitle'),
      toastContainer: document.getElementById('csvToastContainer'),
      filterPopover: document.getElementById('csvFilterPopover'),
      filterPopoverInput: document.getElementById('csvFilterPopoverInput'),
      filterPopoverApply: document.getElementById('csvFilterPopoverApply'),
      filterPopoverClear: document.getElementById('csvFilterPopoverClear'),
      filterPopoverClose: document.getElementById('csvFilterPopoverClose'),
      filterPopoverColName: document.getElementById('csvFilterPopoverColName'),

      // Buttons & Controls
      btnImportFile: document.getElementById('btnImportFile'),
      btnLoadSample: document.getElementById('btnLoadSample'),
      btnDropChooseFile: document.getElementById('btnDropChooseFile'),
      btnDropSample: document.getElementById('btnDropSample'),
      btnViewGrid: document.getElementById('btnViewGrid'),
      btnViewStats: document.getElementById('btnViewStats'),
      btnExportDropdown: document.getElementById('btnExportDropdown'),
      exportMenu: document.getElementById('exportMenu'),
      btnClearData: document.getElementById('btnClearData'),
      btnResetFilters: document.getElementById('btnResetFilters'),
      headerToggleBtn: document.getElementById('headerToggleBtn'),

      // Search & Pagination
      searchInput: document.getElementById('csvSearchInput'),
      searchClear: document.getElementById('csvSearchClear'),
      pageSizeSelect: document.getElementById('csvPageSizeSelect'),
      pagePrevBtn: document.getElementById('csvPagePrevBtn'),
      pageNextBtn: document.getElementById('csvPageNextBtn'),
      pageInfo: document.getElementById('csvPageInfo'),
      filteredCountDisplay: document.getElementById('csvFilteredCountDisplay'),

      // Info Bar elements
      infoFileName: document.getElementById('infoFileName'),
      infoFileSize: document.getElementById('infoFileSize'),
      infoTotalRows: document.getElementById('infoTotalRows'),
      infoTotalCols: document.getElementById('infoTotalCols'),
      infoDelimiter: document.getElementById('infoDelimiter'),

      // Panes
      paneGrid: document.getElementById('paneGrid'),
      paneStats: document.getElementById('paneStats'),

      // Stats Elements
      statTotalRows: document.getElementById('statTotalRows'),
      statTotalCols: document.getElementById('statTotalCols'),
      statEmptyCells: document.getElementById('statEmptyCells'),
      statDuplicateRows: document.getElementById('statDuplicateRows'),
      statColTableBody: document.getElementById('statColTableBody')
    };
  }

  // --- CSV Parser (RFC 4180 Compliant + Robust Edge Cases) ---
  function parseCSV(text, options = {}) {
    // 1. Strip UTF-8 BOM
    if (text.charCodeAt(0) === 0xFEFF) {
      text = text.slice(1);
    }

    // 2. Delimiter detection
    let delimiter = options.delimiter;
    if (!delimiter) {
      delimiter = detectDelimiter(text);
    }

    const rows = [];
    let currentRow = [];
    let currentField = '';
    let insideQuotes = false;
    let i = 0;
    const len = text.length;

    while (i < len) {
      const char = text[i];

      if (insideQuotes) {
        if (char === '"') {
          if (i + 1 < len && text[i + 1] === '"') {
            currentField += '"';
            i += 2;
            continue;
          } else {
            insideQuotes = false;
            i++;
            continue;
          }
        } else {
          currentField += char;
          i++;
          continue;
        }
      } else {
        if (char === '"') {
          insideQuotes = true;
          i++;
          continue;
        } else if (char === delimiter) {
          currentRow.push(currentField);
          currentField = '';
          i++;
          continue;
        } else if (char === '\r') {
          if (i + 1 < len && text[i + 1] === '\n') {
            i++;
          }
          currentRow.push(currentField);
          rows.push(currentRow);
          currentRow = [];
          currentField = '';
          i++;
          continue;
        } else if (char === '\n') {
          currentRow.push(currentField);
          rows.push(currentRow);
          currentRow = [];
          currentField = '';
          i++;
          continue;
        } else {
          currentField += char;
          i++;
          continue;
        }
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      rows.push(currentRow);
    }

    // If final row is empty due to trailing newline, remove it
    if (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
      rows.pop();
    }

    return { rows, delimiter };
  }

  function detectDelimiter(sampleText) {
    const delimiters = [',', '\t', ';', '|'];
    const lines = sampleText.split(/\r\n|\n|\r/).filter(l => l.trim().length > 0).slice(0, 15);
    if (lines.length === 0) return ',';

    let bestDelimiter = ',';
    let bestScore = -1;

    for (const delim of delimiters) {
      const counts = [];
      for (const line of lines) {
        let count = 0;
        let inQuotes = false;
        for (let j = 0; j < line.length; j++) {
          if (line[j] === '"') inQuotes = !inQuotes;
          else if (line[j] === delim && !inQuotes) count++;
        }
        counts.push(count);
      }

      const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
      if (avg > 0) {
        const allEqual = counts.every(c => c === counts[0]);
        const score = (avg * 10) + (allEqual ? 100 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestDelimiter = delim;
        }
      }
    }

    return bestDelimiter;
  }

  // --- Export Utility ---
  function exportCSV(headers, rows, options = {}) {
    const delimiter = options.delimiter || ',';
    const sanitizeFormula = options.sanitizeFormula !== false;

    function formatCell(val) {
      if (val === null || val === undefined) return '';
      let str = String(val);

      // Formula injection defense: prepend single quote if starting with formula triggers
      if (sanitizeFormula && /^[\=\+\-\@\t\r]/.test(str)) {
        str = "'" + str;
      }

      if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        str = '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    }

    const lines = [];
    if (headers && headers.length > 0) {
      lines.push(headers.map(formatCell).join(delimiter));
    }
    for (const row of rows) {
      lines.push(row.map(formatCell).join(delimiter));
    }
    return lines.join('\r\n');
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  // --- Formatting Helpers ---
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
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

  function showToast(message, type = 'info') {
    if (!els.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `csv-toast csv-toast-${type}`;
    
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
    }, 3200);
  }

  // --- Dataset Loading & Ingestion ---
  function loadDataset(text, fileName = 'dataset.csv', fileSize = 0) {
    const rowEstimate = text ? text.split(/\r\n|\n/).length : 0;
    const sub = rowEstimate > 1000 ? `Parsing approx. ${rowEstimate.toLocaleString()} rows` : 'Parsing file contents';

    runWithProgress('Processing file...', sub, () => {
      state.rawText = text;
      state.fileName = fileName;
      state.fileSize = fileSize || text.length;

      const parsed = parseCSV(text);
      state.detectedDelimiter = parsed.delimiter;
      state.delimiter = parsed.delimiter;

      if (parsed.rows.length === 0) {
        throw new Error('The imported file is empty.');
      }

      // Determine max column count to equalize rows
      let maxCols = 0;
      for (const r of parsed.rows) {
        if (r.length > maxCols) maxCols = r.length;
      }

      // Equalize row length so every row has maxCols
      const normalizedRows = parsed.rows.map(row => {
        if (row.length < maxCols) {
          return row.concat(new Array(maxCols - row.length).fill(''));
        }
        return row;
      });

      if (state.hasHeader && normalizedRows.length > 1) {
        state.headers = normalizedRows[0].map((h, idx) => (h.trim() !== '' ? h.trim() : `Column_${idx + 1}`));
        state.rawRows = normalizedRows.slice(1);
      } else {
        state.headers = Array.from({ length: maxCols }, (_, idx) => `Column_${idx + 1}`);
        state.rawRows = normalizedRows;
      }

      // Reset pipeline state
      state.columnFilters = {};
      state.globalSearch = '';
      state.sortColumn = null;
      state.sortDirection = 'asc';
      state.currentPage = 1;
      state.activeView = 'grid';
      statsComputed = false;

      if (els.searchInput) els.searchInput.value = '';
      if (els.searchClear) els.searchClear.style.display = 'none';

      // Update UI
      updateInfoBar();
      computeStatistics(true);
      renderActiveFilters();
      renderTableHeaders();
      renderCurrentPage();

      // Switch visible view
      if (els.dropZone) els.dropZone.style.display = 'none';
      if (els.viewsContainer) els.viewsContainer.style.display = 'flex';
      switchView('grid');

      showToast(`Loaded ${state.rawRows.length} rows (${state.headers.length} columns) successfully.`, 'success');
    }).catch(err => {
      showToast(err.message || 'Failed to parse CSV file.', 'error');
    });
  }

  // --- Processing Indicator Management (Delayed to prevent flickering) ---
  let loadingTimer = null;
  let activeOperationId = 0;

  function showProcessingIndicator(title = 'Processing Dataset...', subtitle = 'Please wait a moment') {
    activeOperationId++;
    const currentOpId = activeOperationId;

    if (loadingTimer) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }

    // Set text immediately so it's ready when rendered
    if (els.loadingTitle) els.loadingTitle.textContent = title;
    if (els.loadingSubtitle) els.loadingSubtitle.textContent = subtitle;

    // Show indicator only if the operation takes longer than 180ms
    loadingTimer = setTimeout(() => {
      if (currentOpId === activeOperationId && els.loadingOverlay) {
        els.loadingOverlay.classList.add('active');
      }
    }, 180);
  }

  function hideProcessingIndicator() {
    activeOperationId++;
    if (loadingTimer) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }
    if (els.loadingOverlay) {
      els.loadingOverlay.classList.remove('active');
    }
  }

  /**
   * Helper to execute expensive work with a repaint yield so the processing indicator
   * can render smoothly without locking the browser UI before the task starts.
   */
  function runWithProgress(title, subtitle, taskFn) {
    showProcessingIndicator(title, subtitle);
    return new Promise((resolve, reject) => {
      // Yield to main browser event loop and rendering engine
      setTimeout(() => {
        try {
          const result = taskFn();
          resolve(result);
        } catch (err) {
          reject(err);
        } finally {
          hideProcessingIndicator();
        }
      }, 20);
    });
  }

  // --- Pipeline: Filtering, Searching, Sorting ---
  function getFilteredRows() {
    let rows = state.rawRows;

    // 1. Column filters
    const activeColIndices = Object.keys(state.columnFilters);
    if (activeColIndices.length > 0) {
      rows = rows.filter(row => {
        for (const colIdx of activeColIndices) {
          const filterVal = state.columnFilters[colIdx].toLowerCase();
          const cellVal = String(row[colIdx] || '').toLowerCase();
          if (!cellVal.includes(filterVal)) {
            return false;
          }
        }
        return true;
      });
    }

    // 2. Global search
    if (state.globalSearch) {
      const q = state.globalSearch.toLowerCase();
      rows = rows.filter(row => {
        for (let j = 0; j < row.length; j++) {
          if (String(row[j] || '').toLowerCase().includes(q)) {
            return true;
          }
        }
        return false;
      });
    }

    // 3. Sorting
    if (state.sortColumn !== null) {
      const colIdx = state.sortColumn;
      const dir = state.sortDirection === 'asc' ? 1 : -1;
      
      // Determine if column is predominantly numeric
      const colStat = state.columnStats[colIdx];
      const isNum = colStat && colStat.detectedType === 'number';

      rows = [...rows].sort((a, b) => {
        const valA = a[colIdx] || '';
        const valB = b[colIdx] || '';

        // Empty values always go to the bottom
        if (valA === '' && valB === '') return 0;
        if (valA === '') return 1;
        if (valB === '') return -1;

        if (isNum) {
          const numA = Number(valA);
          const numB = Number(valB);
          if (!isNaN(numA) && !isNaN(numB)) {
            return (numA - numB) * dir;
          }
        }
        return valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' }) * dir;
      });
    }

    return rows;
  }

  // --- Rendering Functions ---
  function updateInfoBar() {
    if (els.infoFileName) els.infoFileName.textContent = state.fileName;
    if (els.infoFileSize) els.infoFileSize.textContent = formatBytes(state.fileSize);
    if (els.infoTotalRows) els.infoTotalRows.textContent = state.rawRows.length.toLocaleString();
    if (els.infoTotalCols) els.infoTotalCols.textContent = state.headers.length.toLocaleString();
    if (els.infoDelimiter) {
      let delimName = state.delimiter;
      if (state.delimiter === ',') delimName = 'Comma (,)';
      else if (state.delimiter === '\t') delimName = 'Tab (\\t)';
      else if (state.delimiter === ';') delimName = 'Semicolon (;)';
      else if (state.delimiter === '|') delimName = 'Pipe (|)';
      els.infoDelimiter.textContent = delimName;
    }
  }

  function renderTableHeaders() {
    if (!els.tableHead) return;
    let html = '<tr><th class="col-row-num">#</th>';

    state.headers.forEach((h, idx) => {
      const isSorted = state.sortColumn === idx;
      let sortIcon = '&#8645;'; // up/down arrows
      if (isSorted) {
        sortIcon = state.sortDirection === 'asc' ? '&#9650;' : '&#9660;';
      }
      const isFiltered = !!state.columnFilters[idx];

      html += `
        <th data-col-index="${idx}">
          <div class="csv-th-content">
            <div class="csv-th-title" onclick="window.MoyrixCSV.handleSortClick(${idx})">
              <span>${escapeHtml(h)}</span>
              <span class="csv-sort-indicator ${isSorted ? 'active' : ''}">${sortIcon}</span>
            </div>
            <button type="button" class="csv-col-filter-btn ${isFiltered ? 'active' : ''}" 
                    title="Filter column '${escapeHtml(h)}'"
                    onclick="window.MoyrixCSV.openColumnFilter(event, ${idx})">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
            </button>
          </div>
        </th>
      `;
    });

    html += '</tr>';
    els.tableHead.innerHTML = html;
  }

  function renderCurrentPage() {
    const filteredRows = getFilteredRows();
    const totalFiltered = filteredRows.length;
    const totalPages = Math.ceil(totalFiltered / state.pageSize) || 1;

    if (state.currentPage > totalPages) {
      state.currentPage = totalPages;
    }

    const startIdx = (state.currentPage - 1) * state.pageSize;
    const endIdx = Math.min(startIdx + state.pageSize, totalFiltered);
    const pageRows = filteredRows.slice(startIdx, endIdx);

    // Update pagination controls
    if (els.filteredCountDisplay) {
      if (totalFiltered !== state.rawRows.length) {
        els.filteredCountDisplay.textContent = `Showing ${startIdx + 1}–${endIdx} of ${totalFiltered.toLocaleString()} (filtered from ${state.rawRows.length.toLocaleString()})`;
      } else {
        els.filteredCountDisplay.textContent = `Showing ${startIdx + 1}–${endIdx} of ${totalFiltered.toLocaleString()} rows`;
      }
    }

    if (els.pageInfo) {
      els.pageInfo.textContent = `Page ${state.currentPage} of ${totalPages}`;
    }

    if (els.pagePrevBtn) els.pagePrevBtn.disabled = state.currentPage <= 1;
    if (els.pageNextBtn) els.pageNextBtn.disabled = state.currentPage >= totalPages;

    // Render table rows
    if (!els.tableBody) return;
    if (pageRows.length === 0) {
      els.tableBody.innerHTML = `
        <tr>
          <td colspan="${state.headers.length + 1}" style="text-align: center; padding: 48px; color: var(--text-muted);">
            No matching rows found. Try adjusting your search query or column filters.
          </td>
        </tr>
      `;
      return;
    }

    let rowsHtml = '';
    pageRows.forEach((row, rowIdx) => {
      const rowNum = startIdx + rowIdx + 1;
      rowsHtml += `<tr><td class="col-row-num">${rowNum}</td>`;

      for (let c = 0; c < state.headers.length; c++) {
        const val = row[c];
        if (val === null || val === undefined || val === '') {
          rowsHtml += '<td><span class="cell-empty">&lt;empty&gt;</span></td>';
        } else {
          rowsHtml += `<td title="${escapeHtml(val)}">${escapeHtml(val)}</td>`;
        }
      }
      rowsHtml += '</tr>';
    });

    els.tableBody.innerHTML = rowsHtml;
  }

  function renderActiveFilters() {
    if (!els.activeFiltersBar || !els.filterChips) return;
    const activeColIndices = Object.keys(state.columnFilters);

    if (activeColIndices.length === 0 && !state.globalSearch) {
      els.activeFiltersBar.classList.remove('active');
      return;
    }

    els.activeFiltersBar.classList.add('active');
    let chipsHtml = '';

    if (state.globalSearch) {
      chipsHtml += `
        <div class="csv-filter-chip">
          <span>Search: <strong>"${escapeHtml(state.globalSearch)}"</strong></span>
          <button type="button" onclick="window.MoyrixCSV.clearGlobalSearch()" title="Remove search filter">&times;</button>
        </div>
      `;
    }

    activeColIndices.forEach(colIdx => {
      const headerName = state.headers[colIdx] || `Col ${Number(colIdx) + 1}`;
      const filterVal = state.columnFilters[colIdx];
      chipsHtml += `
        <div class="csv-filter-chip">
          <span>${escapeHtml(headerName)}: <strong>"${escapeHtml(filterVal)}"</strong></span>
          <button type="button" onclick="window.MoyrixCSV.removeColumnFilter(${colIdx})" title="Remove filter">&times;</button>
        </div>
      `;
    });

    els.filterChips.innerHTML = chipsHtml;
  }

  // --- Statistics Computation ---
  let statsComputed = false;

  function computeStatistics(forceRecalculate = false) {
    if (statsComputed && !forceRecalculate) return Promise.resolve();

    const numCols = state.headers.length;
    const numRows = state.rawRows.length;
    const subtitle = `Analyzing ${numRows.toLocaleString()} rows and ${numCols.toLocaleString()} columns`;

    const calculate = () => {
      let totalEmptyCells = 0;

      // Detect duplicate rows using Set of joined values (sample max 25,000 for fast responsiveness)
      const rowSet = new Set();
      let duplicateCount = 0;
      const checkLimit = Math.min(numRows, 25000);

      for (let r = 0; r < checkLimit; r++) {
        const key = state.rawRows[r].join('\u001F');
        if (rowSet.has(key)) {
          duplicateCount++;
        } else {
          rowSet.add(key);
        }
      }

      state.columnStats = [];

      for (let c = 0; c < numCols; c++) {
        let emptyCount = 0;
        let isNumeric = true;
        let isBoolean = true;
        let isDate = true;
        const uniqueSet = new Set();

        for (let r = 0; r < numRows; r++) {
          const val = state.rawRows[r][c];
          if (val === null || val === undefined || val === '') {
            emptyCount++;
            totalEmptyCells++;
            continue;
          }

          if (uniqueSet.size < 5000) {
            uniqueSet.add(val);
          }

          const trimmed = String(val).trim();
          if (isNumeric) {
            if (isNaN(Number(trimmed)) || trimmed === '') isNumeric = false;
          }
          if (isBoolean) {
            const lower = trimmed.toLowerCase();
            if (lower !== 'true' && lower !== 'false' && lower !== '1' && lower !== '0' && lower !== 'yes' && lower !== 'no') {
              isBoolean = false;
            }
          }
          if (isDate) {
            if (trimmed.length < 4 || isNaN(Date.parse(trimmed)) || !isNaN(Number(trimmed))) {
              isDate = false;
            }
          }
        }

        const nonEmptyCount = numRows - emptyCount;
        let detectedType = 'text';
        if (nonEmptyCount === 0) detectedType = 'empty';
        else if (isNumeric) detectedType = 'number';
        else if (isBoolean) detectedType = 'boolean';
        else if (isDate) detectedType = 'date';

        state.columnStats.push({
          colIndex: c,
          name: state.headers[c],
          nonEmpty: nonEmptyCount,
          empty: emptyCount,
          uniqueCount: uniqueSet.size,
          detectedType
        });
      }

      // Populate Overview Stats
      if (els.statTotalRows) els.statTotalRows.textContent = numRows.toLocaleString();
      if (els.statTotalCols) els.statTotalCols.textContent = numCols.toLocaleString();
      if (els.statEmptyCells) {
        const pct = numRows * numCols > 0 ? ((totalEmptyCells / (numRows * numCols)) * 100).toFixed(1) : 0;
        els.statEmptyCells.textContent = `${totalEmptyCells.toLocaleString()} (${pct}%)`;
      }
      if (els.statDuplicateRows) {
        els.statDuplicateRows.textContent = duplicateCount > 0 ? duplicateCount.toLocaleString() : 'None detected';
      }

      // Populate Column Stats Table
      if (els.statColTableBody) {
        let tbodyHtml = '';
        state.columnStats.forEach((cs, i) => {
          tbodyHtml += `
            <tr>
              <td style="font-family: var(--font-mono); color: var(--text-muted);">${i + 1}</td>
              <td style="font-weight: 600; color: var(--text-primary);">${escapeHtml(cs.name)}</td>
              <td><span class="type-badge type-${cs.detectedType}">${cs.detectedType}</span></td>
              <td>${cs.nonEmpty.toLocaleString()}</td>
              <td>${cs.empty.toLocaleString()}</td>
              <td>${cs.uniqueCount.toLocaleString()}${cs.uniqueCount >= 5000 ? '+' : ''}</td>
            </tr>
          `;
        });
        els.statColTableBody.innerHTML = tbodyHtml;
      }

      statsComputed = true;
    };

    if (numRows > 15000) {
      return runWithProgress('Calculating statistics...', subtitle, calculate);
    } else {
      calculate();
      return Promise.resolve();
    }
  }

  function switchView(viewName) {
    state.activeView = viewName;
    if (viewName === 'grid') {
      if (els.btnViewGrid) els.btnViewGrid.classList.add('csv-btn-primary');
      if (els.btnViewStats) els.btnViewStats.classList.remove('csv-btn-primary');
      if (els.paneGrid) els.paneGrid.classList.add('active');
      if (els.paneStats) els.paneStats.classList.remove('active');
    } else {
      if (els.btnViewStats) els.btnViewStats.classList.add('csv-btn-primary');
      if (els.btnViewGrid) els.btnViewGrid.classList.remove('csv-btn-primary');
      if (els.paneStats) els.paneStats.classList.add('active');
      if (els.paneGrid) els.paneGrid.classList.remove('active');

      if (!statsComputed) {
        computeStatistics();
      }
    }
  }

  // --- Column Filter Popover Logic ---
  let activeFilterColIndex = null;

  function openColumnFilter(event, colIdx) {
    event.stopPropagation();
    activeFilterColIndex = colIdx;
    const headerName = state.headers[colIdx];
    if (els.filterPopoverColName) {
      els.filterPopoverColName.textContent = `Filter: ${headerName}`;
    }

    const currentVal = state.columnFilters[colIdx] || '';
    if (els.filterPopoverInput) {
      els.filterPopoverInput.value = currentVal;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    if (els.filterPopover) {
      els.filterPopover.style.top = `${rect.bottom + window.scrollY + 6}px`;
      els.filterPopover.style.left = `${Math.min(rect.left + window.scrollX - 100, window.innerWidth - 270)}px`;
      els.filterPopover.classList.add('active');
      setTimeout(() => {
        if (els.filterPopoverInput) els.filterPopoverInput.focus();
      }, 50);
    }
  }

  function applyColumnFilter() {
    if (activeFilterColIndex === null) return;
    const val = els.filterPopoverInput ? els.filterPopoverInput.value.trim() : '';
    if (val) {
      state.columnFilters[activeFilterColIndex] = val;
    } else {
      delete state.columnFilters[activeFilterColIndex];
    }
    closeColumnFilter();
    state.currentPage = 1;
    renderActiveFilters();

    const rowCount = state.rawRows.length;
    if (rowCount > 20000) {
      runWithProgress('Filtering dataset...', `Filtering ${rowCount.toLocaleString()} rows`, () => {
        renderTableHeaders();
        renderCurrentPage();
      });
    } else {
      renderTableHeaders();
      renderCurrentPage();
    }
  }

  function clearActiveColumnFilter() {
    if (activeFilterColIndex !== null) {
      delete state.columnFilters[activeFilterColIndex];
      closeColumnFilter();
      state.currentPage = 1;
      renderActiveFilters();

      const rowCount = state.rawRows.length;
      if (rowCount > 20000) {
        runWithProgress('Filtering dataset...', `Filtering ${rowCount.toLocaleString()} rows`, () => {
          renderTableHeaders();
          renderCurrentPage();
        });
      } else {
        renderTableHeaders();
        renderCurrentPage();
      }
    }
  }

  function closeColumnFilter() {
    activeFilterColIndex = null;
    if (els.filterPopover) {
      els.filterPopover.classList.remove('active');
    }
  }

  // --- Event Bindings ---
  function bindEvents() {
    // File Input
    if (els.btnImportFile && els.fileInput) {
      els.btnImportFile.addEventListener('click', () => els.fileInput.click());
    }

    if (els.fileInput) {
      els.fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          loadDataset(event.target.result, file.name, file.size);
        };
        reader.onerror = () => {
          showToast('Failed to read the selected file.', 'error');
        };
        reader.readAsText(file);
        els.fileInput.value = '';
      });
    }

    // Drag and Drop Zone (Only trigger file input when clicking directly on dropZone or elements not in action buttons)
    if (els.dropZone) {
      els.dropZone.addEventListener('click', (e) => {
        // If the user clicked on an interactive button or inside .csv-drop-actions, do not trigger file input
        if (e.target.closest('.csv-drop-actions') || e.target.closest('button')) {
          return;
        }
        if (els.fileInput) els.fileInput.click();
      });

      ['dragenter', 'dragover'].forEach(name => {
        els.dropZone.addEventListener(name, (e) => {
          e.preventDefault();
          e.stopPropagation();
          els.dropZone.classList.add('dragover');
        });
      });

      ['dragleave', 'drop'].forEach(name => {
        els.dropZone.addEventListener(name, (e) => {
          e.preventDefault();
          e.stopPropagation();
          els.dropZone.classList.remove('dragover');
        });
      });

      els.dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
          const file = files[0];
          const reader = new FileReader();
          reader.onload = (event) => {
            loadDataset(event.target.result, file.name, file.size);
          };
          reader.onerror = () => {
            showToast('Failed to read the dropped file.', 'error');
          };
          reader.readAsText(file);
        }
      });
    }

    // Dropzone explicit Choose File button
    if (els.btnDropChooseFile && els.fileInput) {
      els.btnDropChooseFile.addEventListener('click', (e) => {
        e.stopPropagation();
        els.fileInput.click();
      });
    }

    // Dropzone explicit Sample Data button
    if (els.btnDropSample) {
      els.btnDropSample.addEventListener('click', (e) => {
        e.stopPropagation();
        loadDataset(SAMPLE_CSV, 'sample_employees.csv', SAMPLE_CSV.length);
      });
    }

    // Toolbar Load Sample Button
    if (els.btnLoadSample) {
      els.btnLoadSample.addEventListener('click', (e) => {
        e.stopPropagation();
        loadDataset(SAMPLE_CSV, 'sample_employees.csv', SAMPLE_CSV.length);
      });
    }

    // View toggles
    if (els.btnViewGrid) {
      els.btnViewGrid.addEventListener('click', () => switchView('grid'));
    }
    if (els.btnViewStats) {
      els.btnViewStats.addEventListener('click', () => switchView('stats'));
    }

    // Search Input
    if (els.searchInput) {
      let searchTimeout = null;
      els.searchInput.addEventListener('input', (e) => {
        const q = e.target.value.trim();
        state.globalSearch = q;
        if (els.searchClear) {
          els.searchClear.style.display = q ? 'block' : 'none';
        }
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          state.currentPage = 1;
          renderActiveFilters();
          renderCurrentPage();
        }, 120);
      });
    }

    if (els.searchClear) {
      els.searchClear.addEventListener('click', () => {
        if (els.searchInput) els.searchInput.value = '';
        els.searchClear.style.display = 'none';
        state.globalSearch = '';
        state.currentPage = 1;
        renderActiveFilters();
        renderCurrentPage();
      });
    }

    // Page Size Select
    if (els.pageSizeSelect) {
      els.pageSizeSelect.addEventListener('change', (e) => {
        state.pageSize = parseInt(e.target.value, 10) || 50;
        state.currentPage = 1;
        renderCurrentPage();
      });
    }

    // Pagination buttons
    if (els.pagePrevBtn) {
      els.pagePrevBtn.addEventListener('click', () => {
        if (state.currentPage > 1) {
          state.currentPage--;
          renderCurrentPage();
        }
      });
    }

    if (els.pageNextBtn) {
      els.pageNextBtn.addEventListener('click', () => {
        const totalFiltered = getFilteredRows().length;
        const totalPages = Math.ceil(totalFiltered / state.pageSize) || 1;
        if (state.currentPage < totalPages) {
          state.currentPage++;
          renderCurrentPage();
        }
      });
    }

    // Clear Data / Reset
    if (els.btnClearData) {
      els.btnClearData.addEventListener('click', () => {
        if (confirm('Clear the current dataset and reset the workspace?')) {
          resetWorkspace();
        }
      });
    }

    // Reset Filters
    if (els.btnResetFilters) {
      els.btnResetFilters.addEventListener('click', () => {
        state.columnFilters = {};
        state.globalSearch = '';
        state.sortColumn = null;
        state.sortDirection = 'asc';
        state.currentPage = 1;
        if (els.searchInput) els.searchInput.value = '';
        if (els.searchClear) els.searchClear.style.display = 'none';
        renderActiveFilters();
        renderTableHeaders();
        renderCurrentPage();
        showToast('All filters and sorts have been reset.', 'info');
      });
    }

    // Toggle Header Mode
    if (els.headerToggleBtn) {
      els.headerToggleBtn.addEventListener('click', () => {
        state.hasHeader = !state.hasHeader;
        els.headerToggleBtn.textContent = state.hasHeader ? 'Header: Row 1' : 'Header: None';
        if (state.rawText) {
          loadDataset(state.rawText, state.fileName, state.fileSize);
        }
      });
    }

    // Export Dropdown Toggle
    if (els.btnExportDropdown && els.exportMenu) {
      els.btnExportDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
        els.exportMenu.classList.toggle('active');
      });

      document.addEventListener('click', () => {
        els.exportMenu.classList.remove('active');
      });
    }

    // Popover controls
    if (els.filterPopoverApply) {
      els.filterPopoverApply.addEventListener('click', applyColumnFilter);
    }
    if (els.filterPopoverClear) {
      els.filterPopoverClear.addEventListener('click', clearActiveColumnFilter);
    }
    if (els.filterPopoverClose) {
      els.filterPopoverClose.addEventListener('click', closeColumnFilter);
    }
    if (els.filterPopoverInput) {
      els.filterPopoverInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyColumnFilter();
        else if (e.key === 'Escape') closeColumnFilter();
      });
    }
    document.addEventListener('click', (e) => {
      if (els.filterPopover && !els.filterPopover.contains(e.target) && !e.target.closest('.csv-col-filter-btn')) {
        closeColumnFilter();
      }
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && state.rawRows.length > 0) {
        if (document.activeElement !== els.searchInput) {
          e.preventDefault();
          if (els.searchInput) {
            els.searchInput.focus();
            els.searchInput.select();
          }
        }
      }
    });
  }

  function resetWorkspace() {
    state.rawText = '';
    state.fileName = '';
    state.fileSize = 0;
    state.headers = [];
    state.rawRows = [];
    state.columnFilters = {};
    state.globalSearch = '';
    state.sortColumn = null;
    state.currentPage = 1;
    statsComputed = false;
    hideProcessingIndicator();

    if (els.viewsContainer) els.viewsContainer.style.display = 'none';
    if (els.dropZone) els.dropZone.style.display = 'flex';
    if (els.searchInput) els.searchInput.value = '';
    if (els.searchClear) els.searchClear.style.display = 'none';
    if (els.tableHead) els.tableHead.innerHTML = '';
    if (els.tableBody) els.tableBody.innerHTML = '';
    closeColumnFilter();
    showToast('Workspace reset to empty state.', 'info');
  }

  // --- Global Public API (attached to window for inline onclicks) ---
  window.MoyrixCSV = {
    handleSortClick: function (colIdx) {
      if (state.sortColumn === colIdx) {
        if (state.sortDirection === 'asc') {
          state.sortDirection = 'desc';
        } else {
          state.sortColumn = null;
          state.sortDirection = 'asc';
        }
      } else {
        state.sortColumn = colIdx;
        state.sortDirection = 'asc';
      }

      const colName = state.headers[colIdx] || `Column ${colIdx + 1}`;
      const rowCount = state.rawRows.length;
      const subtitle = rowCount > 1000 ? `Sorting ${rowCount.toLocaleString()} rows by ${colName}` : `Sorting by ${colName}`;

      if (rowCount > 10000) {
        runWithProgress('Sorting dataset...', subtitle, () => {
          renderTableHeaders();
          renderCurrentPage();
        });
      } else {
        renderTableHeaders();
        renderCurrentPage();
      }
    },

    openColumnFilter: openColumnFilter,

    removeColumnFilter: function (colIdx) {
      delete state.columnFilters[colIdx];
      state.currentPage = 1;
      renderActiveFilters();

      const rowCount = state.rawRows.length;
      if (rowCount > 20000) {
        runWithProgress('Filtering dataset...', `Updating ${rowCount.toLocaleString()} rows`, () => {
          renderTableHeaders();
          renderCurrentPage();
        });
      } else {
        renderTableHeaders();
        renderCurrentPage();
      }
    },

    clearGlobalSearch: function () {
      state.globalSearch = '';
      if (els.searchInput) els.searchInput.value = '';
      if (els.searchClear) els.searchClear.style.display = 'none';
      state.currentPage = 1;
      renderActiveFilters();

      const rowCount = state.rawRows.length;
      if (rowCount > 20000) {
        runWithProgress('Filtering dataset...', `Clearing search filter`, () => {
          renderCurrentPage();
        });
      } else {
        renderCurrentPage();
      }
    },

    // Export Options
    exportDataset: function (target, format) {
      if (state.rawRows.length === 0) {
        showToast('No dataset available to export.', 'error');
        return;
      }

      const targetLabel = target === 'original' ? 'original dataset' : 'filtered dataset';
      const ext = format === 'tsv' ? 'tsv' : 'csv';
      const delimiter = format === 'tsv' ? '\t' : ',';
      const baseName = state.fileName ? state.fileName.replace(/\.[^/.]+$/, '') : 'export';
      const outputFilename = `${baseName}_${target}.${ext}`;

      runWithProgress('Preparing export...', `Formatting ${targetLabel} as .${ext}`, () => {
        let rowsToExport = [];
        if (target === 'original') {
          rowsToExport = state.rawRows;
        } else {
          rowsToExport = getFilteredRows();
        }

        const content = exportCSV(state.headers, rowsToExport, {
          delimiter: delimiter,
          sanitizeFormula: true
        });

        const mimeType = format === 'tsv' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8';
        downloadBlob(content, outputFilename, mimeType);
        showToast(`Exported ${rowsToExport.length.toLocaleString()} rows to ${outputFilename}`, 'success');
      }).catch(err => {
        showToast('Export failed: ' + (err.message || 'Unknown error'), 'error');
      });
    }
  };

  // --- Auto-Initialize on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    initElements();
    bindEvents();
  });
})();
