import * as ContextMenu from "@radix-ui/react-context-menu";
import { invoke } from "@tauri-apps/api/core";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { toast } from "sonner";
import { isMac } from "../../lib/platform";
import { getNotesFolder } from "../../services/notes";
import { ArrowUpIcon, CopyIcon, FolderIcon, LinkIcon, PinIcon, TrashIcon } from "../icons";
import { SystemSymbol, systemSymbols } from "../icons/SystemSymbol";

export const menuItemClass =
  "px-3 py-1.5 text-sm text-text cursor-pointer outline-none hover:bg-bg-muted focus:bg-bg-muted flex items-center gap-2 rounded-sm";

export const menuSeparatorClass = "h-px bg-border my-1";

export function SidebarMenuIcon({
  name,
  fallback: Fallback,
}: {
  name: string;
  fallback: typeof PinIcon;
}) {
  return (
    <SystemSymbol source={systemSymbols?.[name]} className="size-4 shrink-0">
      <Fallback className="size-4 shrink-0 stroke-[1.6]" />
    </SystemSymbol>
  );
}

interface NoteContextMenuProps {
  id: string;
  isPinned: boolean;
  onTogglePin: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMoveToParent?: () => void;
}

export function NoteContextMenu({
  id,
  isPinned,
  onTogglePin,
  onDuplicate,
  onDelete,
  onMoveToParent,
}: NoteContextMenuProps) {
  async function notePath() {
    const folder = await getNotesFolder();
    if (!folder) throw new Error("Notes folder not set");
    return `${folder.replace(/\/$/, "")}/${id}.md`;
  }

  async function copyFilepath() {
    try {
      await invoke("copy_to_clipboard", { text: await notePath() });
    } catch (error) {
      console.error("Failed to copy filepath:", error);
    }
  }

  async function showInFinder() {
    try {
      await revealItemInDir(await notePath());
    } catch (error) {
      console.error("Failed to reveal note:", error);
      toast.error("Could not show the note in Finder");
    }
  }

  return (
    <ContextMenu.Portal>
      <ContextMenu.Content className="min-w-44 bg-bg border border-border rounded-md shadow-lg py-1 z-50">
        <ContextMenu.Item className={menuItemClass} onSelect={onTogglePin}>
          <SidebarMenuIcon name={isPinned ? "pin.slash" : "pin"} fallback={PinIcon} />
          {isPinned ? "Unpin" : "Pin"}
        </ContextMenu.Item>
        <ContextMenu.Item className={menuItemClass} onSelect={onDuplicate}>
          <SidebarMenuIcon name="doc.on.doc" fallback={CopyIcon} />
          Duplicate
        </ContextMenu.Item>
        <ContextMenu.Item className={menuItemClass} onSelect={copyFilepath}>
          <SidebarMenuIcon name="link" fallback={LinkIcon} />
          Copy Filepath
        </ContextMenu.Item>
        {isMac && (
          <ContextMenu.Item className={menuItemClass} onSelect={showInFinder}>
            <SidebarMenuIcon name="folder" fallback={FolderIcon} />
            Show in Finder
          </ContextMenu.Item>
        )}
        {onMoveToParent && (
          <>
            <ContextMenu.Separator className={menuSeparatorClass} />
            <ContextMenu.Item className={menuItemClass} onSelect={onMoveToParent}>
              <SidebarMenuIcon name="arrow.up" fallback={ArrowUpIcon} />
              Move to Parent Folder
            </ContextMenu.Item>
          </>
        )}
        <ContextMenu.Separator className={menuSeparatorClass} />
        <ContextMenu.Item
          className={menuItemClass + " text-red-500 hover:text-red-500 focus:text-red-500"}
          onSelect={onDelete}
        >
          <SidebarMenuIcon name="trash" fallback={TrashIcon} />
          Delete
        </ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Portal>
  );
}
