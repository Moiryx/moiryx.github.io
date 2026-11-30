/**
 * SVGLab - Modern Browser-Native Vector SVG Studio
 * 100% Client-Side Processing • Safe SVG Sanitization • Optimization • Inspection • Sprites
 * Moiryx Labs (moiryx.github.io)
 */

(function () {
  'use strict';

  // --- Sample SVGs ---
  const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <!-- SVGLab Sample Vector Graphic -->
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8b80f9" stop-opacity="1" />
      <stop offset="100%" stop-color="#6355d8" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="grad2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="100%" stop-color="#8b80f9" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <rect width="400" height="400" rx="40" fill="#0c0e17" />
  
  <g id="decorations" opacity="0.3">
    <circle cx="200" cy="200" r="140" fill="none" stroke="#282e42" stroke-width="2" stroke-dasharray="6 6" />
    <circle cx="200" cy="200" r="110" fill="none" stroke="#282e42" stroke-width="1.5" />
    <line x1="60" y1="200" x2="340" y2="200" stroke="#1e2230" stroke-width="1" />
    <line x1="200" y1="60" x2="200" y2="340" stroke="#1e2230" stroke-width="1" />
  </g>

  <!-- Core Lab Shapes -->
  <g id="main-group" filter="url(#glow)">
    <!-- Central Hex Shield -->
    <polygon id="hex-shield" points="200,90 280,136 280,228 200,274 120,228 120,136" fill="url(#grad1)" />
    
    <!-- Inner Accent Diamond -->
    <polygon id="inner-gem" points="200,120 250,182 200,244 150,182" fill="url(#grad2)" opacity="0.9" />
    
    <!-- Vector Spark Curves -->
    <path id="spark-curve-1" d="M 200 135 C 225 160 225 204 200 229 C 175 204 175 160 200 135 Z" fill="#ffffff" opacity="0.95" />
    <path id="orbital-arc" d="M 110 200 A 90 90 0 0 1 290 200" fill="none" stroke="#f3f4f8" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 12" />
  </g>

  <!-- Orbiting Satellites -->
  <g id="satellites">
    <circle id="sat-1" cx="110" cy="200" r="7" fill="#c4b5fd" />
    <circle id="sat-2" cx="290" cy="200" r="7" fill="#8b80f9" />
    <circle id="core-dot" cx="200" cy="182" r="5" fill="#090a0f" />
  </g>

  <text x="200" y="325" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#a2aabf" text-anchor="middle" letter-spacing="3">SVGLAB VECTOR STUDIO</text>
  <text x="200" y="348" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#69738d" text-anchor="middle" letter-spacing="1">100% CLIENT-SIDE &#8226; ZERO TELEMETRY</text>
</svg>`;

  // --- Security Sanitizer ---
  // Comprehensive, client-side, DOM-based sanitizer that disables scripts, external references, and inline event handlers
  const UNSAFE_TAGS = new Set([
    'script', 'iframe', 'object', 'embed', 'applet', 'meta', 'link', 'base', 'frame', 'frameset', 'html', 'body'
  ]);

  const DANGEROUS_URI_SCHEMES = ['javascript:', 'vbscript:', 'data:text/html', 'data:application/javascript'];

  function sanitizeSvgDOM(svgDoc) {
    const report = {
      removedTags: [],
      removedAttrs: [],
      sanitizedHref: []
    };

    // 1. Remove dangerous elements
    UNSAFE_TAGS.forEach(tag => {
      const elements = svgDoc.getElementsByTagName(tag);
      while (elements.length > 0) {
        report.removedTags.push(tag);
        elements[0].parentNode.removeChild(elements[0]);
      }
    });

    // 2. Walk through every node and sanitize attributes
    const allElements = svgDoc.getElementsByTagName('*');
    for (let i = 0; i < allElements.length; i++) {
      const el = allElements[i];
      const attrsToRemove = [];

      for (let j = 0; j < el.attributes.length; j++) {
        const attr = el.attributes[j];
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();

        // Check for event handlers (onclick, onload, onerror, onmouseover, etc.)
        if (name.startsWith('on')) {
          attrsToRemove.push(attr.name);
          report.removedAttrs.push(`${name}="${attr.value}"`);
        }

        // Check for dangerous href or xlink:href schemes (javascript:, etc.)
        if (name === 'href' || name.endsWith(':href')) {
          for (const scheme of DANGEROUS_URI_SCHEMES) {
            if (value.startsWith(scheme)) {
              attrsToRemove.push(attr.name);
              report.sanitizedHref.push(`${attr.name}="${attr.value}"`);
              break;
            }
          }
        }

        // Check dangerous style containing javascript: or expression()
        if (name === 'style') {
          if (value.includes('javascript:') || value.includes('expression(') || value.includes('behavior:')) {
            attrsToRemove.push(attr.name);
            report.removedAttrs.push(`style="${attr.value}"`);
          }
        }
      }

      attrsToRemove.forEach(attrName => el.removeAttribute(attrName));
    }

    return report;
  }

  // --- XML & SVG Parsing Helper ---
  function parseSvg(svgString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      return {
        error: parserError.textContent || 'XML Parsing Error: Invalid SVG markup.',
        doc: null,
        svg: null
      };
    }
    const svg = doc.querySelector('svg');
    if (!svg) {
      return {
        error: 'No valid <svg> root element found in document.',
        doc: null,
        svg: null
      };
    }
    return {
      error: null,
      doc: doc,
      svg: svg
    };
  }

  // --- SVG Code Formatting (Pretty-Print) ---
  function formatSvg(svgString) {
    let formatted = '';
    let pad = 0;
    // Normalize newlines and spaces between tags
    const clean = svgString
      .replace(/>\s*</g, '><')
      .replace(/<!--[\s\S]*?-->/g, match => match.trim());
    
    // Tokenize tags and texts
    const tokens = clean.split(/(<[^>]+>)/g).filter(t => t.trim().length > 0);

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].trim();
      if (!token) continue;

      if (token.startsWith('</')) {
        // Closing tag
        pad = Math.max(0, pad - 1);
        formatted += '  '.repeat(pad) + token + '\n';
      } else if (token.startsWith('<') && token.endsWith('/>')) {
        // Self-closing tag
        formatted += '  '.repeat(pad) + token + '\n';
      } else if (token.startsWith('<?') || token.startsWith('<!DOCTYPE') || token.startsWith('<!--')) {
        // Declaration or comment
        formatted += '  '.repeat(pad) + token + '\n';
      } else if (token.startsWith('<')) {
        // Opening tag
        formatted += '  '.repeat(pad) + token + '\n';
        pad++;
      } else {
        // Text node
        formatted += '  '.repeat(pad) + token + '\n';
      }
    }
    return formatted.trim();
  }

  // --- SVG Code Minification ---
  function minifySvgString(svgString) {
    return svgString
      .replace(/<!--[\s\S]*?-->/g, '') // remove comments
      .replace(/>\s+</g, '><') // remove whitespace between tags
      .replace(/\s{2,}/g, ' ') // collapse multi-spaces
      .replace(/(\r\n|\n|\r)/gm, '') // remove line breaks
      .replace(/\s*([=,:])\s*/g, '$1') // remove spaces around equals, colon
      .trim();
  }

  // --- DOM Element to SVG String Serializer ---
  function serializeSvg(element) {
    const serializer = new XMLSerializer();
    return serializer.serializeToString(element);
  }

  // --- Deep Client-Side SVG Optimizer ---
  function optimizeSvgContent(svgString, options) {
    const parsed = parseSvg(svgString);
    if (parsed.error) {
      throw new Error(parsed.error);
    }

    const doc = parsed.doc;
    const svg = parsed.svg;

    // 1. Remove comments
    if (options.removeComments) {
      const removeCommentsRec = (node) => {
        for (let i = node.childNodes.length - 1; i >= 0; i--) {
          const child = node.childNodes[i];
          if (child.nodeType === Node.COMMENT_NODE) {
            node.removeChild(child);
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            removeCommentsRec(child);
          }
        }
      };
      removeCommentsRec(doc);
    }

    // 2. Remove metadata elements (<metadata>, <desc>, <title> optionally or editor metadata)
    if (options.removeMetadata) {
      const metaTags = ['metadata', 'desc'];
      metaTags.forEach(tag => {
        const nodes = svg.getElementsByTagName(tag);
        while (nodes.length > 0) {
          nodes[0].parentNode.removeChild(nodes[0]);
        }
      });

      // Remove Sketch, Illustrator, Inkscape or Figma namespaced attributes & elements
      const allEls = svg.getElementsByTagName('*');
      for (let i = allEls.length - 1; i >= 0; i--) {
        const el = allEls[i];
        if (el.tagName.toLowerCase().startsWith('sodipodi:') || el.tagName.toLowerCase().startsWith('inkscape:')) {
          el.parentNode.removeChild(el);
          continue;
        }
        for (let j = el.attributes.length - 1; j >= 0; j--) {
          const attrName = el.attributes[j].name.toLowerCase();
          if (
            attrName.startsWith('xmlns:sketch') ||
            attrName.startsWith('xmlns:inkscape') ||
            attrName.startsWith('xmlns:sodipodi') ||
            attrName.startsWith('sketch:') ||
            attrName.startsWith('inkscape:') ||
            attrName.startsWith('sodipodi:')
          ) {
            el.removeAttribute(el.attributes[j].name);
          }
        }
      }
    }

    // 3. Remove redundant attributes
    if (options.removeRedundantAttrs) {
      const allEls = svg.getElementsByTagName('*');
      for (let i = 0; i < allEls.length; i++) {
        const el = allEls[i];
        // Remove empty class or id
        if (el.getAttribute('class') === '') el.removeAttribute('class');
        if (el.getAttribute('id') === '') el.removeAttribute('id');

        // Remove default stroke-width if 1 and stroke is none
        if (el.getAttribute('stroke') === 'none' && el.hasAttribute('stroke-width')) {
          el.removeAttribute('stroke-width');
        }

        // Remove xml:space="preserve" if safe
        if (el.getAttribute('xml:space') === 'preserve') {
          el.removeAttribute('xml:space');
        }
      }
    }

    // 4. Remove empty or redundant elements (e.g. empty <g> without attributes/children)
    if (options.removeEmptyContainers) {
      const groups = svg.getElementsByTagName('g');
      for (let i = groups.length - 1; i >= 0; i--) {
        const g = groups[i];
        if (g.childNodes.length === 0 && !g.id) {
          g.parentNode.removeChild(g);
        }
      }
    }

    // 5. Minify embedded CSS within <style> tags
    if (options.minifyStyles) {
      const styles = svg.getElementsByTagName('style');
      for (let i = 0; i < styles.length; i++) {
        const styleText = styles[i].textContent || '';
        const minifiedCss = styleText
          .replace(/\/\*[\s\S]*?\*\//g, '') // strip comments
          .replace(/\s+/g, ' ')
          .replace(/\s*([\{\}:;,])\s*/g, '$1')
          .trim();
        styles[i].textContent = minifiedCss;
      }
    }

    // Serialize cleaned XML
    let result = serializeSvg(svg);

    // 6. Remove unnecessary whitespace / formatting
    if (options.collapseWhitespace) {
      result = minifySvgString(result);
    } else {
      result = formatSvg(result);
    }

    return result;
  }

  // --- SVG Metadata & Structure Inspector ---
  function inspectSvgDetails(svgElement, svgString) {
    const details = {
      width: svgElement.getAttribute('width') || 'Not specified',
      height: svgElement.getAttribute('height') || 'Not specified',
      viewBox: svgElement.getAttribute('viewBox') || 'None',
      aspectRatio: svgElement.getAttribute('preserveAspectRatio') || 'xMidYMid meet (default)',
      totalElements: svgElement.getElementsByTagName('*').length,
      byteSize: new Blob([svgString]).size,
      elementCounts: {},
      pathsCount: svgElement.getElementsByTagName('path').length,
      groupsCount: svgElement.getElementsByTagName('g').length,
      defsCount: svgElement.getElementsByTagName('defs').length,
      gradientsCount: svgElement.getElementsByTagName('linearGradient').length + svgElement.getElementsByTagName('radialGradient').length,
      filtersCount: svgElement.getElementsByTagName('filter').length,
      masksCount: svgElement.getElementsByTagName('mask').length,
      clipPathsCount: svgElement.getElementsByTagName('clipPath').length,
      hasEmbeddedStyles: svgElement.getElementsByTagName('style').length > 0,
      ids: [],
      colors: new Set()
    };

    // Calculate aspect ratio ratio if viewBox present
    if (details.viewBox !== 'None') {
      const vbParts = details.viewBox.trim().split(/[\s,]+/).map(Number);
      if (vbParts.length === 4 && vbParts[2] > 0 && vbParts[3] > 0) {
        const ratio = (vbParts[2] / vbParts[3]).toFixed(2);
        details.computedAspectRatio = `${vbParts[2]}:${vbParts[3]} (${ratio}:1)`;
      }
    }

    // Collect tag breakdown & colors
    const all = svgElement.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      const tag = el.tagName.toLowerCase();
      details.elementCounts[tag] = (details.elementCounts[tag] || 0) + 1;

      if (el.id) {
        details.ids.push(el.id);
      }

      // Check fill and stroke attributes
      ['fill', 'stroke', 'stop-color'].forEach(attr => {
        const val = el.getAttribute(attr);
        if (val && val !== 'none' && val !== 'currentColor' && !val.startsWith('url(')) {
          details.colors.add(val.trim());
        }
      });
    }

    return details;
  }

  // --- SVGLab Main Controller ---
  function initSVGLab() {
    // Top Tabs
    const tabBtns = document.querySelectorAll('.svglab-tab-btn');
    const tabPanes = document.querySelectorAll('.svglab-tab-pane');

    // Editor elements
    const svgInput = document.getElementById('svglab-editor-input');
    const parseErrorBox = document.getElementById('svglab-parse-error');
    const parseErrorMsg = document.getElementById('svglab-error-msg');
    const securityAlert = document.getElementById('svglab-security-alert');
    const securityAlertDetails = document.getElementById('svglab-security-details');

    // Preview elements
    const previewViewport = document.getElementById('svglab-preview-viewport');
    const svgStage = document.getElementById('svglab-svg-stage');
    const emptyPreview = document.getElementById('svglab-empty-preview');
    const zoomLevelEl = document.getElementById('svglab-zoom-level');
    const editorCharCount = document.getElementById('svglab-char-count');
    const editorByteCount = document.getElementById('svglab-byte-count');
    const previewDimInfo = document.getElementById('svglab-preview-dim-info');

    // Optimizer elements
    const optOriginalInput = document.getElementById('opt-original-text');
    const optResultText = document.getElementById('opt-result-text');
    const optOrigSizeEl = document.getElementById('opt-orig-size');
    const optNewSizeEl = document.getElementById('opt-new-size');
    const optSavedSizeEl = document.getElementById('opt-saved-size');
    const optPercentEl = document.getElementById('opt-percent');

    // Inspector elements
    const inspWidth = document.getElementById('insp-width');
    const inspHeight = document.getElementById('insp-height');
    const inspViewBox = document.getElementById('insp-viewbox');
    const inspAspect = document.getElementById('insp-aspect');
    const inspTotalElems = document.getElementById('insp-total-elems');
    const inspPathsCount = document.getElementById('insp-paths-count');
    const inspGroupsCount = document.getElementById('insp-groups-count');
    const inspDefsCount = document.getElementById('insp-defs-count');
    const inspGradientsCount = document.getElementById('insp-gradients-count');
    const inspFiltersCount = document.getElementById('insp-filters-count');
    const inspClipMasksCount = document.getElementById('insp-clipmasks-count');
    const inspElemChips = document.getElementById('insp-elem-chips');
    const inspColorsList = document.getElementById('insp-colors-list');
    const inspIdsList = document.getElementById('insp-ids-list');

    // Path inspector elements
    const pathListContainer = document.getElementById('svglab-path-list');
    const pathTotalCountBadge = document.getElementById('path-total-count-badge');
    const pathDetailId = document.getElementById('path-detail-id');
    const pathDetailFill = document.getElementById('path-detail-fill');
    const pathDetailStroke = document.getElementById('path-detail-stroke');
    const pathDetailStrokeWidth = document.getElementById('path-detail-stroke-width');
    const pathDetailD = document.getElementById('path-detail-d');
    const pathEmptyDetail = document.getElementById('path-empty-detail');
    const pathActiveDetail = document.getElementById('path-active-detail');

    // Sprite elements
    const spriteDropzone = document.getElementById('sprite-dropzone');
    const spriteFileInput = document.getElementById('sprite-file-input');
    const spriteItemsGrid = document.getElementById('sprite-items-grid');
    const spriteOutput = document.getElementById('sprite-output');
    const spriteEmptyMsg = document.getElementById('sprite-empty-msg');
    const spriteCountBadge = document.getElementById('sprite-count-badge');

    // Toast element
    const toast = document.getElementById('svglab-toast');
    const toastMsg = document.getElementById('svglab-toast-msg');

    // State
    let currentZoom = 1;
    let currentBgMode = 'checker';
    let loadedSvgDoc = null;
    let selectedPathIndex = -1;
    let spriteItems = []; // Array of { id: string, name: string, viewBox: string, innerHtml: string, fullSvg: string }

    // Toast helper
    function showToast(msg, type = 'success') {
      if (!toast) return;
      toast.className = `svglab-toast ${type} visible`;
      if (toastMsg) toastMsg.textContent = msg;
      setTimeout(() => {
        toast.className = 'svglab-toast';
      }, 2600);
    }

    // Switch active workspace tab
    function switchTab(targetTabId) {
      tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === targetTabId);
      });
      tabPanes.forEach(pane => {
        pane.classList.toggle('active', pane.id === `svglab-tab-${targetTabId}`);
      });

      // Synchronize data when entering tabs
      const currentCode = svgInput.value.trim();
      if (targetTabId === 'optimizer') {
        if (optOriginalInput && !optOriginalInput.value) {
          optOriginalInput.value = currentCode;
        }
      } else if (targetTabId === 'inspector') {
        updateInspectorTab();
      } else if (targetTabId === 'path-inspector') {
        updatePathInspectorTab();
      }
    }

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
      });
    });

    // Update Live Preview & Statistics
    function updateEditorAndPreview(options = { preserveZoom: true }) {
      const code = svgInput.value.trim();
      
      // Update character and byte metrics
      if (editorCharCount) editorCharCount.textContent = `${code.length} chars`;
      if (editorByteCount) editorByteCount.textContent = formatBytes(new Blob([code]).size);

      if (!code) {
        if (emptyPreview) emptyPreview.style.display = 'flex';
        if (svgStage) svgStage.innerHTML = '';
        if (parseErrorBox) parseErrorBox.classList.remove('visible');
        if (securityAlert) securityAlert.classList.remove('visible');
        if (previewDimInfo) previewDimInfo.textContent = '0 × 0';
        loadedSvgDoc = null;
        return;
      }

      // Parse SVG
      const parseResult = parseSvg(code);
      if (parseResult.error) {
        if (parseErrorBox) {
          parseErrorBox.classList.add('visible');
          if (parseErrorMsg) parseErrorMsg.textContent = parseResult.error;
        }
        return;
      } else {
        if (parseErrorBox) parseErrorBox.classList.remove('visible');
      }

      // Sanitize SVG for Preview & Security
      const doc = parseResult.doc;
      const securityReport = sanitizeSvgDOM(doc);

      // Display security alert if unsafe components were neutralized
      const totalSanitized = securityReport.removedTags.length + securityReport.removedAttrs.length + securityReport.sanitizedHref.length;
      if (totalSanitized > 0) {
        if (securityAlert) securityAlert.classList.add('visible');
        if (securityAlertDetails) {
          const reasons = [];
          if (securityReport.removedTags.length) reasons.push(`Removed tags: <${securityReport.removedTags.join('>, <')}>`);
          if (securityReport.removedAttrs.length) reasons.push(`Removed active event handlers: ${securityReport.removedAttrs.join(', ')}`);
          if (securityReport.sanitizedHref.length) reasons.push(`Neutralized script links: ${securityReport.sanitizedHref.join(', ')}`);
          securityAlertDetails.textContent = reasons.join(' • ');
        }
      } else {
        if (securityAlert) securityAlert.classList.remove('visible');
      }

      loadedSvgDoc = doc;
      const cleanSvgEl = doc.querySelector('svg');

      // Update Preview Stage
      if (emptyPreview) emptyPreview.style.display = 'none';
      if (svgStage) {
        svgStage.innerHTML = '';
        // Clone sanitized element into stage
        const importedNode = document.importNode(cleanSvgEl, true);
        svgStage.appendChild(importedNode);
      }

      // Read dimensions for display
      const w = cleanSvgEl.getAttribute('width') || cleanSvgEl.getAttribute('viewBox')?.split(/[\s,]+/)[2] || 'auto';
      const h = cleanSvgEl.getAttribute('height') || cleanSvgEl.getAttribute('viewBox')?.split(/[\s,]+/)[3] || 'auto';
      if (previewDimInfo) {
        previewDimInfo.textContent = `${w} × ${h}`;
      }

      if (!options.preserveZoom) {
        resetZoom();
      }
    }

    // Helper: Format bytes
    function formatBytes(bytes) {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // --- Preview Zoom & Pan Controls ---
    function setZoom(zoom) {
      currentZoom = Math.min(Math.max(0.1, zoom), 8.0);
      if (svgStage) {
        svgStage.style.transform = `scale(${currentZoom})`;
      }
      if (zoomLevelEl) {
        zoomLevelEl.textContent = `${Math.round(currentZoom * 100)}%`;
      }
    }

    function resetZoom() {
      setZoom(1);
    }

    document.getElementById('svglab-zoom-in')?.addEventListener('click', () => setZoom(currentZoom + 0.2));
    document.getElementById('svglab-zoom-out')?.addEventListener('click', () => setZoom(currentZoom - 0.2));
    document.getElementById('svglab-zoom-reset')?.addEventListener('click', resetZoom);
    document.getElementById('svglab-zoom-fit')?.addEventListener('click', () => {
      // Fit SVG to viewport
      if (svgStage && previewViewport) {
        const stageW = svgStage.offsetWidth || 300;
        const stageH = svgStage.offsetHeight || 300;
        const viewW = previewViewport.clientWidth - 40;
        const viewH = previewViewport.clientHeight - 40;
        const scale = Math.min(viewW / stageW, viewH / stageH, 1.5);
        setZoom(scale);
      }
    });

    // Preview Background Modes
    const bgModes = ['checker', 'dark', 'light', 'light-checker'];
    document.getElementById('svglab-bg-toggle')?.addEventListener('click', () => {
      const nextIdx = (bgModes.indexOf(currentBgMode) + 1) % bgModes.length;
      currentBgMode = bgModes[nextIdx];
      if (previewViewport) {
        previewViewport.className = `svglab-preview-viewport preview-bg-${currentBgMode}`;
      }
      showToast(`Background: ${currentBgMode.replace('-', ' ')}`);
    });

    // --- Editor Actions ---
    // Load Sample SVG
    document.getElementById('btn-load-sample')?.addEventListener('click', () => {
      svgInput.value = SAMPLE_SVG;
      updateEditorAndPreview({ preserveZoom: false });
      showToast('Sample vector graphic loaded.');
    });

    // Format (Pretty-Print)
    document.getElementById('btn-format-svg')?.addEventListener('click', () => {
      if (!svgInput.value.trim()) return;
      try {
        svgInput.value = formatSvg(svgInput.value);
        updateEditorAndPreview({ preserveZoom: true });
        showToast('SVG formatted.');
      } catch (e) {
        showToast('Failed to format SVG: ' + e.message, 'error');
      }
    });

    // Minify SVG
    document.getElementById('btn-minify-svg')?.addEventListener('click', () => {
      if (!svgInput.value.trim()) return;
      try {
        svgInput.value = minifySvgString(svgInput.value);
        updateEditorAndPreview({ preserveZoom: true });
        showToast('SVG code minified.');
      } catch (e) {
        showToast('Failed to minify SVG: ' + e.message, 'error');
      }
    });

    // Clear SVG
    document.getElementById('btn-clear-svg')?.addEventListener('click', () => {
      svgInput.value = '';
      updateEditorAndPreview();
      showToast('Workspace cleared.');
    });

    // Copy SVG
    document.getElementById('btn-copy-svg')?.addEventListener('click', () => {
      const code = svgInput.value.trim();
      if (!code) {
        showToast('Nothing to copy.', 'error');
        return;
      }
      navigator.clipboard.writeText(code).then(() => {
        showToast('SVG source copied to clipboard.');
      }).catch(() => {
        showToast('Failed to copy to clipboard.', 'error');
      });
    });

    // Download SVG
    function downloadBlob(content, filename) {
      const blob = new Blob([content], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    document.getElementById('btn-download-svg')?.addEventListener('click', () => {
      const code = svgInput.value.trim();
      if (!code) {
        showToast('No SVG content to download.', 'error');
        return;
      }
      downloadBlob(code, 'illustration.svg');
      showToast('SVG downloaded.');
    });

    // File Upload via Input
    const fileUploadInput = document.getElementById('svglab-file-upload');
    fileUploadInput?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        svgInput.value = evt.target.result;
        updateEditorAndPreview({ preserveZoom: false });
        showToast(`Loaded "${file.name}"`);
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Paste handling and input change
    let debounceTimer = null;
    svgInput?.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        updateEditorAndPreview({ preserveZoom: true });
      }, 150);
    });

    // --- Optimization Tab Logic ---
    function runOptimization() {
      const source = (optOriginalInput?.value.trim()) || svgInput.value.trim();
      if (!source) {
        showToast('Please provide an SVG to optimize.', 'error');
        return;
      }

      const options = {
        removeComments: document.getElementById('opt-chk-comments')?.checked ?? true,
        removeMetadata: document.getElementById('opt-chk-metadata')?.checked ?? true,
        removeRedundantAttrs: document.getElementById('opt-chk-redundant-attrs')?.checked ?? true,
        removeEmptyContainers: document.getElementById('opt-chk-empty-containers')?.checked ?? true,
        minifyStyles: document.getElementById('opt-chk-minify-styles')?.checked ?? true,
        collapseWhitespace: document.getElementById('opt-chk-whitespace')?.checked ?? true
      };

      try {
        const origBytes = new Blob([source]).size;
        const optimized = optimizeSvgContent(source, options);
        const newBytes = new Blob([optimized]).size;
        const savedBytes = Math.max(0, origBytes - newBytes);
        const percent = origBytes > 0 ? ((savedBytes / origBytes) * 100).toFixed(1) : 0;

        if (optResultText) optResultText.value = optimized;
        if (optOriginalInput) optOriginalInput.value = source;

        if (optOrigSizeEl) optOrigSizeEl.textContent = formatBytes(origBytes);
        if (optNewSizeEl) optNewSizeEl.textContent = formatBytes(newBytes);
        if (optSavedSizeEl) optSavedSizeEl.textContent = formatBytes(savedBytes);
        if (optPercentEl) optPercentEl.textContent = `-${percent}%`;

        showToast(`Optimized! Saved ${formatBytes(savedBytes)} (${percent}%)`);
      } catch (err) {
        showToast('Optimization error: ' + err.message, 'error');
      }
    }

    document.getElementById('btn-run-opt')?.addEventListener('click', runOptimization);

    document.getElementById('btn-copy-opt')?.addEventListener('click', () => {
      const val = optResultText?.value.trim();
      if (!val) {
        showToast('No optimized SVG to copy.', 'error');
        return;
      }
      navigator.clipboard.writeText(val).then(() => {
        showToast('Optimized SVG copied.');
      });
    });

    document.getElementById('btn-download-opt')?.addEventListener('click', () => {
      const val = optResultText?.value.trim();
      if (!val) {
        showToast('No optimized SVG to download.', 'error');
        return;
      }
      downloadBlob(val, 'optimized.svg');
      showToast('Optimized SVG downloaded.');
    });

    document.getElementById('btn-apply-opt-to-editor')?.addEventListener('click', () => {
      const val = optResultText?.value.trim();
      if (!val) {
        showToast('No optimized SVG generated yet.', 'error');
        return;
      }
      svgInput.value = val;
      updateEditorAndPreview({ preserveZoom: true });
      showToast('Optimized SVG applied to main editor.');
      switchTab('editor');
    });

    document.getElementById('btn-reset-opt')?.addEventListener('click', () => {
      if (optResultText) optResultText.value = '';
      if (optOrigSizeEl) optOrigSizeEl.textContent = '0 B';
      if (optNewSizeEl) optNewSizeEl.textContent = '0 B';
      if (optSavedSizeEl) optSavedSizeEl.textContent = '0 B';
      if (optPercentEl) optPercentEl.textContent = '0%';
      showToast('Optimization reset.');
    });

    // --- Inspector Tab Logic ---
    function updateInspectorTab() {
      const code = svgInput.value.trim();
      if (!code) return;

      const parseResult = parseSvg(code);
      if (parseResult.error || !parseResult.svg) return;

      const details = inspectSvgDetails(parseResult.svg, code);

      if (inspWidth) inspWidth.textContent = details.width;
      if (inspHeight) inspHeight.textContent = details.height;
      if (inspViewBox) inspViewBox.textContent = details.viewBox;
      if (inspAspect) inspAspect.textContent = details.computedAspectRatio || details.aspectRatio;
      if (inspTotalElems) inspTotalElems.textContent = details.totalElements;
      if (inspPathsCount) inspPathsCount.textContent = details.pathsCount;
      if (inspGroupsCount) inspGroupsCount.textContent = details.groupsCount;
      if (inspDefsCount) inspDefsCount.textContent = details.defsCount;
      if (inspGradientsCount) inspGradientsCount.textContent = details.gradientsCount;
      if (inspFiltersCount) inspFiltersCount.textContent = details.filtersCount;
      if (inspClipMasksCount) inspClipMasksCount.textContent = `${details.clipPathsCount} / ${details.masksCount}`;

      // Element chips
      if (inspElemChips) {
        inspElemChips.innerHTML = '';
        Object.entries(details.elementCounts).forEach(([tag, count]) => {
          const chip = document.createElement('div');
          chip.className = 'elem-chip';
          chip.innerHTML = `<span class="tag">&lt;${tag}&gt;</span><span class="count">${count}</span>`;
          inspElemChips.appendChild(chip);
        });
      }

      // Colors
      if (inspColorsList) {
        inspColorsList.innerHTML = '';
        if (details.colors.size === 0) {
          inspColorsList.innerHTML = '<span style="color:var(--text-muted);font-size:0.85rem;">No direct color attributes detected.</span>';
        } else {
          details.colors.forEach(col => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch-item';
            swatch.innerHTML = `<span class="color-swatch-box" style="background:${col};"></span><span>${col}</span>`;
            inspColorsList.appendChild(swatch);
          });
        }
      }

      // IDs & references
      if (inspIdsList) {
        inspIdsList.innerHTML = '';
        if (details.ids.length === 0) {
          inspIdsList.innerHTML = '<span style="color:var(--text-muted);font-size:0.85rem;">No element IDs defined.</span>';
        } else {
          details.ids.forEach(id => {
            const badge = document.createElement('span');
            badge.className = 'elem-chip';
            badge.innerHTML = `<span class="tag">#${id}</span>`;
            inspIdsList.appendChild(badge);
          });
        }
      }
    }

    // --- Path Inspector Tab Logic ---
    function updatePathInspectorTab() {
      const code = svgInput.value.trim();
      if (!pathListContainer) return;
      pathListContainer.innerHTML = '';

      if (!code) {
        pathListContainer.innerHTML = '<div style="padding:16px;color:var(--text-muted);text-align:center;">No SVG loaded.</div>';
        if (pathTotalCountBadge) pathTotalCountBadge.textContent = '0';
        return;
      }

      const parseResult = parseSvg(code);
      if (parseResult.error || !parseResult.svg) return;

      const paths = Array.from(parseResult.svg.querySelectorAll('path'));
      if (pathTotalCountBadge) pathTotalCountBadge.textContent = paths.length;

      if (paths.length === 0) {
        pathListContainer.innerHTML = '<div style="padding:16px;color:var(--text-muted);text-align:center;">No &lt;path&gt; elements found in this SVG.</div>';
        if (pathEmptyDetail) pathEmptyDetail.style.display = 'flex';
        if (pathActiveDetail) pathActiveDetail.style.display = 'none';
        return;
      }

      paths.forEach((pathEl, idx) => {
        const pathId = pathEl.id || `path-${idx + 1}`;
        const d = pathEl.getAttribute('d') || '';
        const itemBtn = document.createElement('button');
        itemBtn.className = `path-item-btn ${selectedPathIndex === idx ? 'selected' : ''}`;
        itemBtn.innerHTML = `
          <div class="path-item-title">
            <span>&lt;path&gt; #${pathId}</span>
            <span class="path-item-badge">#${idx + 1}</span>
          </div>
          <div class="path-item-d-preview">${d || '(empty path data)'}</div>
        `;

        itemBtn.addEventListener('click', () => {
          selectPath(idx, pathEl, paths);
        });

        pathListContainer.appendChild(itemBtn);
      });

      // Default select first path if none selected
      if (selectedPathIndex === -1 && paths.length > 0) {
        selectPath(0, paths[0], paths);
      }
    }

    function selectPath(index, pathElement, allPaths) {
      selectedPathIndex = index;

      // Update active state in list
      const buttons = pathListContainer.querySelectorAll('.path-item-btn');
      buttons.forEach((b, i) => b.classList.toggle('selected', i === index));

      // Display details
      if (pathEmptyDetail) pathEmptyDetail.style.display = 'none';
      if (pathActiveDetail) pathActiveDetail.style.display = 'flex';

      const d = pathElement.getAttribute('d') || '';
      if (pathDetailId) pathDetailId.textContent = pathElement.id || '(no ID set)';
      if (pathDetailFill) pathDetailFill.textContent = pathElement.getAttribute('fill') || 'inherited/black';
      if (pathDetailStroke) pathDetailStroke.textContent = pathElement.getAttribute('stroke') || 'none';
      if (pathDetailStrokeWidth) pathDetailStrokeWidth.textContent = pathElement.getAttribute('stroke-width') || '1';
      if (pathDetailD) pathDetailD.value = d;

      // Highlight path in live preview canvas
      if (svgStage) {
        const previewPaths = svgStage.querySelectorAll('path');
        previewPaths.forEach((p, idx) => {
          if (idx === index) {
            p.setAttribute('data-svglab-highlight', 'true');
          } else {
            p.removeAttribute('data-svglab-highlight');
          }
        });
      }
    }

    document.getElementById('btn-copy-path-d')?.addEventListener('click', () => {
      const d = pathDetailD?.value.trim();
      if (!d) {
        showToast('No path data to copy.', 'error');
        return;
      }
      navigator.clipboard.writeText(d).then(() => {
        showToast('Path "d" data copied to clipboard.');
      });
    });

    // --- Sprite Generator Logic ---
    function renderSpriteItems() {
      if (!spriteItemsGrid) return;
      spriteItemsGrid.innerHTML = '';

      if (spriteCountBadge) spriteCountBadge.textContent = spriteItems.length;

      if (spriteItems.length === 0) {
        if (spriteEmptyMsg) spriteEmptyMsg.style.display = 'block';
        if (spriteOutput) spriteOutput.value = '';
        return;
      } else {
        if (spriteEmptyMsg) spriteEmptyMsg.style.display = 'none';
      }

      spriteItems.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = 'sprite-item-card';
        card.innerHTML = `
          <button class="sprite-item-remove-btn" title="Remove">&times;</button>
          <div class="sprite-item-preview">
            <svg viewBox="${item.viewBox}" width="100%" height="100%">${item.innerHtml}</svg>
          </div>
          <div class="sprite-item-controls">
            <label style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">Symbol ID</label>
            <input type="text" class="sprite-item-id-input" value="${item.id}" />
          </div>
        `;

        // Remove item
        card.querySelector('.sprite-item-remove-btn').addEventListener('click', () => {
          spriteItems.splice(index, 1);
          renderSpriteItems();
          generateSpriteOutput();
        });

        // Edit ID
        const idInput = card.querySelector('.sprite-item-id-input');
        idInput.addEventListener('input', (e) => {
          item.id = e.target.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
          generateSpriteOutput();
        });

        spriteItemsGrid.appendChild(card);
      });

      generateSpriteOutput();
    }

    function generateSpriteOutput() {
      if (spriteItems.length === 0) {
        if (spriteOutput) spriteOutput.value = '';
        return;
      }

      let symbolsMarkup = '';
      spriteItems.forEach(item => {
        symbolsMarkup += `  <symbol id="${item.id}" viewBox="${item.viewBox}">\n    ${item.innerHtml.trim()}\n  </symbol>\n`;
      });

      const spriteSvg = `<svg xmlns="http://www.w3.org/2000/svg" style="display: none;">\n${symbolsMarkup}</svg>`;
      if (spriteOutput) spriteOutput.value = spriteSvg;
    }

    function addSvgToSprite(name, rawSvgString) {
      const parsed = parseSvg(rawSvgString);
      if (parsed.error || !parsed.svg) return false;

      const svg = parsed.svg;
      sanitizeSvgDOM(parsed.doc);

      const viewBox = svg.getAttribute('viewBox') || `0 0 ${svg.getAttribute('width') || 24} ${svg.getAttribute('height') || 24}`;
      const innerHtml = svg.innerHTML.trim();
      const sanitizedId = name
        .replace(/\.svg$/i, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-');

      spriteItems.push({
        id: sanitizedId || `icon-${spriteItems.length + 1}`,
        name: name,
        viewBox: viewBox,
        innerHtml: innerHtml,
        fullSvg: rawSvgString
      });

      return true;
    }

    // Sprite Dropzone events
    spriteDropzone?.addEventListener('click', () => {
      spriteFileInput?.click();
    });

    spriteFileInput?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);
      if (!files.length) return;

      let loaded = 0;
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (evt) => {
          if (addSvgToSprite(file.name, evt.target.result)) {
            loaded++;
          }
          if (loaded === files.length) {
            renderSpriteItems();
            showToast(`Added ${loaded} SVGs to sprite collection.`);
          }
        };
        reader.readAsText(file);
      });
      e.target.value = '';
    });

    // Drag and drop for Sprite Dropzone
    ['dragenter', 'dragover'].forEach(evtName => {
      spriteDropzone?.addEventListener(evtName, (e) => {
        e.preventDefault();
        spriteDropzone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach(evtName => {
      spriteDropzone?.addEventListener(evtName, (e) => {
        e.preventDefault();
        spriteDropzone.classList.remove('dragover');
      });
    });

    spriteDropzone?.addEventListener('drop', (e) => {
      const files = Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.svg'));
      if (!files.length) return;

      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (evt) => {
          addSvgToSprite(file.name, evt.target.result);
          renderSpriteItems();
        };
        reader.readAsText(file);
      });
      showToast(`Imported ${files.length} SVGs into sprite generator.`);
    });

    // Add current editor SVG into sprite generator
    document.getElementById('btn-add-current-to-sprite')?.addEventListener('click', () => {
      const currentCode = svgInput.value.trim();
      if (!currentCode) {
        showToast('No SVG in editor to add.', 'error');
        return;
      }
      if (addSvgToSprite(`graphic-${spriteItems.length + 1}`, currentCode)) {
        renderSpriteItems();
        showToast('Current SVG added to sprite collection.');
        switchTab('sprites');
      } else {
        showToast('Failed to add current SVG: invalid markup.', 'error');
      }
    });

    // Sprite Copy & Download
    document.getElementById('btn-copy-sprite')?.addEventListener('click', () => {
      const val = spriteOutput?.value.trim();
      if (!val) {
        showToast('No sprite generated to copy.', 'error');
        return;
      }
      navigator.clipboard.writeText(val).then(() => {
        showToast('SVG Sprite markup copied to clipboard.');
      });
    });

    document.getElementById('btn-download-sprite')?.addEventListener('click', () => {
      const val = spriteOutput?.value.trim();
      if (!val) {
        showToast('No sprite generated to download.', 'error');
        return;
      }
      downloadBlob(val, 'sprite.svg');
      showToast('SVG Sprite downloaded.');
    });

    document.getElementById('btn-clear-sprites')?.addEventListener('click', () => {
      spriteItems = [];
      renderSpriteItems();
      showToast('Sprite collection cleared.');
    });

    // Initial load: populate with sample SVG
    svgInput.value = SAMPLE_SVG;
    updateEditorAndPreview({ preserveZoom: false });
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSVGLab);
  } else {
    initSVGLab();
  }
})();
