# Intellimove

Redirects IntelliSense (hover) content from the editor to a dedicated sidebar panel so hover info no longer overlaps your code.

## What it does

- **Suppresses the native hover widget** (when configured) so the inline popup does not appear.
- **Shows hover content in a sidebar panel** that updates as you move the cursor over symbols (with the same delay as VS Code’s default hover).
- **Toggle at runtime** between “sidebar mode” (content in the panel) and “native mode” (normal editor hover) without changing settings.

## How to use

1. Install and enable the extension.
2. Open the **Intellimove Hover** view from the Explorer sidebar (or via the View menu).
3. Hover over a symbol in the editor; after a short delay the panel shows the hover content.
4. Use the toggle keybind to switch between sidebar and native hover (see below).

## Toggle keybind

| Platform   | Keybinding     |
|-----------|-----------------|
| Windows/Linux | `Ctrl+Shift+H` |
| macOS     | `Cmd+Shift+H`   |

When the editor has focus, this toggles between:

- **Sidebar mode** — hover content is shown in the Intellimove panel; native hover can be suppressed (depending on settings).
- **Native mode** — normal editor hover is shown; the panel is not updated.

A short status bar message indicates the current mode (“Intellimove: Sidebar Mode” or “Intellimove: Native Mode”).

## Settings

| Setting | Default | Options | Description |
|--------|---------|---------|-------------|
| `intellimove.displayMode` | `condensed` | `condensed`, `full` | How hover content is shown in the sidebar. **Condensed:** first type/summary block only (up to first `---` or blank section). **Full:** complete hover output including type info, JSDoc, and links. |
| `intellimove.suppressNativeHover` | `true` | `true`, `false` | When `true`, disables the native editor hover widget so only the sidebar shows hover. When `false`, native hover remains enabled and the sidebar is updated in addition. |
| `intellimove.sidebarPosition` | `right` | `right`, `left` | Preferred position of the Intellimove sidebar panel. |

## Before publishing

- Set the `publisher` field in `package.json` to your marketplace publisher ID.
- Add an `icon` path in `package.json` (e.g. `"icon": "media/icon.png"`) for the marketplace listing if desired; the extension runs without an icon.
