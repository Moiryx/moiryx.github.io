# Moyrix Labs (`moiryx.github.io`)

Fast, lightweight, privacy-first developer utilities. Zero trackers, no accounts, and 100% client-side computation.

## 🚀 Website & Production URL Architecture

- **Homepage**: [https://moiryx.github.io/](https://moiryx.github.io/)
- **Organization**: [Moiryx](https://github.com/Moiryx)
- **Deployment**: GitHub Pages served directly from the repository root (`/`)

### Clean URL Structure

All pages are served directly from the root with clean URLs:
- Homepage: `https://moiryx.github.io/`
- Independent Tools: `https://moiryx.github.io/tools/<tool-slug>/`
- System Endpoints: `/404.html`, `/robots.txt`, `/sitemap.xml`

### Architectural Pillars

1. **Independent Tool Architecture**: Every tool is located in its own directory `/tools/<tool-slug>/index.html`, accessible directly via clean URLs (`/tools/<tool-slug>/`) with independent metadata, canonical URLs, and direct bookmarkability.
2. **Client-Side Privacy**: Utilities execute exclusively in the client's browser sandbox. No user code, tokens, or files are sent to remote servers.
3. **No Heavy Runtimes**: Standard HTML5, CSS3, and vanilla JavaScript without framework overhead or complex build systems.
4. **Native GitHub Pages Root Deployment**: Root-level files without redirects or nested directory prefixes.

### Repository Layout

```text
MoyrixLabs/
├── index.html                      # Homepage with search, filter, and tool directory
├── 404.html                        # Branded standalone 404 page
├── robots.txt                      # Search engine crawl directives & sitemap reference
├── sitemap.xml                     # XML sitemap indexing all tools
├── assets/
│   ├── css/
│   │   ├── base.css                # Design tokens, variables & typography
│   │   ├── layout.css              # Core page grid & layout containers
│   │   ├── components.css          # Cards, search, pills, headers & buttons
│   │   └── responsive.css          # Breakpoints & mobile navigation
│   ├── js/
│   │   ├── shared.js               # Shared utilities (clipboard, escaping, debounce)
│   │   └── main.js                 # Filter/search logic & mobile menu
│   └── images/                     # Static brand assets & graphics
├── tools/                          # Independent crawlable tool paths
│   ├── tokenlens/index.html
│   ├── json-doctor/index.html
│   ├── difflens/index.html
│   ├── quickqr/index.html
│   ├── markdown-viewer/index.html
│   ├── imagekit/index.html
│   ├── pixelkit/index.html
│   ├── svglab/index.html
│   ├── regex-studio/index.html
│   ├── subnetlab/index.html
│   ├── numberlab/index.html
│   ├── croncraft/index.html
│   ├── deadline/index.html
│   ├── textforge/index.html
│   └── hashbox/index.html
└── README.md                       # Repository documentation
```

### Development & Local Preview

Run any local HTTP server from the repository root:

```bash
# Python 3
python -m http.server 8000

# or Node.js npx
npx serve .
```

Navigate to `http://localhost:8000/` or `http://localhost:8000/tools/<tool-slug>/`.
