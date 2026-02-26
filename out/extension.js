"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const config_1 = require("./config");
const hover_1 = require("./hover");
const panel_1 = require("./panel");
function activate(context) {
    const panel = new panel_1.IntelliMovePanel();
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(panel_1.IntelliMovePanel.viewId, panel));
    context.subscriptions.push((0, config_1.onConfigChange)(() => { }));
    const hoverRegistration = (0, hover_1.registerHoverInterceptor)(panel);
    context.subscriptions.push({ dispose: () => hoverRegistration.dispose() });
    let isNativeMode = false;
    context.subscriptions.push(vscode.commands.registerCommand('intellimove.toggleMode', () => {
        isNativeMode = !isNativeMode;
        hoverRegistration.setPaused(isNativeMode);
        const msg = isNativeMode ? 'Intellimove: Native Mode' : 'Intellimove: Sidebar Mode';
        vscode.window.setStatusBarMessage(msg, 3000);
    }));
}
function deactivate() {
    // Cleanup (restore editor.hover.enabled) is done when hover registration's dispose().
}
//# sourceMappingURL=extension.js.map