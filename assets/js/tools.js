/**
 * Moiryx Labs - Centralized Tool Registry (tools.js)
 * Single source of truth for planned, upcoming, and available developer tools.
 */

(function () {
  'use strict';

  const baseUrl = (window.MOYRIX_CONFIG && window.MOYRIX_CONFIG.toolsUrl) || '/tools/';

  window.MOYRIX_TOOLS = Object.freeze([
    {
      slug: 'json-doctor',
      name: 'JSON Doctor',
      url: `${baseUrl}json-doctor/`,
      category: 'data',
      categoryLabel: 'Data & Formats',
      description: 'Format, validate, minify, and repair malformed JSON, search interactive trees, and convert JSON to CSV with zero cloud roundtrips.',
      keywords: ['json', 'formatter', 'validator', 'parser', 'repair', 'linter', 'beautifier', 'tree', 'schema'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>'
    },
    {
      slug: 'tokenlens',
      name: 'TokenLens',
      url: `${baseUrl}tokenlens/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Real-time LLM token counter, token breakdown visualizer, context window utilization meter, prompt budget planner, and cost estimator.',
      keywords: ['token', 'counter', 'tokenizer', 'gpt', 'claude', 'tiktoken', 'llm', 'ai', 'bpe', 'cost', 'prompt'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line>'
    },
    {
      slug: 'difflens',
      name: 'DiffLens',
      url: `${baseUrl}difflens/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Side-by-side and unified text and code comparison with Myers line diffing and intraline character highlighting.',
      keywords: ['diff', 'compare', 'text', 'code', 'files', 'side-by-side', 'patch', 'unified'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>'
    },
    {
      slug: 'quickqr',
      name: 'QuickQR',
      url: `${baseUrl}quickqr/`,
      category: 'graphics',
      categoryLabel: 'Images & Graphics',
      description: 'Generate crisp vector QR codes for Wi-Fi, URLs, vCards, Email, and SMS with custom styling entirely in your browser.',
      keywords: ['qr', 'code', 'generator', 'scanner', 'barcode', 'wifi', 'vcard', 'svg'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect>'
    },
    {
      slug: 'markdown-viewer',
      name: 'Markdown Viewer',
      url: `${baseUrl}markdown-viewer/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Online Markdown editor with live split-screen preview, GitHub-Flavored Markdown, code syntax highlighting, and browser-local privacy.',
      keywords: ['markdown', 'md', 'preview', 'render', 'editor', 'gfm', 'syntax highlighting'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>'
    },
    {
      slug: 'imagekit',
      name: 'ImageKit',
      url: `${baseUrl}imagekit/`,
      category: 'graphics',
      categoryLabel: 'Images & Graphics',
      description: 'Client-side batch image optimization, format conversion (WebP/AVIF), resizing, and compression.',
      keywords: ['image', 'converter', 'compress', 'webp', 'png', 'jpeg', 'resize', 'crop'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: false,
      iconSvg: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>'
    },
    {
      slug: 'pixelkit',
      name: 'PixelKit',
      url: `${baseUrl}pixelkit/`,
      category: 'graphics',
      categoryLabel: 'Images & Graphics',
      description: 'Color palette studio, WCAG accessibility contrast tester, and HEX/RGB/HSL conversion engine.',
      keywords: ['color', 'picker', 'palette', 'contrast', 'ratio', 'wcag', 'eyedropper', 'hex', 'rgb'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: false,
      iconSvg: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>'
    },
    {
      slug: 'svglab',
      name: 'SVGLab',
      url: `${baseUrl}svglab/`,
      category: 'graphics',
      categoryLabel: 'Images & Graphics',
      description: 'Interactive SVG minifier, code cleaner, sprite generator, and real-time path inspection canvas.',
      keywords: ['svg', 'optimizer', 'minify', 'clean', 'editor', 'preview', 'vector', 'path', 'sprite'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"></polygon>'
    },
    {
      slug: 'regex-studio',
      name: 'Regex Studio',
      url: `${baseUrl}regex-studio/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Test, debug, and visualize regular expressions with real-time match highlighting, capture groups, explanations, and replacement testing.',
      keywords: ['regex', 'regular', 'expressions', 'tester', 'matcher', 'visualizer', 'flags', 'cheatsheet', 'debugger', 'replace'],
      status: 'Available',
      statusClass: 'ready',
      featured: true,
      iconSvg: '<circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line><line x1="12" y1="8" x2="12" y2="16"></line>'
    },
    {
      slug: 'subnetlab',
      name: 'SubnetLab',
      url: `${baseUrl}subnetlab/`,
      category: 'system',
      categoryLabel: 'System & Network',
      description: 'Visual CIDR calculator, network mask breakdown, and usable IP range calculator for IPv4 & IPv6.',
      keywords: ['subnet', 'cidr', 'ip', 'network', 'calculator', 'mask', 'broadcast', 'ipv4', 'ipv6'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: true,
      iconSvg: '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line>'
    },
    {
      slug: 'numberlab',
      name: 'NumberLab',
      url: `${baseUrl}numberlab/`,
      category: 'system',
      categoryLabel: 'System & Network',
      description: 'Simultaneous base converter (Hex, Dec, Bin, Oct), bitwise explorer, and IEEE-754 float inspector.',
      keywords: ['base', 'converter', 'binary', 'hex', 'decimal', 'octal', 'bitwise', 'float', 'ieee754'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: false,
      iconSvg: '<line x1="4" y1="9" x2="20" y2="9"></line><line x1="4" y1="15" x2="20" y2="15"></line><line x1="10" y1="3" x2="8" y2="21"></line><line x1="16" y1="3" x2="14" y2="21"></line>'
    },
    {
      slug: 'croncraft',
      name: 'CronCraft',
      url: `${baseUrl}croncraft/`,
      category: 'system',
      categoryLabel: 'System & Network',
      description: 'Human-readable cron schedule explainer, visual expression builder, and next run-time calculator.',
      keywords: ['cron', 'job', 'schedule', 'parser', 'generator', 'expression', 'timetable'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: true,
      iconSvg: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>'
    },
    {
      slug: 'deadline',
      name: 'Deadline',
      url: `${baseUrl}deadline/`,
      category: 'system',
      categoryLabel: 'System & Network',
      description: 'Unix timestamp conversion, millisecond precision clocks, ISO-8601 formatting, and timezone diffs.',
      keywords: ['timestamp', 'unix', 'epoch', 'epoch converter', 'timezone', 'utc', 'rfc3339'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: true,
      iconSvg: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>'
    },
    {
      slug: 'textforge',
      name: 'TextForge',
      url: `${baseUrl}textforge/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Clean, sort, deduplicate lines, transform cases (camel, snake, kebab), normalize whitespace, and encode text instantly.',
      keywords: ['text', 'transformer', 'case converter', 'sort', 'deduplicate', 'slugify', 'base64', 'urlencode', 'cleaner', 'formatter'],
      status: 'Available',
      statusClass: 'ready',
      featured: false,
      iconSvg: '<polyline points="4 7 4 4 20 4 20 7"></polyline><line x1="9" y1="20" x2="15" y2="20"></line><line x1="12" y1="4" x2="12" y2="20"></line>'
    },
    {
      slug: 'hashbox',
      name: 'HashBox',
      url: `${baseUrl}hashbox/`,
      category: 'security',
      categoryLabel: 'Security & Crypto',
      description: 'Compute cryptographic hashes (SHA-256, SHA-512, MD5) and verify file checksums right in the browser.',
      keywords: ['hash', 'md5', 'sha256', 'sha512', 'hmac', 'checksum', 'crypto', 'integrity'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: true,
      iconSvg: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'
    },
    {
      slug: 'csv-studio',
      name: 'CSV Studio',
      url: `${baseUrl}csv-studio/`,
      category: 'data',
      categoryLabel: 'Data & Formats',
      description: 'View, search, sort, filter and convert CSV datasets directly in your browser.',
      keywords: ['csv', 'tsv', 'csv viewer', 'csv reader', 'csv filter', 'csv sorter', 'csv to json', 'data', 'table'],
      status: 'Available',
      statusClass: 'ready',
      featured: false,
      iconSvg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="16" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>'
    },
    {
      slug: 'jwt-inspector',
      name: 'JWT Inspector',
      url: `${baseUrl}jwt-inspector/`,
      category: 'security',
      categoryLabel: 'Security & Crypto',
      description: 'Decode JWT headers and payloads, inspect claims and expiration timestamps locally.',
      keywords: ['jwt', 'token', 'decode', 'json web token', 'claims', 'auth', 'security'],
      status: 'Available',
      statusClass: 'ready',
      featured: false,
      iconSvg: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path><circle cx="12" cy="16" r="1"></circle>'
    },
    {
      slug: 'url-lab',
      name: 'URL Lab',
      url: `${baseUrl}url-lab/`,
      category: 'data',
      categoryLabel: 'Data & Formats',
      description: 'Parse URLs, inspect query parameters, encode and decode URL components, and rebuild URLs.',
      keywords: ['url', 'uri', 'encode', 'decode', 'query', 'params', 'parser', 'link'],
      status: 'Available',
      statusClass: 'ready',
      featured: false,
      iconSvg: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>'
    },
    {
      slug: 'sql-formatter',
      name: 'SQL Formatter',
      url: `${baseUrl}sql-formatter/`,
      category: 'text',
      categoryLabel: 'Text & Code',
      description: 'Format, beautify, organize and minify SQL queries across PostgreSQL, MySQL, SQLite, and ANSI standards.',
      keywords: ['sql', 'formatter', 'beautifier', 'database', 'query', 'mysql', 'postgres', 'sqlite', 'minifier', 'pretty printer'],
      status: 'Available',
      statusClass: 'ready',
      featured: false,
      iconSvg: '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>'
    },
    {
      slug: 'colorlab',
      name: 'ColorLab',
      url: `${baseUrl}colorlab/`,
      category: 'graphics',
      categoryLabel: 'Images & Graphics',
      description: 'Explore colors, convert HEX, RGB and HSL values, create palettes and check contrast.',
      keywords: ['color', 'palette', 'hex', 'rgb', 'hsl', 'contrast', 'wcag', 'picker'],
      status: 'Coming soon',
      statusClass: 'soon',
      featured: false,
      iconSvg: '<circle cx="12" cy="12" r="10"></circle><path d="M12 2a7 7 0 0 0 7 7c0 3-2 5-2 5s-2 2-2 4a3 3 0 0 1-6 0c0-2-2-4-2-4s-2-2-2-5a7 7 0 0 0 7-7z"></path>'
    }
  ]);
})();
