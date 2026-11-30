/**
 * Moyrix Labs - Main Application Script (main.js)
 * Handles tool filtering, dynamic search, mobile navigation, and keyboard shortcuts
 * using MOYRIX_TOOLS as the single source of truth for tool metadata.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Mobile Menu Toggle
  const mobileToggle = document.getElementById('mobileNavToggle');
  const navMenu = document.getElementById('navMenu');

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', !isExpanded);
      navMenu.classList.toggle('open');
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mobileToggle.contains(e.target) && !navMenu.contains(e.target)) {
        navMenu.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Tool Search & Category Filter
  const searchInput = document.getElementById('toolSearch');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const emptyState = document.getElementById('noResultsState');

  // Index tools by slug from MOYRIX_TOOLS registry
  const toolRegistry = Array.isArray(window.MOYRIX_TOOLS) ? window.MOYRIX_TOOLS : [];
  const toolsMap = new Map();
  toolRegistry.forEach((tool) => {
    toolsMap.set(tool.slug, tool);
  });

  // Query tool cards present in static DOM
  const toolCards = document.querySelectorAll('.tool-card');

  let currentCategory = 'all';
  let currentSearchQuery = '';

  function filterTools() {
    let visibleCount = 0;

    toolCards.forEach((card) => {
      // Find matching metadata from centralized registry if available, fallback to DOM attributes
      const slugMatch = (card.getAttribute('href') || '').match(/\/tools\/([a-z0-9-]+)\/?/);
      const slug = slugMatch ? slugMatch[1] : '';
      const meta = toolsMap.get(slug);

      const cardCategory = meta ? meta.category : (card.getAttribute('data-category') || '');
      const cardTitle = (meta ? meta.name : (card.getAttribute('data-name') || '')).toLowerCase();
      const cardKeywords = meta
        ? meta.keywords.join(' ').toLowerCase()
        : (card.getAttribute('data-keywords') || '').toLowerCase();
      const cardDesc = (meta
        ? meta.description
        : (card.querySelector('.tool-desc')?.textContent || '')
      ).toLowerCase();

      const matchesCategory = currentCategory === 'all' || cardCategory === currentCategory;
      const matchesSearch =
        currentSearchQuery === '' ||
        cardTitle.includes(currentSearchQuery) ||
        cardKeywords.includes(currentSearchQuery) ||
        cardDesc.includes(currentSearchQuery);

      if (matchesCategory && matchesSearch) {
        card.style.display = 'flex';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    if (emptyState) {
      if (visibleCount === 0) {
        emptyState.classList.add('visible');
      } else {
        emptyState.classList.remove('visible');
      }
    }
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearchQuery = e.target.value.trim().toLowerCase();
      filterTools();
    });

    // Keyboard shortcut (Slash '/' or Cmd/Ctrl+K to focus search)
    document.addEventListener('keydown', (e) => {
      if (
        (e.key === '/' && document.activeElement !== searchInput && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === 'Escape' && document.activeElement === searchInput) {
        searchInput.blur();
      }
    });
  }

  if (filterTabs.length > 0) {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        filterTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        currentCategory = tab.getAttribute('data-category') || 'all';
        filterTools();
      });
    });
  }
});
