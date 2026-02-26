import * as vscode from 'vscode';
import { marked } from 'marked';

const PLACEHOLDER_HTML = `
<div class="placeholder">Hover over a symbol to see info</div>
`;

const ALLOWED_TAGS = new Set([
  'p', 'div', 'span', 'code', 'pre', 'strong', 'em', 'b', 'i',
  'ul', 'ol', 'li', 'a', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'blockquote',
]);

function sanitizeHtml(html: string): string {
  const allowedList = Array.from(ALLOWED_TAGS).join('\\b|') + '\\b';
  const allowedClosing = new RegExp(`</(?!${allowedList})\\w+>`, 'gi');
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<(\w+)(\s[^>]*)?>/g, (_, tagName, attrs) => {
      const tag = tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';
      if (tag === 'a' && attrs) {
        const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']*)["']/i);
        const href = hrefMatch ? hrefMatch[1].trim() : '';
        const safeHref = href.startsWith('http://') || href.startsWith('https://') || href.startsWith('#')
          ? href
          : '#';
        return `<a href="${escapeAttr(safeHref)}">`;
      }
      return `<${tag}>`;
    })
    .replace(allowedClosing, '');
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getStyles(webview: vscode.Webview): string {
  return `
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 12px;
        font-family: var(--vscode-font-family);
        font-size: var(--vscode-font-size);
        color: var(--vscode-editor-foreground);
        background-color: var(--vscode-editor-background);
        line-height: 1.5;
        overflow: auto;
      }
      .placeholder {
        color: var(--vscode-descriptionForeground);
        font-style: italic;
      }
      .content { white-space: pre-wrap; word-break: break-word; }
      .content code { font-family: var(--vscode-editor-font-family); }
      .content pre {
        margin: 8px 0;
        padding: 8px;
        background: var(--vscode-textBlockQuote-background);
        border-left: 3px solid var(--vscode-textBlockQuote-border);
        overflow-x: auto;
      }
      .content pre code { background: none; padding: 0; }
      .content a { color: var(--vscode-textLink-foreground); }
      .content a:hover { color: var(--vscode-textLink-activeForeground); }
    </style>
  `;
}

function getHtml(webview: vscode.Webview, bodyContent: string, isPlaceholder: boolean): string {
  const bodyClass = isPlaceholder ? '' : ' class="content"';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${getStyles(webview)}
</head>
<body${bodyClass}>
  ${bodyContent}
</body>
</html>`;
}

/** Condensed: first block only (up to first --- or blank section break). */
function toCondensedMarkdown(markdown: string): string {
  const trimmed = markdown.trim();
  const byHorizontalRule = trimmed.split(/\n---\s*\n/)[0];
  const byBlankSection = byHorizontalRule.split(/\n\s*\n\s*\n/)[0];
  return byBlankSection.trim();
}

function markdownToHtml(markdown: string): string {
  const raw = marked(markdown, { async: false });
  return sanitizeHtml(raw);
}

export class IntelliMovePanel implements vscode.WebviewViewProvider {
  public static readonly viewId = 'intellimove.hover';

  private _view: vscode.WebviewView | undefined;
  private _pending: { markdown: string; mode: 'condensed' | 'full' } | undefined;

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void | Thenable<void> {
    this._view = webviewView;
    webviewView.webview.options = {
      enableScripts: false,
      localResourceRoots: [],
    };

    webviewView.webview.html = getHtml(
      webviewView.webview,
      PLACEHOLDER_HTML,
      true
    );

    if (this._pending) {
      const { markdown, mode } = this._pending;
      this._pending = undefined;
      this._applyContent(webviewView.webview, markdown, mode);
    }
  }

  updateContent(markdown: string, mode: 'condensed' | 'full'): void {
    const text = markdown.trim();
    if (!text) {
      this._showPlaceholder();
      return;
    }
    const toShow = mode === 'condensed' ? toCondensedMarkdown(text) : text;
    const html = markdownToHtml(toShow);

    if (this._view?.webview) {
      this._applyContent(this._view.webview, markdown, mode);
    } else {
      this._pending = { markdown, mode };
    }
  }

  private _applyContent(webview: vscode.Webview, markdown: string, mode: 'condensed' | 'full'): void {
    const toShow = mode === 'condensed' ? toCondensedMarkdown(markdown) : markdown.trim();
    const html = markdownToHtml(toShow);
    webview.html = getHtml(webview, `<div class="content">${html}</div>`, false);
  }

  private _showPlaceholder(): void {
    if (this._view?.webview) {
      this._view.webview.html = getHtml(this._view.webview, PLACEHOLDER_HTML, true);
    }
    this._pending = undefined;
  }
}
