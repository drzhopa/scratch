# Scratch · macOS design fork

## Why I made this fork

Scratch is the best minimal Markdown editor I’ve found. *Unbloated* is the word I’d use. There are a million Markdown editors out there, but so many make simple things feel complicated, from the interface to the way you’re expected to work. I was delighted by how straightforward Scratch felt from the moment I opened it.

I’m not a professional developer. This fork was a vibe-coding experiment with Codex. I wanted to see how far I could take a bit of visual polish, using Apple’s Human Interface Guidelines as a guide and keeping the simplicity that made me love Scratch in the first place.

I kept Scratch’s original architecture, editor, and local Markdown storage. The changes are focused on visual polish and small refinements to how the interface behaves.

Original project by [Eric Li](https://github.com/erictli/scratch).

## What changed

- **Typography.** Separate searchable font pickers for headings, body text, and code. Font choices apply across note folders.
- **macOS appearance.** A translucent sidebar shared by Notes and Settings, a subtler editor toolbar backdrop, tighter spacing, and support for Reduce Transparency.
- **Icons and formatting.** SF Symbols across the macOS interface, visually aligned toolbar controls, underline and paragraph buttons, and compact H₁–H₄ labels. The original cat illustration has heavier lines for the Dock and comes in manually selectable Light and Dark versions.
- **Sidebar and Settings.** A collapsible Pinned section, clearer folder hierarchy, shared sidebar width, and restoration of expanded folders and the last selected note. New notes follow the selected folder, and **Show in Finder** reveals the actual Markdown file. Settings is available from the Scratch menu.
- **Search and menus.** A wider Find and Replace panel that stays aligned when the interface zoom changes. The magnifier toggles the panel, and tooltips and export menus stay inside the window.
- **Startup and note names.** A smoother themed launch, fewer spurious Refresh prompts after saving, and support for `{parentFolderName}` in note-name templates.

[Read the detailed list of changes](docs/fork-changes.md).
