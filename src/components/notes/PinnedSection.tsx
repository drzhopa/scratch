import { useId, useState, type ReactNode } from "react";
import { useNotes } from "../../context/NotesContext";
import { PinIcon } from "../icons";
import { SystemSymbol, systemSymbols } from "../icons/SystemSymbol";

const PINNED_EXPANDED_KEY = "scratch:pinnedExpanded";

export function PinnedSection({ children }: { children: ReactNode }) {
  const { isPinnedSectionSelected, selectPinnedSection } = useNotes();
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem(PINNED_EXPANDED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const listId = useId();
  const isSelected = expanded && isPinnedSectionSelected;

  const toggleExpanded = () => {
    const next = !expanded;
    setExpanded(next);
    selectPinnedSection(next);
    try {
      localStorage.setItem(PINNED_EXPANDED_KEY, String(next));
    } catch {
      // Disclosure still works if local storage is unavailable.
    }
  };

  return (
    <section data-pinned-section={expanded ? "expanded" : "collapsed"} className="flex flex-col gap-0.5">
      <button
        type="button"
        aria-expanded={expanded}
        aria-current={isSelected || undefined}
        aria-controls={listId}
        onClick={toggleExpanded}
        data-sidebar-tree-row
        className={`flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 text-left text-sm text-text transition-colors focus-visible:outline-1 focus-visible:outline-text-muted ${
          isSelected ? "bg-bg-emphasis" : "hover:bg-bg-muted"
        }`}
      >
        <span aria-hidden="true" data-sidebar-row-optical-center className="flex size-4 shrink-0">
          <SystemSymbol source={systemSymbols?.[expanded ? "pin.fill" : "pin"]} className="size-full">
            <PinIcon className={`size-full stroke-[1.6] ${expanded ? "fill-current" : ""}`} />
          </SystemSymbol>
        </span>
        <span data-sidebar-row-optical-center>Pinned</span>
      </button>
      <div id={listId} hidden={!expanded} className={expanded ? "flex flex-col gap-0.5" : undefined}>
        {children}
      </div>
    </section>
  );
}
