"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConfig = getConfig;
exports.onConfigChange = onConfigChange;
const vscode = require("vscode");
const SECTION = 'intellimove';
function readConfig() {
    const cfg = vscode.workspace.getConfiguration(SECTION);
    return {
        displayMode: cfg.get('displayMode', 'condensed'),
        suppressNativeHover: cfg.get('suppressNativeHover', true),
        sidebarPosition: cfg.get('sidebarPosition', 'right'),
    };
}
function getConfig() {
    return readConfig();
}
function onConfigChange(cb) {
    return vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration(SECTION)) {
            cb(readConfig());
        }
    });
}
//# sourceMappingURL=config.js.map