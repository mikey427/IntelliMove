"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.restoreEditorHoverEnabled = restoreEditorHoverEnabled;
exports.registerHoverInterceptor = registerHoverInterceptor;
const vscode = require("vscode");
const config_1 = require("./config");
const HOVER_DELAY_MS = 300;
/** Convert a single Hover content item to markdown string. */
function markedStringToMarkdown(item) {
    if (typeof item === 'string') {
        return item;
    }
    if (item instanceof vscode.MarkdownString) {
        return item.value;
    }
    // { language: string; value: string }
    const code = item;
    return '```' + (code.language || '') + '\n' + code.value + '\n```';
}
/** Convert Hover[] from executeHoverProvider to a single markdown string. */
function hoversToMarkdown(hovers) {
    const parts = [];
    for (const hover of hovers) {
        if (!hover?.contents?.length)
            continue;
        for (const c of hover.contents) {
            parts.push(markedStringToMarkdown(c));
        }
    }
    return parts.join('\n\n');
}
/** Stored workspace value for editor.hover.enabled so we can restore on deactivate. */
let savedEditorHoverEnabled = undefined;
/** Whether we currently own the editor.hover.enabled setting (we set it to false). */
let weSuppressNativeHover = false;
function applySuppressNativeHover(suppress) {
    const editorConfig = vscode.workspace.getConfiguration('editor');
    if (suppress) {
        const inspected = editorConfig.inspect('hover.enabled');
        savedEditorHoverEnabled = inspected?.workspaceValue;
        weSuppressNativeHover = true;
        void editorConfig.update('hover.enabled', false, vscode.ConfigurationTarget.Workspace);
    }
    else {
        if (weSuppressNativeHover) {
            weSuppressNativeHover = false;
            void editorConfig.update('hover.enabled', savedEditorHoverEnabled, vscode.ConfigurationTarget.Workspace);
        }
    }
}
/** Restore editor.hover.enabled to the value it had before we changed it. Call from deactivate. */
function restoreEditorHoverEnabled() {
    if (!weSuppressNativeHover)
        return;
    const editorConfig = vscode.workspace.getConfiguration('editor');
    void editorConfig.update('hover.enabled', savedEditorHoverEnabled, vscode.ConfigurationTarget.Workspace);
    weSuppressNativeHover = false;
}
/**
 * Register the hover interceptor: on cursor move (debounced 300ms), fetch hover via
 * executeHoverProvider and push markdown to the panel. When suppressNativeHover is true,
 * disables native hover in workspace settings and restores on dispose.
 * setPaused(true) temporarily re-enables native hover and stops sidebar updates; setPaused(false) restores.
 */
function registerHoverInterceptor(panel) {
    const disposables = [];
    let paused = false;
    if ((0, config_1.getConfig)().suppressNativeHover) {
        applySuppressNativeHover(true);
    }
    disposables.push((0, config_1.onConfigChange)((config) => {
        if (paused)
            return;
        if (config.suppressNativeHover && !weSuppressNativeHover) {
            applySuppressNativeHover(true);
        }
        else if (!config.suppressNativeHover && weSuppressNativeHover) {
            applySuppressNativeHover(false);
        }
    }));
    const setTimer = globalThis.setTimeout;
    const clearTimer = globalThis.clearTimeout;
    let debounceTimer;
    function scheduleHover() {
        if (paused)
            return;
        if (debounceTimer !== undefined)
            clearTimer(debounceTimer);
        debounceTimer = setTimer(() => {
            debounceTimer = undefined;
            if (paused)
                return;
            const editor = vscode.window.activeTextEditor;
            if (!editor)
                return;
            const { document, selection } = editor;
            const position = selection.active;
            const hoverPromise = Promise.resolve(vscode.commands.executeCommand('vscode.executeHoverProvider', document.uri, position));
            hoverPromise
                .then((hovers) => {
                if (!hovers?.length) {
                    panel.updateContent('', (0, config_1.getConfig)().displayMode);
                    return;
                }
                const markdown = hoversToMarkdown(hovers);
                panel.updateContent(markdown, (0, config_1.getConfig)().displayMode);
            })
                .catch(() => {
                panel.updateContent('', (0, config_1.getConfig)().displayMode);
            });
        }, HOVER_DELAY_MS);
    }
    disposables.push(vscode.window.onDidChangeTextEditorSelection(() => scheduleHover()), vscode.window.onDidChangeActiveTextEditor(() => scheduleHover()));
    // Initial fetch so panel shows hover for current cursor position
    scheduleHover();
    function setPaused(p) {
        paused = p;
        const editorConfig = vscode.workspace.getConfiguration('editor');
        if (p) {
            void editorConfig.update('hover.enabled', true, vscode.ConfigurationTarget.Workspace);
        }
        else {
            if ((0, config_1.getConfig)().suppressNativeHover) {
                void editorConfig.update('hover.enabled', false, vscode.ConfigurationTarget.Workspace);
            }
        }
    }
    return {
        dispose() {
            if (debounceTimer !== undefined)
                clearTimer(debounceTimer);
            if (weSuppressNativeHover) {
                restoreEditorHoverEnabled();
            }
            for (const d of disposables)
                d.dispose();
        },
        setPaused,
    };
}
//# sourceMappingURL=hover.js.map