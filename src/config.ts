import * as vscode from 'vscode';

export interface IntelliMoveConfig {
  displayMode: 'condensed' | 'full';
  suppressNativeHover: boolean;
  sidebarPosition: 'right' | 'left';
}

const SECTION = 'intellimove';

function readConfig(): IntelliMoveConfig {
  const cfg = vscode.workspace.getConfiguration(SECTION);
  return {
    displayMode: cfg.get<'condensed' | 'full'>('displayMode', 'condensed'),
    suppressNativeHover: cfg.get<boolean>('suppressNativeHover', true),
    sidebarPosition: cfg.get<'right' | 'left'>('sidebarPosition', 'right'),
  };
}

export function getConfig(): IntelliMoveConfig {
  return readConfig();
}

export function onConfigChange(cb: (config: IntelliMoveConfig) => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration(SECTION)) {
      cb(readConfig());
    }
  });
}
