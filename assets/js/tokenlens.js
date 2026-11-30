/**
 * TokenLens - Browser-Native Token Analysis & LLM Text Budgeting
 * Part of Moiryx Labs (https://moiryx.github.io)
 *
 * 100% Client-Side Processing. No external APIs or telemetry.
 */

(function () {
  'use strict';

  // --- MODEL DEFINITIONS & PRESETS ---
  const MODEL_PROFILES = {
    'gpt-4o': {
      name: 'GPT-4o / GPT-4o mini',
      family: 'OpenAI (o200k_base)',
      contextWindow: 128000,
      maxOutput: 16384,
      tokenizerType: 'bpe-approx',
      avgCharsPerToken: 3.85,
      inputCostPerM: 2.50,
      outputCostPerM: 10.00,
      description: 'OpenAI flagship multimodal model with o200k vocabulary'
    },
    'gpt-4-turbo': {
      name: 'GPT-4 Turbo',
      family: 'OpenAI (cl100k_base)',
      contextWindow: 128000,
      maxOutput: 4096,
      tokenizerType: 'bpe-cl100k',
      avgCharsPerToken: 3.75,
      inputCostPerM: 10.00,
      outputCostPerM: 30.00,
      description: 'OpenAI high-capability model with cl100k vocabulary'
    },
    'gpt-3.5-turbo': {
      name: 'GPT-3.5 Turbo',
      family: 'OpenAI (cl100k_base)',
      contextWindow: 16385,
      maxOutput: 4096,
      tokenizerType: 'bpe-cl100k',
      avgCharsPerToken: 3.75,
      inputCostPerM: 0.50,
      outputCostPerM: 1.50,
      description: 'Fast legacy OpenAI model'
    },
    'claude-3-5-sonnet': {
      name: 'Claude 3.5 Sonnet',
      family: 'Anthropic Claude',
      contextWindow: 200000,
      maxOutput: 8192,
      tokenizerType: 'heuristic',
      avgCharsPerToken: 3.55,
      inputCostPerM: 3.00,
      outputCostPerM: 15.00,
      description: 'Anthropic flagship reasoning model (approx. 3.55 chars/tok)'
    },
    'claude-3-haiku': {
      name: 'Claude 3 / 3.5 Haiku',
      family: 'Anthropic Claude',
      contextWindow: 200000,
      maxOutput: 8192,
      tokenizerType: 'heuristic',
      avgCharsPerToken: 3.60,
      inputCostPerM: 0.80,
      outputCostPerM: 4.00,
      description: 'Fast, cost-efficient Anthropic model'
    },
    'llama-3-70b': {
      name: 'Llama 3 / 3.1 (8B & 70B)',
      family: 'Meta Open Weights (Tiktoken 128k)',
      contextWindow: 128000,
      maxOutput: 8192,
      tokenizerType: 'bpe-approx',
      avgCharsPerToken: 3.80,
      inputCostPerM: 0.59,
      outputCostPerM: 0.79,
      description: 'Meta open weights tokenizer with 128k token vocabulary'
    },
    'gemini-1-5-pro': {
      name: 'Gemini 1.5 Pro',
      family: 'Google DeepMind (SentencePiece)',
      contextWindow: 2000000,
      maxOutput: 8192,
      tokenizerType: 'heuristic',
      avgCharsPerToken: 3.90,
      inputCostPerM: 1.25,
      outputCostPerM: 5.00,
      description: 'Google 2M ultra-long context multimodal model'
    },
    'gemini-1-5-flash': {
      name: 'Gemini 1.5 Flash',
      family: 'Google DeepMind',
      contextWindow: 1000000,
      maxOutput: 8192,
      tokenizerType: 'heuristic',
      avgCharsPerToken: 3.90,
      inputCostPerM: 0.075,
      outputCostPerM: 0.30,
      description: 'Google high-speed lightweight model'
    },
    'mistral-large': {
      name: 'Mistral Large 2',
      family: 'Mistral AI',
      contextWindow: 128000,
      maxOutput: 8192,
      tokenizerType: 'bpe-approx',
      avgCharsPerToken: 3.75,
      inputCostPerM: 2.00,
      outputCostPerM: 6.00,
      description: 'Mistral frontier model'
    },
    'custom': {
      name: 'Custom Configuration',
      family: 'Custom User Settings',
      contextWindow: 128000,
      maxOutput: 4096,
      tokenizerType: 'heuristic',
      avgCharsPerToken: 4.00,
      inputCostPerM: 2.00,
      outputCostPerM: 8.00,
      description: 'User-defined context window, token ratio, and pricing'
    }
  };

  const SAMPLE_TEXT = `System: You are an expert code architect assisting a software engineer.

Task: Review the following Python function for concurrency bottlenecks, memory consumption, and edge cases. Ensure compliance with PEP-8 guidelines.

\`\`\`python
import asyncio
import aiohttp
from typing import List, Dict, Any

async def fetch_all(urls: List[str], max_concurrency: int = 10) -> List[Dict[str, Any]]:
    semaphore = asyncio.Semaphore(max_concurrency)
    async with aiohttp.ClientSession() as session:
        async def fetch(url: str):
            async with semaphore:
                async with session.get(url, timeout=15) as response:
                    return await response.json()
        tasks = [fetch(u) for u in urls]
        return await asyncio.gather(*tasks, return_exceptions=True)
\`\`\`

Provide your findings in prioritized order with concrete refactoring recommendations and revised code.`;

  // --- TOKENIZER & TEXT ANALYSIS CORE ---

  /**
   * High-fidelity BPE rule chunker based on the cl100k_base / modern LLM splitting pattern.
   * Splits text into plausible sub-token chunks without claiming to be an exact proprietary
   * weight table, and breaks down words into subword/punctuation units.
   */
  function tokenizeText(text, modelKey) {
    if (!text || text.length === 0) {
      return { tokens: [], count: 0, method: 'none' };
    }

    const model = MODEL_PROFILES[modelKey] || MODEL_PROFILES['gpt-4o'];

    // 1. Regex pre-tokenization split (GPT cl100k pattern inspired)
    // Splits contractions, letters, numbers, punctuation, spaces, and newlines
    const bpeRegex = /'(?:[sStT]|re|ve|m|ll|d)|[^\r\n\p{L}\p{N}]?[\p{L}]+|\p{N}{1,3}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/gu;
    
    let matches = text.match(bpeRegex);
    if (!matches) {
      matches = [text];
    }

    const tokens = [];

    for (let i = 0; i < matches.length; i++) {
      const piece = matches[i];

      // For CJK (Chinese, Japanese, Korean) characters, each character is usually 1-2 tokens
      if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/.test(piece)) {
        for (const char of piece) {
          tokens.push(char);
        }
        continue;
      }

      // Check piece length: in modern BPE, long words (> 6-8 chars) or long punctuation strings
      // are typically divided into multiple subword tokens.
      if (piece.length <= 4) {
        tokens.push(piece);
      } else if (piece.length <= 8) {
        // Common 5-8 char words often stay as 1 or 2 tokens
        // Split roughly in half if it's not a common root
        if (/^[A-Za-z]+$/.test(piece) && piece.length >= 7) {
          tokens.push(piece.slice(0, 4));
          tokens.push(piece.slice(4));
        } else {
          tokens.push(piece);
        }
      } else {
        // Words > 8 chars split into ~3-4 char subword chunks
        let remaining = piece;
        while (remaining.length > 0) {
          const chunkSize = remaining.length > 5 ? 4 : remaining.length;
          tokens.push(remaining.slice(0, chunkSize));
          remaining = remaining.slice(chunkSize);
        }
      }
    }

    return {
      tokens: tokens,
      count: tokens.length,
      method: model.tokenizerType
    };
  }

  /**
   * Compute comprehensive text statistics
   */
  function analyzeTextMetrics(text, tokenCount) {
    const charsTotal = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
    
    // Words count (standard whitespace & punctuation division)
    const wordMatches = text.trim().match(/[\p{L}\p{N}_'-]+/gu);
    const words = wordMatches ? wordMatches.length : 0;

    // Paragraph count (delimited by double newlines or non-empty blocks)
    const paragraphs = text.length === 0 ? 0 : text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;

    // Ratios
    const charsPerToken = tokenCount > 0 ? (charsTotal / tokenCount).toFixed(2) : '0.00';
    const tokensPerWord = words > 0 ? (tokenCount / words).toFixed(2) : '0.00';

    return {
      charsTotal,
      charsNoSpaces,
      lines,
      words,
      paragraphs,
      charsPerToken,
      tokensPerWord
    };
  }

  // --- STATE ---
  const state = {
    activeTab: 'analysis', // 'analysis', 'context', 'cost', 'compare'
    selectedModel: 'gpt-4o',
    text: '',
    tokenData: { tokens: [], count: 0, method: 'none' },
    metrics: {},
    visualizerLimit: 1500, // Render at most 1,500 tokens in the DOM for performance
    compareTextA: '',
    compareTextB: '',
    budget: {
      capacity: 128000,
      system: 1500,
      user: 3000,
      output: 4096,
      rag: 10000
    },
    costConfig: {
      inputTokens: 0,
      outputTokens: 1000,
      calls: 1000,
      inputRate: 2.50,
      outputRate: 10.00
    }
  };

  // --- DOM REFERENCES ---
  const elements = {};

  function cacheDOMElements() {
    // Tabs
    elements.tabButtons = document.querySelectorAll('.tl-tab-btn');
    elements.tabPanes = document.querySelectorAll('.tl-tab-pane');

    // Model Selector
    elements.modelSelect = document.getElementById('tl-model-select');
    elements.modelBadge = document.getElementById('tl-model-badge');
    elements.modelDesc = document.getElementById('tl-model-desc');
    elements.modelCtxWindow = document.getElementById('tl-model-ctx-window');

    // Primary Text Inputs
    elements.editor = document.getElementById('tl-editor');
    elements.tokenVisualizer = document.getElementById('tl-token-visualizer');
    elements.btnSample = document.getElementById('tl-btn-sample');
    elements.btnClear = document.getElementById('tl-btn-clear');
    elements.btnCopy = document.getElementById('tl-btn-copy');
    elements.fileInput = document.getElementById('tl-file-input');
    elements.btnUpload = document.getElementById('tl-btn-upload');
    elements.visLimitNotice = document.getElementById('tl-vis-limit-notice');

    // Metrics Displays
    elements.statTokens = document.getElementById('tl-stat-tokens');
    elements.statCharacters = document.getElementById('tl-stat-chars');
    elements.statWords = document.getElementById('tl-stat-words');
    elements.statLines = document.getElementById('tl-stat-lines');
    elements.statCharsPerTok = document.getElementById('tl-stat-cpt');
    elements.statTokPerWord = document.getElementById('tl-stat-tpw');
    elements.statEstimationBadge = document.getElementById('tl-estimation-badge');

    // Context & Gauge
    elements.ctxCapacityText = document.getElementById('tl-ctx-capacity-text');
    elements.ctxUsedText = document.getElementById('tl-ctx-used-text');
    elements.ctxPercentText = document.getElementById('tl-ctx-percent-text');
    elements.ctxProgressBar = document.getElementById('tl-ctx-progress-bar');
    elements.ctxStatusBadge = document.getElementById('tl-ctx-status-badge');

    // Budget Sliders & Inputs
    elements.budgetCapacity = document.getElementById('tl-budget-capacity');
    elements.sliderSystem = document.getElementById('tl-slider-system');
    elements.inputSystem = document.getElementById('tl-val-system');
    elements.sliderUser = document.getElementById('tl-slider-user');
    elements.inputUser = document.getElementById('tl-val-user');
    elements.sliderOutput = document.getElementById('tl-slider-output');
    elements.inputOutput = document.getElementById('tl-val-output');
    elements.sliderRag = document.getElementById('tl-slider-rag');
    elements.inputRag = document.getElementById('tl-val-rag');
    elements.budgetBarSystem = document.getElementById('tl-bbar-system');
    elements.budgetBarUser = document.getElementById('tl-bbar-user');
    elements.budgetBarRag = document.getElementById('tl-bbar-rag');
    elements.budgetBarOutput = document.getElementById('tl-bbar-output');
    elements.budgetRemainingText = document.getElementById('tl-budget-remaining');
    elements.budgetTotalUsedText = document.getElementById('tl-budget-total-used');

    // Cost Calculator Inputs
    elements.costInputTokens = document.getElementById('tl-cost-input-tokens');
    elements.costOutputTokens = document.getElementById('tl-cost-output-tokens');
    elements.costInputRate = document.getElementById('tl-cost-input-rate');
    elements.costOutputRate = document.getElementById('tl-cost-output-rate');
    elements.costCalls = document.getElementById('tl-cost-calls');
    elements.btnSyncCostFromInput = document.getElementById('tl-cost-sync-btn');
    elements.costSingleReq = document.getElementById('tl-cost-single');
    elements.costTotalBatch = document.getElementById('tl-cost-total-batch');
    elements.costInputShare = document.getElementById('tl-cost-input-share');
    elements.costOutputShare = document.getElementById('tl-cost-output-share');

    // Compare Mode
    elements.compareInputA = document.getElementById('tl-compare-a');
    elements.compareInputB = document.getElementById('tl-compare-b');
    elements.compareTokensA = document.getElementById('tl-comp-tok-a');
    elements.compareTokensB = document.getElementById('tl-comp-tok-b');
    elements.compareDeltaTok = document.getElementById('tl-comp-delta-tok');
    elements.compareDeltaPct = document.getElementById('tl-comp-delta-pct');
    elements.compareWordsA = document.getElementById('tl-comp-words-a');
    elements.compareWordsB = document.getElementById('tl-comp-words-b');
    elements.compareCharsA = document.getElementById('tl-comp-chars-a');
    elements.compareCharsB = document.getElementById('tl-comp-chars-b');
    elements.compareClearA = document.getElementById('tl-comp-clear-a');
    elements.compareClearB = document.getElementById('tl-comp-clear-b');
    elements.compareCopyFromMain = document.getElementById('tl-comp-copy-main');
  }

  // --- CORE UI UPDATERS ---

  /**
   * Main text change processor
   */
  function handleTextChange() {
    state.text = elements.editor ? elements.editor.value : '';
    state.tokenData = tokenizeText(state.text, state.selectedModel);
    state.metrics = analyzeTextMetrics(state.text, state.tokenData.count);

    renderMetrics();
    renderTokenVisualizer();
    updateContextBar();
    updateCostSyncButton();
  }

  /**
   * Render top metrics and badges
   */
  function renderMetrics() {
    if (!elements.statTokens) return;

    elements.statTokens.textContent = state.tokenData.count.toLocaleString();
    elements.statCharacters.textContent = state.metrics.charsTotal.toLocaleString();
    elements.statWords.textContent = state.metrics.words.toLocaleString();
    elements.statLines.textContent = state.metrics.lines.toLocaleString();
    elements.statCharsPerTok.textContent = state.metrics.charsPerToken;
    elements.statTokPerWord.textContent = state.metrics.tokensPerWord;

    const model = MODEL_PROFILES[state.selectedModel] || MODEL_PROFILES['gpt-4o'];

    // Method badge
    if (elements.statEstimationBadge) {
      if (model.tokenizerType === 'bpe-cl100k' || model.tokenizerType === 'bpe-approx') {
        elements.statEstimationBadge.textContent = 'Rule-based BPE (Subword)';
        elements.statEstimationBadge.className = 'tl-badge tl-badge-info';
      } else {
        elements.statEstimationBadge.textContent = 'Heuristic Ratio Estimate';
        elements.statEstimationBadge.className = 'tl-badge tl-badge-warning';
      }
    }
  }

  /**
   * Render alternating token chunks in the visualizer pane
   */
  function renderTokenVisualizer() {
    if (!elements.tokenVisualizer) return;

    if (state.tokenData.tokens.length === 0) {
      elements.tokenVisualizer.innerHTML = '<div class="tl-empty-state"><p class="tl-empty-hint">Type, paste, or load text to visualize subword token boundaries.</p></div>';
      if (elements.visLimitNotice) elements.visLimitNotice.hidden = true;
      return;
    }

    const maxTokens = state.visualizerLimit;
    const tokensToRender = state.tokenData.tokens.slice(0, maxTokens);
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < tokensToRender.length; i++) {
      const token = tokensToRender[i];
      const span = document.createElement('span');
      // Alternate through 6 distinct pastel/dark contrasting pill colors
      span.className = `tl-tok tl-tok-${i % 6}`;

      // Escape special whitespace and newlines for clear token inspection
      if (token === '\n') {
        span.classList.add('tl-tok-newline');
        span.textContent = '↵\n';
      } else if (token === '\r\n') {
        span.classList.add('tl-tok-newline');
        span.textContent = '↵\r\n';
      } else if (/^\s+$/.test(token)) {
        span.classList.add('tl-tok-space');
        span.textContent = token.replace(/ /g, '·');
      } else {
        span.textContent = token;
      }

      span.title = `Token #${i + 1} (${token.length} char${token.length === 1 ? '' : 's'})`;
      fragment.appendChild(span);
    }

    elements.tokenVisualizer.innerHTML = '';
    elements.tokenVisualizer.appendChild(fragment);

    // Display notice if text exceeds performance limit
    if (elements.visLimitNotice) {
      if (state.tokenData.tokens.length > maxTokens) {
        elements.visLimitNotice.hidden = false;
        elements.visLimitNotice.textContent = `Showing first ${maxTokens.toLocaleString()} of ${state.tokenData.tokens.length.toLocaleString()} tokens for browser rendering performance.`;
      } else {
        elements.visLimitNotice.hidden = true;
      }
    }
  }

  /**
   * Update the context capacity utilization bar
   */
  function updateContextBar() {
    const model = MODEL_PROFILES[state.selectedModel] || MODEL_PROFILES['gpt-4o'];
    const capacity = model.contextWindow;
    const used = state.tokenData.count;
    const pct = capacity > 0 ? (used / capacity) * 100 : 0;
    const pctFormatted = pct < 0.1 && pct > 0 ? '<0.1%' : `${pct.toFixed(1)}%`;

    if (elements.ctxCapacityText) elements.ctxCapacityText.textContent = `${capacity.toLocaleString()} tokens`;
    if (elements.ctxUsedText) elements.ctxUsedText.textContent = `${used.toLocaleString()} tokens`;
    if (elements.ctxPercentText) elements.ctxPercentText.textContent = pctFormatted;

    if (elements.ctxProgressBar) {
      const boundedPct = Math.min(pct, 100);
      elements.ctxProgressBar.style.width = `${boundedPct}%`;

      elements.ctxProgressBar.classList.remove('tl-bar-safe', 'tl-bar-warning', 'tl-bar-danger');
      if (pct >= 100) {
        elements.ctxProgressBar.classList.add('tl-bar-danger');
      } else if (pct >= 80) {
        elements.ctxProgressBar.classList.add('tl-bar-warning');
      } else {
        elements.ctxProgressBar.classList.add('tl-bar-safe');
      }
    }

    if (elements.ctxStatusBadge) {
      if (pct >= 100) {
        elements.ctxStatusBadge.textContent = 'Context Limit Exceeded';
        elements.ctxStatusBadge.className = 'tl-badge tl-badge-danger';
      } else if (pct >= 80) {
        elements.ctxStatusBadge.textContent = 'High Context Load (>80%)';
        elements.ctxStatusBadge.className = 'tl-badge tl-badge-warning';
      } else {
        elements.ctxStatusBadge.textContent = 'Within Safe Bounds';
        elements.ctxStatusBadge.className = 'tl-badge tl-badge-success';
      }
    }
  }

  /**
   * Handle model change
   */
  function handleModelChange() {
    const key = elements.modelSelect ? elements.modelSelect.value : 'gpt-4o';
    state.selectedModel = key;
    const model = MODEL_PROFILES[key] || MODEL_PROFILES['gpt-4o'];

    if (elements.modelDesc) elements.modelDesc.textContent = model.description;
    if (elements.modelCtxWindow) elements.modelCtxWindow.textContent = `Max Context: ${model.contextWindow.toLocaleString()} tokens`;

    // Sync rates to cost calculator
    if (elements.costInputRate) elements.costInputRate.value = model.inputCostPerM;
    if (elements.costOutputRate) elements.costOutputRate.value = model.outputCostPerM;

    // Sync capacity to budget slider
    if (elements.budgetCapacity) {
      elements.budgetCapacity.value = model.contextWindow;
      state.budget.capacity = model.contextWindow;
    }

    // Recalculate
    handleTextChange();
    updateBudgetCalculator();
    calculateCosts();
  }

  // --- BUDGET PLANNER LOGIC ---

  function setupBudgetPlanner() {
    function bindSliderAndInput(slider, input, key) {
      if (!slider || !input) return;

      slider.addEventListener('input', function () {
        input.value = slider.value;
        state.budget[key] = parseInt(slider.value, 10) || 0;
        updateBudgetCalculator();
      });

      input.addEventListener('input', function () {
        slider.value = input.value;
        state.budget[key] = parseInt(input.value, 10) || 0;
        updateBudgetCalculator();
      });
    }

    bindSliderAndInput(elements.sliderSystem, elements.inputSystem, 'system');
    bindSliderAndInput(elements.sliderUser, elements.inputUser, 'user');
    bindSliderAndInput(elements.sliderRag, elements.inputRag, 'rag');
    bindSliderAndInput(elements.sliderOutput, elements.inputOutput, 'output');

    if (elements.budgetCapacity) {
      elements.budgetCapacity.addEventListener('change', function () {
        const val = parseInt(elements.budgetCapacity.value, 10) || 128000;
        state.budget.capacity = val;
        // Adjust slider maximums
        if (elements.sliderSystem) elements.sliderSystem.max = Math.min(val, 64000);
        if (elements.sliderUser) elements.sliderUser.max = val;
        if (elements.sliderRag) elements.sliderRag.max = val;
        if (elements.sliderOutput) elements.sliderOutput.max = Math.min(val, 32000);
        updateBudgetCalculator();
      });
    }

    // Button to copy current editor token count into User Prompt budget
    const btnSyncUserPrompt = document.getElementById('tl-btn-sync-user-budget');
    if (btnSyncUserPrompt) {
      btnSyncUserPrompt.addEventListener('click', function () {
        const count = state.tokenData.count;
        if (elements.sliderUser && elements.inputUser) {
          elements.sliderUser.value = count;
          elements.inputUser.value = count;
          state.budget.user = count;
          updateBudgetCalculator();
        }
      });
    }
  }

  function updateBudgetCalculator() {
    const capacity = state.budget.capacity || 128000;
    const system = state.budget.system || 0;
    const user = state.budget.user || 0;
    const rag = state.budget.rag || 0;
    const output = state.budget.output || 0;

    const totalUsed = system + user + rag + output;
    const remaining = capacity - totalUsed;

    if (elements.budgetTotalUsedText) {
      elements.budgetTotalUsedText.textContent = `${totalUsed.toLocaleString()} / ${capacity.toLocaleString()} tokens`;
    }

    if (elements.budgetRemainingText) {
      if (remaining < 0) {
        elements.budgetRemainingText.textContent = `Deficit: ${Math.abs(remaining).toLocaleString()} tokens (Exceeds limit!)`;
        elements.budgetRemainingText.className = 'tl-budget-rem tl-danger';
      } else {
        const pctLeft = ((remaining / capacity) * 100).toFixed(1);
        elements.budgetRemainingText.textContent = `${remaining.toLocaleString()} tokens (${pctLeft}% headroom)`;
        elements.budgetRemainingText.className = 'tl-budget-rem tl-success';
      }
    }

    // Segmented bar widths
    if (elements.budgetBarSystem && capacity > 0) {
      const pSys = Math.min((system / capacity) * 100, 100);
      const pUser = Math.min((user / capacity) * 100, 100 - pSys);
      const pRag = Math.min((rag / capacity) * 100, 100 - pSys - pUser);
      const pOut = Math.min((output / capacity) * 100, 100 - pSys - pUser - pRag);

      elements.budgetBarSystem.style.width = `${pSys}%`;
      elements.budgetBarUser.style.width = `${pUser}%`;
      elements.budgetBarRag.style.width = `${pRag}%`;
      elements.budgetBarOutput.style.width = `${pOut}%`;
    }
  }

  // --- COST ESTIMATOR LOGIC ---

  function setupCostCalculator() {
    function onCostInputChange() {
      calculateCosts();
    }

    if (elements.costInputTokens) elements.costInputTokens.addEventListener('input', onCostInputChange);
    if (elements.costOutputTokens) elements.costOutputTokens.addEventListener('input', onCostInputChange);
    if (elements.costInputRate) elements.costInputRate.addEventListener('input', onCostInputChange);
    if (elements.costOutputRate) elements.costOutputRate.addEventListener('input', onCostInputChange);
    if (elements.costCalls) elements.costCalls.addEventListener('input', onCostInputChange);

    if (elements.btnSyncCostFromInput) {
      elements.btnSyncCostFromInput.addEventListener('click', function () {
        if (elements.costInputTokens) {
          elements.costInputTokens.value = state.tokenData.count;
          calculateCosts();
        }
      });
    }

    // Volume preset pills
    const volumeButtons = document.querySelectorAll('.tl-cost-vol-btn');
    volumeButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        volumeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const vol = parseInt(btn.dataset.volume, 10) || 1000;
        if (elements.costCalls) {
          elements.costCalls.value = vol;
          calculateCosts();
        }
      });
    });
  }

  function updateCostSyncButton() {
    if (elements.btnSyncCostFromInput) {
      elements.btnSyncCostFromInput.textContent = `Sync from Editor (${state.tokenData.count.toLocaleString()} tok)`;
    }
  }

  function calculateCosts() {
    const inTokens = parseInt(elements.costInputTokens ? elements.costInputTokens.value : 0, 10) || 0;
    const outTokens = parseInt(elements.costOutputTokens ? elements.costOutputTokens.value : 0, 10) || 0;
    const inRate = parseFloat(elements.costInputRate ? elements.costInputRate.value : 0) || 0;
    const outRate = parseFloat(elements.costOutputRate ? elements.costOutputRate.value : 0) || 0;
    const calls = parseInt(elements.costCalls ? elements.costCalls.value : 1000, 10) || 1;

    // Per million pricing formula
    const singleInCost = (inTokens / 1000000) * inRate;
    const singleOutCost = (outTokens / 1000000) * outRate;
    const singleTotal = singleInCost + singleOutCost;

    const batchInCost = singleInCost * calls;
    const batchOutCost = singleOutCost * calls;
    const batchTotal = singleTotal * calls;

    function formatCurrency(val) {
      if (val === 0) return '$0.00';
      if (val < 0.0001) return '<$0.0001';
      if (val < 0.01) return `$${val.toFixed(4)}`;
      if (val < 10) return `$${val.toFixed(3)}`;
      return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    if (elements.costSingleReq) elements.costSingleReq.textContent = formatCurrency(singleTotal);
    if (elements.costTotalBatch) elements.costTotalBatch.textContent = formatCurrency(batchTotal);
    if (elements.costInputShare) elements.costInputShare.textContent = `${formatCurrency(batchInCost)} (${inTokens.toLocaleString()} in × ${calls.toLocaleString()})`;
    if (elements.costOutputShare) elements.costOutputShare.textContent = `${formatCurrency(batchOutCost)} (${outTokens.toLocaleString()} out × ${calls.toLocaleString()})`;
  }

  // --- PROMPT COMPARISON LOGIC ---

  function setupComparisonMode() {
    function updateComparison() {
      const textA = elements.compareInputA ? elements.compareInputA.value : '';
      const textB = elements.compareInputB ? elements.compareInputB.value : '';

      const tokensA = tokenizeText(textA, state.selectedModel).count;
      const tokensB = tokenizeText(textB, state.selectedModel).count;

      const wordsA = (textA.trim().match(/[\p{L}\p{N}_'-]+/gu) || []).length;
      const wordsB = (textB.trim().match(/[\p{L}\p{N}_'-]+/gu) || []).length;

      const deltaTok = tokensB - tokensA;
      const pctDelta = tokensA > 0 ? ((deltaTok / tokensA) * 100).toFixed(1) : (tokensB > 0 ? '+100' : '0.0');

      if (elements.compareTokensA) elements.compareTokensA.textContent = tokensA.toLocaleString();
      if (elements.compareTokensB) elements.compareTokensB.textContent = tokensB.toLocaleString();

      if (elements.compareWordsA) elements.compareWordsA.textContent = wordsA.toLocaleString();
      if (elements.compareWordsB) elements.compareWordsB.textContent = wordsB.toLocaleString();

      if (elements.compareCharsA) elements.compareCharsA.textContent = textA.length.toLocaleString();
      if (elements.compareCharsB) elements.compareCharsB.textContent = textB.length.toLocaleString();

      if (elements.compareDeltaTok) {
        if (deltaTok > 0) {
          elements.compareDeltaTok.textContent = `+${deltaTok.toLocaleString()} tokens`;
          elements.compareDeltaTok.className = 'tl-comp-delta tl-danger';
        } else if (deltaTok < 0) {
          elements.compareDeltaTok.textContent = `${deltaTok.toLocaleString()} tokens`;
          elements.compareDeltaTok.className = 'tl-comp-delta tl-success';
        } else {
          elements.compareDeltaTok.textContent = '0 (Identical)';
          elements.compareDeltaTok.className = 'tl-comp-delta';
        }
      }

      if (elements.compareDeltaPct) {
        const sign = deltaTok > 0 ? '+' : '';
        elements.compareDeltaPct.textContent = `${sign}${pctDelta}% change`;
      }
    }

    if (elements.compareInputA) elements.compareInputA.addEventListener('input', updateComparison);
    if (elements.compareInputB) elements.compareInputB.addEventListener('input', updateComparison);

    if (elements.compareClearA) {
      elements.compareClearA.addEventListener('click', () => {
        if (elements.compareInputA) {
          elements.compareInputA.value = '';
          updateComparison();
        }
      });
    }

    if (elements.compareClearB) {
      elements.compareClearB.addEventListener('click', () => {
        if (elements.compareInputB) {
          elements.compareInputB.value = '';
          updateComparison();
        }
      });
    }

    if (elements.compareCopyFromMain) {
      elements.compareCopyFromMain.addEventListener('click', () => {
        if (elements.compareInputA) {
          elements.compareInputA.value = state.text;
          updateComparison();
        }
      });
    }
  }

  // --- ACTIONS & EVENT LISTENERS ---

  function setupEventListeners() {
    // Tab switching
    elements.tabButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const targetTab = btn.dataset.tab;
        state.activeTab = targetTab;

        elements.tabButtons.forEach(b => b.classList.remove('active'));
        elements.tabPanes.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const targetPane = document.getElementById(`tl-pane-${targetTab}`);
        if (targetPane) targetPane.classList.add('active');
      });
    });

    // Primary editor input
    if (elements.editor) {
      elements.editor.addEventListener('input', handleTextChange);
    }

    // Model selection
    if (elements.modelSelect) {
      elements.modelSelect.addEventListener('change', handleModelChange);
    }

    // Load sample text
    if (elements.btnSample) {
      elements.btnSample.addEventListener('click', function () {
        if (elements.editor) {
          elements.editor.value = SAMPLE_TEXT;
          handleTextChange();
        }
      });
    }

    // Clear text
    if (elements.btnClear) {
      elements.btnClear.addEventListener('click', function () {
        if (elements.editor) {
          elements.editor.value = '';
          handleTextChange();
        }
      });
    }

    // Copy text
    if (elements.btnCopy) {
      elements.btnCopy.addEventListener('click', function () {
        if (!state.text) return;
        navigator.clipboard.writeText(state.text).then(() => {
          const original = elements.btnCopy.innerHTML;
          elements.btnCopy.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => {
            elements.btnCopy.innerHTML = original;
          }, 1800);
        }).catch(err => {
          console.error('Copy failed:', err);
        });
      });
    }

    // Upload file
    if (elements.btnUpload && elements.fileInput) {
      elements.btnUpload.addEventListener('click', function () {
        elements.fileInput.click();
      });

      elements.fileInput.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function (evt) {
          if (elements.editor) {
            elements.editor.value = evt.target.result;
            handleTextChange();
          }
        };
        reader.readAsText(file);
        // Reset file input so same file can be loaded again if desired
        elements.fileInput.value = '';
      });
    }
  }

  // --- INITIALIZATION ---

  function init() {
    cacheDOMElements();
    setupEventListeners();
    setupBudgetPlanner();
    setupCostCalculator();
    setupComparisonMode();

    // Initial state trigger
    handleModelChange();

    // Default sample text on empty load
    if (elements.editor && !elements.editor.value) {
      elements.editor.value = SAMPLE_TEXT;
      handleTextChange();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
