/**
 * SQL Formatter - Professional Browser-Native SQL Beautifier & Minifier
 * Part of Moiryx Labs (https://moiryx.github.io)
 *
 * 100% Client-Side Processing. No external APIs or telemetry.
 */

(function () {
  'use strict';

  // --- SAMPLE SQL QUERIES LIBRARY ---
  const SAMPLE_QUERIES = [
    {
      id: 'complex-join',
      title: 'Complex Multi-Table JOIN',
      desc: 'Multiple INNER and LEFT joins with aliases, aggregations and filters',
      sql: `select u.id,u.name,u.email,count(o.id) as order_count,coalesce(sum(o.total_amount),0) as total_spent,max(o.created_at) as last_order_date from users u inner join user_profiles p on u.id=p.user_id left join orders o on u.id=o.user_id and o.status not in ('cancelled','refunded') where u.active=1 and u.created_at>='2025-01-01' group by u.id,u.name,u.email having count(o.id)>=3 order by total_spent desc,u.name asc limit 50;`
    },
    {
      id: 'cte-window',
      title: 'CTE & Window Functions',
      desc: 'Common Table Expression (WITH) and RANK() over partitions',
      sql: `with monthly_sales as (select employee_id,department_id,date_trunc('month',sale_date) as sales_month,sum(amount) as total_revenue from sales where sale_date between '2025-01-01' and '2025-12-31' group by employee_id,department_id,date_trunc('month',sale_date)),ranked_sales as (select employee_id,department_id,sales_month,total_revenue,rank() over (partition by department_id,sales_month order by total_revenue desc) as dept_rank,sum(total_revenue) over (partition by department_id) as dept_annual_total from monthly_sales) select r.employee_id,e.first_name || ' ' || e.last_name as full_name,d.department_name,r.sales_month,r.total_revenue,r.dept_rank from ranked_sales r join employees e on r.employee_id=e.id join departments d on r.department_id=d.id where r.dept_rank<=3 order by d.department_name,r.sales_month,r.dept_rank;`
    },
    {
      id: 'nested-subqueries',
      title: 'Nested Subqueries with EXISTS',
      desc: 'Correlated subqueries, IN lists and EXISTS clauses',
      sql: `select p.id,p.product_name,p.sku,p.unit_price from products p where p.is_active=true and p.category_id in (select c.id from categories c where c.is_visible=true and c.department='Electronics') and exists (select 1 from inventory i where i.product_id=p.id and i.quantity_on_hand>0 and i.warehouse_id in (select w.id from warehouses w where w.region='APAC')) and p.id not in (select product_id from discontinued_items where effective_date<=current_date);`
    },
    {
      id: 'case-expression',
      title: 'CASE Expression & Status Logic',
      desc: 'Multiple condition WHEN/THEN branches with fallback ELSE',
      sql: `select customer_id,account_number,credit_score,annual_income,case when credit_score>=750 and annual_income>=80000 then 'Tier 1 - Platinum Preferred' when credit_score>=700 and annual_income>=50000 then 'Tier 2 - Gold Standard' when credit_score>=650 then 'Tier 3 - Silver Classic' else 'Tier 4 - Subprime Review Required' end as customer_tier,case when days_past_due=0 then 'Current' when days_past_due between 1 and 30 then 'Late 30' when days_past_due between 31 and 60 then 'Late 60' else 'Default Risk' end as delinquency_status from loan_accounts where status='ACTIVE';`
    },
    {
      id: 'insert-update-delete',
      title: 'DML (INSERT, UPDATE, DELETE)',
      desc: 'Multiple DML statements in sequence',
      sql: `insert into audit_logs (event_type,user_id,ip_address,created_at,metadata) values ('USER_LOGIN',1042,'192.168.1.45',current_timestamp,'{"browser":"Chrome","os":"Windows"}'); update users set last_login_at=current_timestamp,login_count=login_count+1,failed_attempts=0 where id=1042; delete from user_sessions where user_id=1042 and expires_at<current_timestamp;`
    },
    {
      id: 'create-table',
      title: 'DDL (CREATE TABLE & Constraints)',
      desc: 'Table schema creation with primary/foreign keys and check constraints',
      sql: `create table customer_orders (order_id bigserial primary key,customer_id integer not null references customers(id) on delete restrict,order_number varchar(64) not null unique,order_status varchar(32) default 'PENDING' check (order_status in ('PENDING','PROCESSING','SHIPPED','DELIVERED','CANCELLED')),subtotal numeric(12,2) not null check (subtotal>=0),tax_amount numeric(12,2) default 0.00 check (tax_amount>=0),total_amount numeric(12,2) not null check (total_amount>=0),shipping_address text not null,created_at timestamp with time zone default current_timestamp,updated_at timestamp with time zone default current_timestamp);`
    }
  ];

  const DEFAULT_SAMPLE_SQL = `select u.id,u.name,o.total,count(i.id) as item_count from users u inner join orders o on u.id=o.user_id left join order_items i on o.id=i.order_id where o.total>100 and u.active=1 group by u.id,u.name,o.total having count(i.id)>=2 order by o.total desc limit 20;`;

  // --- SQL KEYWORD DICTIONARIES ---
  const MAJOR_CLAUSES = [
    'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY',
    'LIMIT', 'OFFSET', 'FETCH FIRST',
    'INSERT INTO', 'VALUES',
    'UPDATE', 'SET',
    'DELETE FROM', 'DELETE',
    'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE',
    'CREATE INDEX', 'DROP INDEX',
    'CREATE VIEW', 'DROP VIEW',
    'WITH',
    'UNION ALL', 'UNION', 'INTERSECT', 'EXCEPT'
  ];

  const JOIN_CLAUSES = [
    'INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN',
    'CROSS JOIN', 'NATURAL JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'JOIN',
    'STRAIGHT_JOIN'
  ];

  const LOGICAL_OPERATORS = [
    'AND', 'OR', 'ON', 'USING', 'BETWEEN', 'IN', 'LIKE', 'ILIKE', 'IS NULL', 'IS NOT NULL', 'NOT'
  ];

  const SQL_FUNCTIONS = [
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'NULLIF', 'CONCAT',
    'DATE_TRUNC', 'DATE_ADD', 'DATE_SUB', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP',
    'NOW', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LEAD', 'LAG', 'SUBSTRING', 'SUBSTR',
    'TRIM', 'LOWER', 'UPPER', 'LENGTH', 'ROUND', 'FLOOR', 'CEIL', 'CAST', 'EXTRACT'
  ];

  const ALL_RESERVED_KEYWORDS = new Set([
    ...MAJOR_CLAUSES.flatMap(c => c.split(' ')),
    ...JOIN_CLAUSES.flatMap(c => c.split(' ')),
    ...LOGICAL_OPERATORS,
    ...SQL_FUNCTIONS,
    'AS', 'DISTINCT', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
    'ASC', 'DESC', 'NULLS FIRST', 'NULLS LAST', 'OVER', 'PARTITION BY',
    'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'CHECK', 'DEFAULT',
    'UNIQUE', 'INDEX', 'NOT NULL', 'NULL', 'TRUE', 'FALSE',
    'CASCADE', 'RESTRICT', 'EXISTS'
  ]);

  // --- STATE ---
  const state = {
    input: DEFAULT_SAMPLE_SQL,
    output: '',
    history: [],
    settings: {
      dialect: 'standard', // 'standard', 'postgres', 'mysql', 'sqlite'
      indentSize: 4, // 2, 4, or 'tab'
      keywordCase: 'upper', // 'upper', 'lower', 'preserve'
      commaPosition: 'trailing', // 'trailing' or 'leading'
      breakOnLogical: true, // line break on AND / OR
      breakOnJoin: true, // line break on JOIN
      emptyLinesBetweenClauses: false // add blank line before major clauses
    }
  };

  // --- DOM REFERENCES ---
  const elements = {};

  function cacheDOMElements() {
    // Toolbar & Controls
    elements.dialectSelect = document.getElementById('sql-dialect-select');
    elements.sampleSelect = document.getElementById('sql-sample-select');
    elements.btnFormat = document.getElementById('sql-btn-format');
    elements.btnMinify = document.getElementById('sql-btn-minify');
    elements.btnResetConfig = document.getElementById('sql-btn-reset-config');
    elements.btnSwap = document.getElementById('sql-btn-swap');
    elements.btnUndo = document.getElementById('sql-btn-undo');

    // Config Options
    elements.indentSelect = document.getElementById('sql-indent-select');
    elements.caseSelect = document.getElementById('sql-case-select');
    elements.commaSelect = document.getElementById('sql-comma-select');
    elements.chkBreakLogical = document.getElementById('sql-chk-break-logical');
    elements.chkBreakJoin = document.getElementById('sql-chk-break-join');
    elements.chkClauseBlanks = document.getElementById('sql-chk-clause-blanks');

    // Editors
    elements.inputEditor = document.getElementById('sql-input-editor');
    elements.outputView = document.getElementById('sql-output-view');
    elements.btnSample = document.getElementById('sql-btn-sample');
    elements.btnUpload = document.getElementById('sql-btn-upload');
    elements.fileInput = document.getElementById('sql-file-input');
    elements.btnCopyInput = document.getElementById('sql-btn-copy-input');
    elements.btnClearInput = document.getElementById('sql-btn-clear-input');
    elements.btnCopyOutput = document.getElementById('sql-btn-copy-output');
    elements.btnDownloadOutput = document.getElementById('sql-btn-dl-output');
    elements.outputStatus = document.getElementById('sql-output-status');

    // Live Stats
    elements.statInputChars = document.getElementById('sql-stat-in-chars');
    elements.statInputLines = document.getElementById('sql-stat-in-lines');
    elements.statOutputChars = document.getElementById('sql-stat-out-chars');
    elements.statOutputLines = document.getElementById('sql-stat-out-lines');
  }

  // --- TOKENIZER ---

  /**
   * Tokenizes SQL string into distinct structural pieces:
   * String literals, single-line/multi-line comments, identifiers, numbers, punctuation, keywords
   */
  function tokenizeSql(sql) {
    const tokens = [];
    let i = 0;
    const len = sql.length;

    while (i < len) {
      const ch = sql[i];

      // Whitespace
      if (/\s/.test(ch)) {
        let ws = ch;
        i++;
        while (i < len && /\s/.test(sql[i])) {
          ws += sql[i];
          i++;
        }
        tokens.push({ type: 'whitespace', value: ws });
        continue;
      }

      // Single-line comment (-- ...)
      if (ch === '-' && sql[i + 1] === '-') {
        let comment = '--';
        i += 2;
        while (i < len && sql[i] !== '\n' && sql[i] !== '\r') {
          comment += sql[i];
          i++;
        }
        tokens.push({ type: 'comment', value: comment });
        continue;
      }

      // MySQL-style single line comment (# ...)
      if (ch === '#' && (state.settings.dialect === 'mysql' || state.settings.dialect === 'standard')) {
        let comment = '#';
        i++;
        while (i < len && sql[i] !== '\n' && sql[i] !== '\r') {
          comment += sql[i];
          i++;
        }
        tokens.push({ type: 'comment', value: comment });
        continue;
      }

      // Multi-line block comment (/* ... */)
      if (ch === '/' && sql[i + 1] === '*') {
        let comment = '/*';
        i += 2;
        while (i < len && !(sql[i] === '*' && sql[i + 1] === '/')) {
          comment += sql[i];
          i++;
        }
        if (i < len) {
          comment += '*/';
          i += 2;
        }
        tokens.push({ type: 'comment', value: comment });
        continue;
      }

      // String literal ('...' or dialect specific "..." or $$...$$)
      if (ch === "'" || (ch === '"' && state.settings.dialect === 'mysql')) {
        const quote = ch;
        let str = quote;
        i++;
        while (i < len) {
          if (sql[i] === quote) {
            str += quote;
            i++;
            // Check for escaped quote ''
            if (sql[i] === quote) {
              str += quote;
              i++;
            } else {
              break;
            }
          } else if (sql[i] === '\\' && i + 1 < len) {
            str += sql[i] + sql[i + 1];
            i += 2;
          } else {
            str += sql[i];
            i++;
          }
        }
        tokens.push({ type: 'string', value: str });
        continue;
      }

      // Quoted identifier ("id" in Postgres/SQLite or `id` in MySQL or [id] in T-SQL)
      if (ch === '`' || ch === '"' || ch === '[') {
        const openQuote = ch;
        const closeQuote = ch === '[' ? ']' : ch;
        let ident = openQuote;
        i++;
        while (i < len && sql[i] !== closeQuote) {
          ident += sql[i];
          i++;
        }
        if (i < len) {
          ident += closeQuote;
          i++;
        }
        tokens.push({ type: 'identifier', value: ident });
        continue;
      }

      // Numbers (integers, decimals)
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(sql[i + 1] || ''))) {
        let num = ch;
        i++;
        while (i < len && /[0-9.eE+\-]/.test(sql[i])) {
          num += sql[i];
          i++;
        }
        tokens.push({ type: 'number', value: num });
        continue;
      }

      // Multi-character comparison / operators (<=, >=, <>, !=, :=, ||, ::)
      const twoChar = sql.slice(i, i + 2);
      if (['<=', '>=', '<>', '!=', ':=', '||', '::'].includes(twoChar)) {
        tokens.push({ type: 'operator', value: twoChar });
        i += 2;
        continue;
      }

      // Single punctuation and operators
      if (['(', ')', ',', ';', '.', '+', '-', '*', '/', '%', '=', '<', '>'].includes(ch)) {
        tokens.push({ type: 'punctuation', value: ch });
        i++;
        continue;
      }

      // Word: could be Keyword, Function, or unquoted Identifier
      if (/[a-zA-Z0-9_$]/.test(ch)) {
        let word = ch;
        i++;
        while (i < len && /[a-zA-Z0-9_$]/.test(sql[i])) {
          word += sql[i];
          i++;
        }

        const upperWord = word.toUpperCase();
        if (ALL_RESERVED_KEYWORDS.has(upperWord)) {
          tokens.push({ type: 'keyword', value: word, upper: upperWord });
        } else {
          tokens.push({ type: 'identifier', value: word });
        }
        continue;
      }

      // Fallback
      tokens.push({ type: 'symbol', value: ch });
      i++;
    }

    return tokens;
  }

  // --- FORMATTING LOGIC ---

  function getIndentString(level, indentSetting) {
    if (level <= 0) return '';
    let unit = '    ';
    if (indentSetting === 2) unit = '  ';
    else if (indentSetting === 'tab') unit = '\t';
    return unit.repeat(level);
  }

  function formatSql(rawSql, options) {
    if (!rawSql || rawSql.trim().length === 0) return '';

    const tokens = tokenizeSql(rawSql).filter(t => t.type !== 'whitespace');
    let out = '';
    let indentLevel = 0;
    let inParenDepth = 0;
    let pendingNewline = false;

    // Helper for keyword casing
    function formatWordCase(val) {
      if (options.keywordCase === 'upper') return val.toUpperCase();
      if (options.keywordCase === 'lower') return val.toLowerCase();
      return val;
    }

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const prevTok = i > 0 ? tokens[i - 1] : null;
      const nextTok = i + 1 < tokens.length ? tokens[i + 1] : null;

      // Handle Compound Clauses (e.g. "GROUP BY", "ORDER BY", "INNER JOIN", "UNION ALL")
      let clauseKey = tok.upper || tok.value.toUpperCase();
      let consumedNext = false;

      if (nextTok && nextTok.type === 'keyword') {
        const combo = `${clauseKey} ${nextTok.upper || nextTok.value.toUpperCase()}`;
        if (MAJOR_CLAUSES.includes(combo) || JOIN_CLAUSES.includes(combo)) {
          clauseKey = combo;
          consumedNext = true;
        }
      }

      // Major Clause Break
      const isMajorClause = MAJOR_CLAUSES.includes(clauseKey);
      const isJoinClause = JOIN_CLAUSES.includes(clauseKey);
      const isLogicalOp = ['AND', 'OR'].includes(clauseKey);

      if (isMajorClause) {
        if (out.length > 0 && !out.endsWith('\n')) {
          out += '\n';
        }
        if (options.emptyLinesBetweenClauses && out.length > 0 && !out.endsWith('\n\n')) {
          out += '\n';
        }
        out += getIndentString(indentLevel, options.indentSize);
        out += formatWordCase(clauseKey) + ' ';

        if (consumedNext) i++; // skip next token since we absorbed it
        continue;
      }

      // JOIN operations
      if (isJoinClause) {
        if (options.breakOnJoin) {
          if (!out.endsWith('\n')) out += '\n';
          out += getIndentString(indentLevel, options.indentSize);
        } else if (!out.endsWith(' ')) {
          out += ' ';
        }
        out += formatWordCase(clauseKey) + ' ';
        if (consumedNext) i++;
        continue;
      }

      // ON / USING after JOIN
      if (clauseKey === 'ON' || clauseKey === 'USING') {
        out = out.trimEnd() + ' ' + formatWordCase(clauseKey) + ' ';
        continue;
      }

      // AND / OR Logical operators
      if (isLogicalOp) {
        if (options.breakOnLogical && inParenDepth === 0) {
          if (!out.endsWith('\n')) out += '\n';
          out += getIndentString(indentLevel + 1, options.indentSize);
          out += formatWordCase(clauseKey) + ' ';
        } else {
          out += ' ' + formatWordCase(clauseKey) + ' ';
        }
        continue;
      }

      // Comma
      if (tok.value === ',') {
        if (options.commaPosition === 'trailing') {
          out = out.trimEnd() + ',\n' + getIndentString(indentLevel + 1, options.indentSize);
        } else {
          // Leading comma
          out = out.trimEnd() + '\n' + getIndentString(indentLevel + 1, options.indentSize) + ', ';
        }
        continue;
      }

      // Parentheses (Subqueries, lists)
      if (tok.value === '(') {
        // Check if preceding token was a function call (e.g. COUNT, SUM, COALESCE)
        const isFuncCall = prevTok && (prevTok.type === 'identifier' || (prevTok.type === 'keyword' && SQL_FUNCTIONS.includes(prevTok.upper)));
        if (isFuncCall) {
          out = out.trimEnd() + '(';
        } else {
          // Subquery opening or major bracket
          if (!out.endsWith(' ') && !out.endsWith('\n') && out.length > 0) {
            out += ' ';
          }
          out += '(';
        }
        inParenDepth++;
        continue;
      }

      if (tok.value === ')') {
        inParenDepth = Math.max(0, inParenDepth - 1);
        out = out.trimEnd() + ')';
        continue;
      }

      // Semicolon statement terminator
      if (tok.value === ';') {
        out = out.trimEnd() + ';\n\n';
        continue;
      }

      // Standard tokens
      let tokenText = tok.value;
      if (tok.type === 'keyword') {
        tokenText = formatWordCase(tok.value);
      }

      // Spacing rules
      if (tok.value === '.') {
        out = out.trimEnd() + '.';
      } else if (prevTok && prevTok.value === '.') {
        out += tokenText;
      } else if (['=', '<', '>', '<=', '>=', '<>', '!='].includes(tok.value)) {
        out = out.trimEnd() + ' ' + tokenText + ' ';
      } else {
        if (!out.endsWith(' ') && !out.endsWith('\n') && !out.endsWith('(') && out.length > 0) {
          out += ' ';
        }
        out += tokenText;
      }
    }

    return out.trim();
  }

  // --- MINIFIER ---

  function minifySql(rawSql) {
    if (!rawSql || rawSql.trim().length === 0) return '';

    const tokens = tokenizeSql(rawSql);
    let minified = '';

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];

      // Discard comments
      if (tok.type === 'comment') {
        continue;
      }

      // Collapse whitespace to single space where needed between alphanumeric tokens
      if (tok.type === 'whitespace') {
        const prev = i > 0 ? tokens[i - 1] : null;
        const next = i + 1 < tokens.length ? tokens[i + 1] : null;

        const prevNeedsSpace = prev && (prev.type === 'keyword' || prev.type === 'identifier' || prev.type === 'number');
        const nextNeedsSpace = next && (next.type === 'keyword' || next.type === 'identifier' || next.type === 'number');

        if (prevNeedsSpace && nextNeedsSpace) {
          minified += ' ';
        }
        continue;
      }

      minified += tok.value;
    }

    return minified.trim();
  }

  // --- SYNTAX HIGHLIGHTING RENDERER ---

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderSyntaxHighlighted(formattedSql) {
    if (!elements.outputView) return;

    if (!formattedSql || formattedSql.length === 0) {
      elements.outputView.innerHTML = '<div class="sql-empty-state"><p class="sql-empty-hint">Formatted SQL query with syntax highlighting will appear here.</p></div>';
      return;
    }

    const tokens = tokenizeSql(formattedSql);
    let html = '';

    for (const tok of tokens) {
      const escaped = escapeHtml(tok.value);
      if (tok.type === 'keyword') {
        const upper = tok.upper || tok.value.toUpperCase();
        if (SQL_FUNCTIONS.includes(upper)) {
          html += `<span class="sql-hl-func">${escaped}</span>`;
        } else {
          html += `<span class="sql-hl-keyword">${escaped}</span>`;
        }
      } else if (tok.type === 'string') {
        html += `<span class="sql-hl-string">${escaped}</span>`;
      } else if (tok.type === 'number') {
        html += `<span class="sql-hl-number">${escaped}</span>`;
      } else if (tok.type === 'comment') {
        html += `<span class="sql-hl-comment">${escaped}</span>`;
      } else if (tok.type === 'operator') {
        html += `<span class="sql-hl-operator">${escaped}</span>`;
      } else if (tok.type === 'punctuation') {
        html += `<span class="sql-hl-punct">${escaped}</span>`;
      } else {
        html += escaped;
      }
    }

    elements.outputView.innerHTML = html;
  }

  // --- STATS UPDATER ---

  function updateStats() {
    const inText = state.input || '';
    const inChars = inText.length;
    const inLines = inText.length === 0 ? 0 : inText.split(/\r?\n/).length;

    const outText = state.output || '';
    const outChars = outText.length;
    const outLines = outText.length === 0 ? 0 : outText.split(/\r?\n/).length;

    if (elements.statInputChars) elements.statInputChars.textContent = inChars.toLocaleString();
    if (elements.statInputLines) elements.statInputLines.textContent = inLines.toLocaleString();
    if (elements.statOutputChars) elements.statOutputChars.textContent = outChars.toLocaleString();
    if (elements.statOutputLines) elements.statOutputLines.textContent = outLines.toLocaleString();
  }

  // --- ACTIONS ---

  function runFormatting() {
    const raw = elements.inputEditor ? elements.inputEditor.value : state.input;
    state.input = raw;

    state.history.push({ input: state.input, output: state.output });
    if (state.history.length > 20) state.history.shift();

    const formatted = formatSql(raw, state.settings);
    state.output = formatted;

    renderSyntaxHighlighted(formatted);
    updateStats();

    if (elements.outputStatus) {
      elements.outputStatus.textContent = `Formatted (${formatted.length.toLocaleString()} chars)`;
    }
    if (elements.btnUndo) elements.btnUndo.disabled = false;
  }

  function runMinification() {
    const raw = elements.inputEditor ? elements.inputEditor.value : state.input;
    state.input = raw;

    state.history.push({ input: state.input, output: state.output });
    if (state.history.length > 20) state.history.shift();

    const minified = minifySql(raw);
    state.output = minified;

    renderSyntaxHighlighted(minified);
    updateStats();

    if (elements.outputStatus) {
      elements.outputStatus.textContent = `Minified (${minified.length.toLocaleString()} chars)`;
    }
    if (elements.btnUndo) elements.btnUndo.disabled = false;
  }

  // --- EVENT ATTACHMENTS ---

  function setupEventListeners() {
    // Input editor
    if (elements.inputEditor) {
      elements.inputEditor.addEventListener('input', function () {
        state.input = elements.inputEditor.value;
        updateStats();
      });
    }

    // Format Button
    if (elements.btnFormat) {
      elements.btnFormat.addEventListener('click', runFormatting);
    }

    // Minify Button
    if (elements.btnMinify) {
      elements.btnMinify.addEventListener('click', runMinification);
    }

    // Dialect Change
    if (elements.dialectSelect) {
      elements.dialectSelect.addEventListener('change', function () {
        state.settings.dialect = elements.dialectSelect.value;
        runFormatting();
      });
    }

    // Sample Selector in toolbar
    if (elements.sampleSelect) {
      elements.sampleSelect.addEventListener('change', function () {
        const val = elements.sampleSelect.value;
        const s = SAMPLE_QUERIES.find(item => item.id === val);
        if (s) {
          state.input = s.sql;
          if (elements.inputEditor) elements.inputEditor.value = s.sql;
          runFormatting();
        }
      });
    }

    // Settings adjustments
    if (elements.indentSelect) {
      elements.indentSelect.addEventListener('change', function () {
        const v = elements.indentSelect.value;
        state.settings.indentSize = v === 'tab' ? 'tab' : parseInt(v, 10);
        runFormatting();
      });
    }

    if (elements.caseSelect) {
      elements.caseSelect.addEventListener('change', function () {
        state.settings.keywordCase = elements.caseSelect.value;
        runFormatting();
      });
    }

    if (elements.commaSelect) {
      elements.commaSelect.addEventListener('change', function () {
        state.settings.commaPosition = elements.commaSelect.value;
        runFormatting();
      });
    }

    if (elements.chkBreakLogical) {
      elements.chkBreakLogical.addEventListener('change', function () {
        state.settings.breakOnLogical = elements.chkBreakLogical.checked;
        runFormatting();
      });
    }

    if (elements.chkBreakJoin) {
      elements.chkBreakJoin.addEventListener('change', function () {
        state.settings.breakOnJoin = elements.chkBreakJoin.checked;
        runFormatting();
      });
    }

    if (elements.chkClauseBlanks) {
      elements.chkClauseBlanks.addEventListener('change', function () {
        state.settings.emptyLinesBetweenClauses = elements.chkClauseBlanks.checked;
        runFormatting();
      });
    }

    // Reset Config
    if (elements.btnResetConfig) {
      elements.btnResetConfig.addEventListener('click', function () {
        state.settings = {
          dialect: 'standard',
          indentSize: 4,
          keywordCase: 'upper',
          commaPosition: 'trailing',
          breakOnLogical: true,
          breakOnJoin: true,
          emptyLinesBetweenClauses: false
        };

        if (elements.dialectSelect) elements.dialectSelect.value = 'standard';
        if (elements.indentSelect) elements.indentSelect.value = '4';
        if (elements.caseSelect) elements.caseSelect.value = 'upper';
        if (elements.commaSelect) elements.commaSelect.value = 'trailing';
        if (elements.chkBreakLogical) elements.chkBreakLogical.checked = true;
        if (elements.chkBreakJoin) elements.chkBreakJoin.checked = true;
        if (elements.chkClauseBlanks) elements.chkClauseBlanks.checked = false;

        runFormatting();
      });
    }

    // Swap input & output
    if (elements.btnSwap) {
      elements.btnSwap.addEventListener('click', function () {
        if (!state.output) return;
        state.input = state.output;
        if (elements.inputEditor) elements.inputEditor.value = state.input;
        runFormatting();
      });
    }

    // Undo
    if (elements.btnUndo) {
      elements.btnUndo.addEventListener('click', function () {
        if (state.history.length === 0) return;
        const prev = state.history.pop();
        state.input = prev.input;
        state.output = prev.output;

        if (elements.inputEditor) elements.inputEditor.value = state.input;
        renderSyntaxHighlighted(state.output);
        updateStats();

        if (state.history.length === 0) elements.btnUndo.disabled = true;
      });
    }

    // Sample button
    if (elements.btnSample) {
      elements.btnSample.addEventListener('click', function () {
        state.input = DEFAULT_SAMPLE_SQL;
        if (elements.inputEditor) elements.inputEditor.value = DEFAULT_SAMPLE_SQL;
        runFormatting();
      });
    }

    // Clear input
    if (elements.btnClearInput) {
      elements.btnClearInput.addEventListener('click', function () {
        state.input = '';
        state.output = '';
        if (elements.inputEditor) elements.inputEditor.value = '';
        renderSyntaxHighlighted('');
        updateStats();
      });
    }

    // Copy Input
    if (elements.btnCopyInput) {
      elements.btnCopyInput.addEventListener('click', function () {
        if (!state.input) return;
        navigator.clipboard.writeText(state.input).then(() => {
          const orig = elements.btnCopyInput.innerHTML;
          elements.btnCopyInput.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyInput.innerHTML = orig; }, 1800);
        });
      });
    }

    // Copy Output
    if (elements.btnCopyOutput) {
      elements.btnCopyOutput.addEventListener('click', function () {
        if (!state.output) return;
        navigator.clipboard.writeText(state.output).then(() => {
          const orig = elements.btnCopyOutput.innerHTML;
          elements.btnCopyOutput.innerHTML = '<span>✓ Copied</span>';
          setTimeout(() => { elements.btnCopyOutput.innerHTML = orig; }, 1800);
        });
      });
    }

    // Download .sql file
    if (elements.btnDownloadOutput) {
      elements.btnDownloadOutput.addEventListener('click', function () {
        if (!state.output) return;
        const blob = new Blob([state.output], { type: 'application/sql;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'formatted-query.sql';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    // Upload .sql file
    if (elements.btnUpload && elements.fileInput) {
      elements.btnUpload.addEventListener('click', function () {
        elements.fileInput.click();
      });

      elements.fileInput.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function (evt) {
          state.input = evt.target.result;
          if (elements.inputEditor) elements.inputEditor.value = state.input;
          runFormatting();
        };
        reader.readAsText(file);
        elements.fileInput.value = '';
      });
    }

    // Quick Sample buttons in bottom cards
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-sample-id]');
      if (!btn) return;

      const id = btn.dataset.sampleId;
      const sample = SAMPLE_QUERIES.find(s => s.id === id);
      if (sample) {
        state.input = sample.sql;
        if (elements.inputEditor) elements.inputEditor.value = sample.sql;
        if (elements.sampleSelect) elements.sampleSelect.value = sample.id;
        runFormatting();
        // Scroll workspace into view
        elements.inputEditor.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  // --- INITIALIZATION ---

  function init() {
    cacheDOMElements();
    setupEventListeners();

    // Run initial format on default sample
    if (elements.inputEditor) {
      elements.inputEditor.value = state.input;
    }
    runFormatting();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
