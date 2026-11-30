# Moyrix Labs (`moiryx.github.io`)

Fast, lightweight, privacy-first developer utilities. Zero trackers, no accounts, and 100% client-side computation.

## 🚀 Website & Architecture

- **Website**: [https://moiryx.github.io/](https://moiryx.github.io/)
- **Organization**: [Moiryx](https://github.com/Moiryx)
- **Primary Source Directory**: `/frontend`

### Architectural Pillars

1. **Independent Tool Architecture**: Every tool lives under its own crawlable, bookmarkable directory `/tools/<tool-slug>/index.html` with dedicated metadata, page title, and canonical links.
2. **Client-Side Privacy**: Utilities execute exclusively in the client's browser sandbox. No user code, tokens, or files are sent to remote servers.
3. **No Heavy Runtimes**: Standard HTML5, CSS3, and vanilla JavaScript without framework overhead or complex build systems.
4. **GitHub Pages Compatible**: Fully static and deployable directly on GitHub Pages.

### Directory Structure

```text
MoyrixLabs/
├── frontend/
│   ├── index.html                  # Homepage with search, filter, and utility directory
│   ├── 404.html                    # Independent 404 handler
│   ├── robots.txt                  # Search engine crawl directives
│   ├── sitemap.xml                 # XML sitemap indexing all tools
│   ├── assets/
│   │   ├── css/
│   │   │   ├── base.css            # Design tokens, variables & typography
│   │   │   ├── layout.css          # Core page grid & layout containers
│   │   │   ├── components.css      # Cards, search, pills, headers & buttons
│   │   │   └── responsive.css      # Breakpoints & mobile navigation
│   │   ├── js/
│   │   │   ├── shared.js           # Shared utilities (clipboard, escaping, debounce)
│   │   │   └── main.js             # Filter/search logic & mobile menu
│   │   └── images/                 # Static brand assets & graphics
│   └── tools/
│       ├── json-doctor/index.html
│       ├── tokenlens/index.html
│       ├── difflens/index.html
│       ├── quickqr/index.html
│       ├── markdown-viewer/index.html
│       ├── imagekit/index.html
│       ├── pixelkit/index.html
│       ├── svglab/index.html
│       ├── regex-studio/index.html
│       ├── subnetlab/index.html
│       ├── numberlab/index.html
│       ├── croncraft/index.html
│       ├── deadline/index.html
│       ├── textforge/index.html
│       └── hashbox/index.html
├── index.html                      # Root entry & GitHub Pages redirector to /frontend/
└── README.md                       # Repository documentation
```

### Development & Local Preview

Run any local HTTP server from the repository root:

```bash
# Python
python -m http.server 8000

# or Node.js npx
npx serve .
```

Open `http://localhost:8000` or `http://localhost:8000/frontend/` in your browser.
