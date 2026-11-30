/**
 * Moiryx Labs - Markdown Viewer Application Script (markdown-viewer.js)
 * High-performance, client-side, zero-telemetry Markdown editor with live preview,
 * syntax highlighting, DOMPurify sanitization, and keyboard shortcuts.
 */

(function () {
  'use strict';

  // Sample Markdown document demonstrating comprehensive GFM features
  const SAMPLE_MARKDOWN = `# Welcome to Moiryx Labs Markdown Viewer

A fast, lightweight, and **100% privacy-first** Markdown editor and live preview tool. Your content never leaves your browser sandbox.

---

## ⚡ Core Features

- **Real-Time Live Preview**: Render formatting as you type.
- **GFM Compliant**: Full support for tables, task lists, strikethrough, and fenced code blocks.
- **Syntax Highlighting**: Automatic language detection and theme styling.
- **Client-Side Security**: Hardened HTML sanitization powered by \`DOMPurify\`.

---

## 🛠️ Code Blocks & Syntax Highlighting

Here is an example in JavaScript:

\`\`\`javascript
// Moiryx Labs client-side utility helper
function calculateReadingTime(words) {
  const wordsPerMinute = 200;
  const minutes = Math.ceil(words / wordsPerMinute);
  return \`\${minutes} min read\`;
}

console.log(calculateReadingTime(450));
\`\`\`

And in Python:

\`\`\`python
def greet(name: str) -> str:
    """Return a warm greeting from Moiryx Labs."""
    return f"Hello, {name}! Everything is processed locally."

print(greet("Developer"))
\`\`\`

---

## 📊 Formatted Data Table

| Utility | Category | Processing | Status |
| :--- | :--- | :--- | :--- |
| **Markdown Viewer** | Text & Code | 100% Browser Client | Available |
| **TokenLens** | Text & Code | 100% Browser Client | Coming Soon |
| **JSON Doctor** | Data & Formats | 100% Browser Client | Coming Soon |
| **HashBox** | Security & Crypto | 100% Browser Client | Coming Soon |

---

## ✅ Interactive Task Lists

- [x] Establish zero-telemetry architecture
- [x] Configure localized library bundling
- [x] Implement live DOMPurify sanitization
- [ ] Implement local browser storage persistence

---

## 💡 Quotes & Callouts

> "Simplicity is prerequisite for reliability."  
> — *Edsger W. Dijkstra*

Feel free to edit this text or paste your own document!
`;

  document.addEventListener('DOMContentLoaded', () => {
    const editor = document.getElementById('mdEditor');
    const preview = document.getElementById('mdPreview');
    const workspace = document.getElementById('mdWorkspace');
    const wordCountEl = document.getElementById('wordCount');
    const charCountEl = document.getElementById('charCount');
    const lineCountEl = document.getElementById('lineCount');
    const toast = document.getElementById('mdToast');

    // Toolbar buttons
    const btnSample = document.getElementById('btnLoadSample');
    const btnClear = document.getElementById('btnClear');
    const btnCopy = document.getElementById('btnCopyMarkdown');
    const btnDownload = document.getElementById('btnDownload');
    const btnBold = document.getElementById('btnBold');
    const btnItalic = document.getElementById('btnItalic');
    const btnLink = document.getElementById('btnLink');
    const btnCode = document.getElementById('btnCode');

    // View toggles
    const viewSplit = document.getElementById('viewSplit');
    const viewPreview = document.getElementById('viewPreview');
    const viewEditor = document.getElementById('viewEditor');

    if (!editor || !preview) return;

    // Toast helper
    let toastTimer;
    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.remove('show');
      }, 2500);
    }

    // Configure Marked with highlight.js renderer
    if (window.marked) {
      const renderer = new window.marked.Renderer();

      // Custom code block renderer with language label and copy button
      renderer.code = function (codeObj) {
        let code = '';
        let lang = '';

        if (typeof codeObj === 'object' && codeObj !== null) {
          code = codeObj.text || '';
          lang = codeObj.lang || '';
        } else {
          code = arguments[0] || '';
          lang = arguments[1] || '';
        }

        let highlighted = '';
        const validLang = lang && window.hljs && window.hljs.getLanguage(lang) ? lang : null;

        if (validLang) {
          try {
            highlighted = window.hljs.highlight(code, { language: validLang }).value;
          } catch (e) {
            highlighted = (window.Moyrix && window.Moyrix.escapeHtml(code)) || code;
          }
        } else if (window.hljs) {
          try {
            highlighted = window.hljs.highlightAuto(code).value;
          } catch (e) {
            highlighted = (window.Moyrix && window.Moyrix.escapeHtml(code)) || code;
          }
        } else {
          highlighted = (window.Moyrix && window.Moyrix.escapeHtml(code)) || code;
        }

        const displayLang = lang || 'text';
        return `
          <div class="md-codeblock-wrapper">
            <div class="md-codeblock-header">
              <span>${displayLang}</span>
              <button class="md-codeblock-copy" title="Copy code snippet">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                Copy
              </button>
            </div>
            <pre><code class="hljs ${validLang ? 'language-' + validLang : ''}">${highlighted}</code></pre>
          </div>
        `;
      };

      window.marked.setOptions({
        renderer: renderer,
        gfm: true,
        breaks: true,
        pedantic: false
      });
    }

    // Live Render function with DOMPurify sanitization
    function renderMarkdown() {
      const markdown = editor.value;

      // Update counters
      const charCount = markdown.length;
      const wordCount = markdown.trim() === '' ? 0 : markdown.trim().split(/\s+/).length;
      const lineCount = markdown === '' ? 0 : markdown.split('\n').length;

      if (charCountEl) charCountEl.textContent = `${charCount.toLocaleString()} chars`;
      if (wordCountEl) wordCountEl.textContent = `${wordCount.toLocaleString()} words`;
      if (lineCountEl) lineCountEl.textContent = `${lineCount.toLocaleString()} lines`;

      // Parse & Sanitize
      let rawHtml = '';
      if (window.marked) {
        rawHtml = window.marked.parse(markdown);
      } else {
        rawHtml = `<pre>${(window.Moyrix && window.Moyrix.escapeHtml(markdown)) || markdown}</pre>`;
      }

      // DOMPurify sanitization (strict config)
      let cleanHtml = rawHtml;
      if (window.DOMPurify) {
        cleanHtml = window.DOMPurify.sanitize(rawHtml, {
          USE_PROFILES: { html: true },
          ADD_ATTR: ['target', 'rel', 'checked', 'disabled'],
          FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
          FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'style']
        });
      }

      preview.innerHTML = cleanHtml;

      // Attach copy listeners to generated code blocks
      preview.querySelectorAll('.md-codeblock-wrapper').forEach((wrapper) => {
        const copyBtn = wrapper.querySelector('.md-codeblock-copy');
        const codeEl = wrapper.querySelector('pre code');
        if (copyBtn && codeEl) {
          copyBtn.addEventListener('click', () => {
            const codeText = codeEl.innerText || codeEl.textContent || '';
            if (window.Moyrix && window.Moyrix.copyToClipboard) {
              window.Moyrix.copyToClipboard(codeText, () => {
                copyBtn.innerHTML = `
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Copied!
                `;
                setTimeout(() => {
                  copyBtn.innerHTML = `
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    Copy
                  `;
                }, 1800);
              });
            }
          });
        }
      });
    }

    // Debounced render on input for performance with massive documents
    const debouncedRender = (window.Moyrix && window.Moyrix.debounce)
      ? window.Moyrix.debounce(renderMarkdown, 40)
      : renderMarkdown;

    editor.addEventListener('input', debouncedRender);

    // Formatting Insertion Helper
    function insertFormatting(prefix, suffix, defaultPlaceholder = 'text') {
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const val = editor.value;
      const selected = val.substring(start, end);

      const replacement = selected ? (prefix + selected + suffix) : (prefix + defaultPlaceholder + suffix);
      editor.value = val.substring(0, start) + replacement + val.substring(end);

      // Restore and update selection
      editor.focus();
      if (selected) {
        editor.setSelectionRange(start + prefix.length, end + prefix.length);
      } else {
        editor.setSelectionRange(start + prefix.length, start + prefix.length + defaultPlaceholder.length);
      }
      renderMarkdown();
    }

    // Formatting Toolbar Handlers
    if (btnBold) btnBold.addEventListener('click', () => insertFormatting('**', '**', 'bold text'));
    if (btnItalic) btnItalic.addEventListener('click', () => insertFormatting('*', '*', 'italic text'));
    if (btnLink) btnLink.addEventListener('click', () => insertFormatting('[', '](https://example.com)', 'link title'));
    if (btnCode) btnCode.addEventListener('click', () => insertFormatting('`', '`', 'code'));

    // Keyboard Shortcuts
    editor.addEventListener('keydown', (e) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        insertFormatting('**', '**', 'bold text');
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        insertFormatting('*', '*', 'italic text');
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        insertFormatting('[', '](https://example.com)', 'link title');
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        if (btnCopy) btnCopy.click();
      } else if (e.key === 'Tab') {
        // Tab indentation support
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
        editor.selectionStart = editor.selectionEnd = start + 2;
        renderMarkdown();
      }
    });

    // Toolbar Actions
    if (btnSample) {
      btnSample.addEventListener('click', () => {
        if (editor.value.trim().length > 0 && editor.value !== SAMPLE_MARKDOWN) {
          if (!confirm('Replace current editor contents with the sample document?')) return;
        }
        editor.value = SAMPLE_MARKDOWN;
        renderMarkdown();
        showToast('Sample document loaded');
      });
    }

    if (btnClear) {
      btnClear.addEventListener('click', () => {
        if (!editor.value.trim()) return;
        if (confirm('Are you sure you want to clear the editor?')) {
          editor.value = '';
          renderMarkdown();
          showToast('Editor cleared');
        }
      });
    }

    if (btnCopy) {
      btnCopy.addEventListener('click', () => {
        if (!editor.value) {
          showToast('Editor is empty');
          return;
        }
        if (window.Moyrix && window.Moyrix.copyToClipboard) {
          window.Moyrix.copyToClipboard(editor.value, () => {
            showToast('Markdown copied to clipboard!');
          });
        }
      });
    }

    if (btnDownload) {
      btnDownload.addEventListener('click', () => {
        const content = editor.value;
        if (!content) {
          showToast('Nothing to download');
          return;
        }
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'document.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Downloaded document.md');
      });
    }

    // View Switching Logic (Split / Preview Only / Editor Only)
    function setView(mode) {
      workspace.classList.remove('preview-only', 'editor-only');
      if (viewSplit) viewSplit.classList.remove('active');
      if (viewPreview) viewPreview.classList.remove('active');
      if (viewEditor) viewEditor.classList.remove('active');

      if (mode === 'preview') {
        workspace.classList.add('preview-only');
        if (viewPreview) viewPreview.classList.add('active');
      } else if (mode === 'editor') {
        workspace.classList.add('editor-only');
        if (viewEditor) viewEditor.classList.add('active');
      } else {
        if (viewSplit) viewSplit.classList.add('active');
      }
    }

    if (viewSplit) viewSplit.addEventListener('click', () => setView('split'));
    if (viewPreview) viewPreview.addEventListener('click', () => setView('preview'));
    if (viewEditor) viewEditor.addEventListener('click', () => setView('editor'));

    // Initial Load: Populated with sample document
    editor.value = SAMPLE_MARKDOWN;
    renderMarkdown();
  });
})();
