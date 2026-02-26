import * as vscode from 'vscode';
import { onConfigChange } from './config';
import { registerHoverInterceptor } from './hover';
import { IntelliMovePanel } from './panel';

export function activate(context: vscode.ExtensionContext): void {
  const panel = new IntelliMovePanel();
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(IntelliMovePanel.viewId, panel)
  );
  context.subscriptions.push(onConfigChange(() => {}));
  const hoverRegistration = registerHoverInterceptor(panel);
  context.subscriptions.push({ dispose: () => hoverRegistration.dispose() });
  let isNativeMode = false;
  context.subscriptions.push(
    vscode.commands.registerCommand('intellimove.toggleMode', () => {
      isNativeMode = !isNativeMode;
      hoverRegistration.setPaused(isNativeMode);
      const msg = isNativeMode ? 'Intellimove: Native Mode' : 'Intellimove: Sidebar Mode';
      vscode.window.setStatusBarMessage(msg, 3000);
    })
  );
}

export function deactivate(): void {
  // Cleanup (restore editor.hover.enabled) is done when hover registration's dispose().
}
