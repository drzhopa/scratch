# Changes in this fork

This fork builds on [Scratch by Eric Li](https://github.com/erictli/scratch). It keeps Scratch's local Markdown workflow and focuses on making the macOS interface more consistent, compact, and predictable.

## Typography and appearance

- Choose separate installed fonts for Markdown headings, body text, and code. The font menus double as search fields. Heading and body offer a system default, while code offers system monospace and installed monospace families.
- Font choices are shared across note folders. Existing custom font settings can carry over from a previously configured folder. The font list can populate without moving the surrounding controls.
- The macOS sidebar uses a native translucent window material so it can pick up the desktop behind the window. Settings uses the same sidebar treatment. Scratch respects the macOS Reduce Transparency preference.
- The editor toolbar uses a subtle translucent backdrop over scrolling content. Its rows use tighter spacing, and the date has a quieter visual treatment. Interface sizing continues to follow the zoom setting.
- Confirmation overlays take their tint from the note background. The Delete action uses a red button.

## Icons and editor controls

- macOS uses SF Symbols across the main toolbars, sidebar, settings, command palette, find panel, and menus. Symbol proportions are preserved and adjusted where necessary for visual alignment. SF Symbols are rendered from AppKit at build time. The interface keeps its bundled fallback icons where symbols are unavailable.
- Formatting controls include underline and a paragraph command. Heading levels use compact H₁–H₄ labels. The letter-based formatting controls are sized to sit beside the list and insert controls.
- Header actions distinguish pinned and unpinned states. Their sizing accounts for details such as the tip of the pin and the export arrow. Export menu items use symbols suited to copying, printing, and exporting.
- The app icon retains Scratch's original cat-and-notebook composition. The fork adds softer light and dark palettes, gently shaded backgrounds, a cleaner ear patch, and heavier lines for small Dock sizes. Settings offers a manual Light or Dark Dock icon. The source artwork is available as an editable Icon Composer project.

## Sidebar and settings navigation

- Notes use plain text rows. Folders use open and closed folder symbols, and indentation shows nesting. Rows share consistent spacing, foreground colors, and hover treatment. The note count is displayed as secondary text beside Notes.
- Pinned notes appear once, in a collapsible Pinned section above folders and ordinary notes. The section appears when at least one note is pinned. Its pin glyph changes between an outline and a filled version when expanded.
- Scratch restores the expanded folder tree, the Pinned section state, and the last selected note on reopening. The sidebar stays visually stable when returning from Settings.
- A selected folder becomes the destination for new notes. Collapsing the selected folder clears that selection. Creating a note while Pinned is selected places it in the notes root.
- Note context menus include **Show in Finder**, which reveals the specific Markdown file. Other context menu actions use consistent symbols.
- Settings can be opened through the macOS Scratch menu or the sidebar button. Settings and Notes share sidebar width and resizing, and their navigation rows follow the same spacing and typography.

## Search, menus, and startup

- Clicking the editor's magnifier again closes Find. The panel stays aligned with the toolbar when zoom changes or toolbar rows wrap. Wider fields give longer phrases more room, and replacement actions use labeled buttons.
- Export menus and tooltips stay within the available window bounds near the right edge, including in full-screen use.
- Scratch shows its main window after its theme is ready to reduce the light flash on startup. The original empty state with the cat remains available, and the brief initialization message has been removed.
- The editor checks whether on-disk content actually differs before offering Refresh, helping avoid prompts caused by Scratch's own saves.

## Note names

- The default note name template supports `{parentFolderName}` for the immediate containing folder. Time templates retain seconds, and generated titles preserve the template's hyphens.
- The template tag reference uses generic examples and a disclosure icon that reflects whether it is open.

## Build from source

Install Node.js, Rust, and the platform prerequisites used by [upstream Scratch](https://github.com/erictli/scratch#from-source). On macOS the build also uses the Swift toolchain to render the SF Symbol masks locally.

```sh
git clone https://github.com/drzhopa/scratch.git
cd scratch
npm ci
npm run tauri -- dev
```

To build a local macOS app bundle from this fork without an updater artifact:

```sh
npm run tauri -- build --bundles app --config '{"bundle":{"createUpdaterArtifacts":false}}'
```

To regenerate the macOS icon catalog after editing the Icon Composer project, use `sh scripts/build-macos-icon.sh` with an Xcode version that supports Icon Composer.
