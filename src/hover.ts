import * as vscode from 'vscode';
import { getConfig, onConfigChange } from './config';
import type { IntelliMovePanel } from './panel';

const HOVER_DELAY_MS = 300;

/** Convert a single Hover content item to markdown string. */
function markedStringToMarkdown(item: vscode.MarkdownString | vscode.MarkedString): string {
  if (typeof item === 'string') {
    return item;
  }
  if (item instanceof vscode.MarkdownString) {
    return item.value;
  }
  // { language: string; value: string }
  const code = item as { language: string; value: string };
  return '```' + (code.language || '') + '\n' + code.value + '\n```';
}

/** Convert Hover[] from executeHoverProvider to a single markdown string. */
function hoversToMarkdown(hovers: vscode.Hover[]): string {
  const parts: string[] = [];
  for (const hover of hovers) {
    if (!hover?.contents?.length) continue;
    for (const c of hover.contents) {
      parts.push(markedStringToMarkdown(c));
    }
  }
  return parts.join('\n\n');
}

/** Stored workspace value for editor.hover.enabled so we can restore on deactivate. */
let savedEditorHoverEnabled: boolean | undefined = undefined;
/** Whether we currently own the editor.hover.enabled setting (we set it to false). */
let weSuppressNativeHover = false;

function applySuppressNativeHover(suppress: boolean): void {
  const editorConfig = vscode.workspace.getConfiguration('editor');
  if (suppress) {
    const inspected = editorConfig.inspect<boolean>('hover.enabled');
    savedEditorHoverEnabled = inspected?.workspaceValue;
    weSuppressNativeHover = true;
    void editorConfig.update('hover.enabled', false, vscode.ConfigurationTarget.Workspace);
  } else {
    if (weSuppressNativeHover) {
      weSuppressNativeHover = false;
      void editorConfig.update('hover.enabled', savedEditorHoverEnabled, vscode.ConfigurationTarget.Workspace);
    }
  }
}

/** Restore editor.hover.enabled to the value it had before we changed it. Call from deactivate. */
export function restoreEditorHoverEnabled(): void {
  if (!weSuppressNativeHover) return;
  const editorConfig = vscode.workspace.getConfiguration('editor');
  void editorConfig.update('hover.enabled', savedEditorHoverEnabled, vscode.ConfigurationTarget.Workspace);
  weSuppressNativeHover = false;
}

export interface HoverInterceptorRegistration {
  dispose(): void;
  setPaused(paused: boolean): void;
}

/**
 * Register the hover interceptor: on cursor move (debounced 300ms), fetch hover via
 * executeHoverProvider and push markdown to the panel. When suppressNativeHover is true,
 * disables native hover in workspace settings and restores on dispose.
 * setPaused(true) temporarily re-enables native hover and stops sidebar updates; setPaused(false) restores.
 */
export function registerHoverInterceptor(panel: IntelliMovePanel): HoverInterceptorRegistration {
  const disposables: vscode.Disposable[] = [];
  let paused = false;

  if (getConfig().suppressNativeHover) {
    applySuppressNativeHover(true);
  }

  disposables.push(
    onConfigChange((config) => {
      if (paused) return;
      if (config.suppressNativeHover && !weSuppressNativeHover) {
        applySuppressNativeHover(true);
      } else if (!config.suppressNativeHover && weSuppressNativeHover) {
        applySuppressNativeHover(false);
      }
    })
  );

  const setTimer = (globalThis as unknown as { setTimeout(f: () => void, ms: number): number }).setTimeout;
  const clearTimer = (globalThis as unknown as { clearTimeout(id: number): void }).clearTimeout;
  let debounceTimer: number | undefined;
  function scheduleHover(): void {
    if (paused) return;
    if (debounceTimer !== undefined) clearTimer(debounceTimer);
    debounceTimer = setTimer(() => {
      debounceTimer = undefined;
      if (paused) return;
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      const { document, selection } = editor;
      const position = selection.active;
      const hoverPromise = Promise.resolve(
        vscode.commands.executeCommand<vscode.Hover[]>('vscode.executeHoverProvider', document.uri, position)
      );
      hoverPromise
        .then((hovers) => {
          if (!hovers?.length) {
            panel.updateContent('', getConfig().displayMode);
            return;
          }
          const markdown = hoversToMarkdown(hovers);
          panel.updateContent(markdown, getConfig().displayMode);
        })
        .catch(() => {
          panel.updateContent('', getConfig().displayMode);
        });
    }, HOVER_DELAY_MS);
  }

  disposables.push(
    vscode.window.onDidChangeTextEditorSelection(() => scheduleHover()),
    vscode.window.onDidChangeActiveTextEditor(() => scheduleHover())
  );

  // Initial fetch so panel shows hover for current cursor position
  scheduleHover();

  function setPaused(p: boolean): void {
    paused = p;
    const editorConfig = vscode.workspace.getConfiguration('editor');
    if (p) {
      void editorConfig.update('hover.enabled', true, vscode.ConfigurationTarget.Workspace);
    } else {
      if (getConfig().suppressNativeHover) {
        void editorConfig.update('hover.enabled', false, vscode.ConfigurationTarget.Workspace);
      }
    }
  }

  return {
    dispose() {
      if (debounceTimer !== undefined) clearTimer(debounceTimer);
      if (weSuppressNativeHover) {
        restoreEditorHoverEnabled();
      }
      for (const d of disposables) d.dispose();
    },
    setPaused,
  };
}
