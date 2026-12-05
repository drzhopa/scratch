import { useState, useEffect, useRef } from "react";
import {
  ArrowLeftIcon,
  FolderIcon,
  SwatchIcon,
  KeyboardIcon,
  InfoIcon,
  IntegrationsIcon,
} from "../icons";
import { SystemSymbol, systemSymbols } from "../icons/SystemSymbol";
import { SidebarHeader } from "../layout/SidebarHeader";
import { SidebarResizeHandle } from "../layout/SidebarResizeHandle";
import { IconButton } from "../ui";
import { GeneralSettingsSection } from "./GeneralSettingsSection";
import { AppearanceSettingsSection } from "./EditorSettingsSection";
import { ShortcutsSettingsSection } from "./ShortcutsSettingsSection";
import { AboutSettingsSection } from "./AboutSettingsSection";
import { ToolsSettingsSection } from "./ToolsSettingsSection";
import { mod, isMac, isWindows } from "../../lib/platform";
import { SIDEBAR_DEFAULT_PX } from "../../lib/sidebar";

interface SettingsPageProps {
  onBack: () => void;
}

type SettingsTab = "general" | "tools" | "editor" | "shortcuts" | "about";

const tabs: {
  id: SettingsTab;
  label: string;
  icon: typeof FolderIcon;
  symbol: string;
  shortcut: string;
}[] = [
  { id: "general", label: "Folder", icon: FolderIcon, symbol: "folder", shortcut: "1" },
  { id: "tools", label: "Integrations", icon: IntegrationsIcon, symbol: "puzzlepiece", shortcut: "2" },
  { id: "editor", label: "Appearance", icon: SwatchIcon, symbol: "swatchpalette", shortcut: "3" },
  { id: "shortcuts", label: "Shortcuts", icon: KeyboardIcon, symbol: "keyboard", shortcut: "4" },
  { id: "about", label: "About", icon: InfoIcon, symbol: "info.circle", shortcut: "5" },
];

export function SettingsPage({ onBack }: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset scroll position when tab changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "1") {
          e.preventDefault();
          setActiveTab("general");
        } else if (e.key === "2") {
          e.preventDefault();
          setActiveTab("tools");
        } else if (e.key === "3") {
          e.preventDefault();
          setActiveTab("editor");
        } else if (e.key === "4") {
          e.preventDefault();
          setActiveTab("shortcuts");
        } else if (e.key === "5") {
          e.preventDefault();
          setActiveTab("about");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="h-full flex w-full">
      <div
        data-sidebar-surface
        style={{ width: `var(--sidebar-width, ${SIDEBAR_DEFAULT_PX}px)` }}
        className="relative h-full bg-bg-secondary border-r border-border flex flex-col select-none"
      >
        <SidebarHeader
          title="Settings"
          leadingAction={
            <IconButton onClick={onBack} title={isMac ? "Back" : `Back (${mod}+,)`}>
              <SystemSymbol source={systemSymbols?.["chevron.left"]}>
                <ArrowLeftIcon className="size-4.5 stroke-[1.5]" />
              </SystemSymbol>
            </IconButton>
          }
        />

        <nav className="flex-1 overflow-y-auto p-1.5 flex flex-col gap-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => setActiveTab(tab.id)}
                data-sidebar-tree-row
                className={`flex w-full shrink-0 items-center gap-1.5 rounded-md px-2 text-left text-sm text-text cursor-pointer transition-colors focus-visible:outline-1 focus-visible:outline-text-muted ${
                  isActive ? "bg-bg-emphasis" : "hover:bg-bg-muted"
                }`}
              >
                <SystemSymbol source={systemSymbols?.[tab.symbol]} className="size-4 shrink-0">
                  <Icon className="size-4 shrink-0 stroke-[1.5]" />
                </SystemSymbol>
                <span data-sidebar-row-optical-center className="min-w-0 flex-1 truncate">
                  {tab.label}
                </span>
                <kbd data-sidebar-row-optical-center className="shrink-0 whitespace-nowrap font-sans text-2xs text-text-muted tabular-nums">
                  <span className="mr-0.5">{mod}</span>
                  {tab.shortcut}
                </kbd>
              </button>
            );
          })}
        </nav>
        <SidebarResizeHandle />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col bg-bg overflow-hidden">
        {/* Drag region */}
        {!isWindows && <div className="h-(--app-titlebar-height) shrink-0" data-tauri-drag-region />}

        {/* Content - centered with max width */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-auto scrollbar-gutter-stable"
        >
          <div className={`w-full max-w-3xl mx-auto px-6 pb-6${isWindows ? " pt-2" : ""}`}>
            {activeTab === "general" && <GeneralSettingsSection />}
            {activeTab === "tools" && <ToolsSettingsSection />}
            {activeTab === "editor" && <AppearanceSettingsSection />}
            {activeTab === "shortcuts" && <ShortcutsSettingsSection />}
            {activeTab === "about" && <AboutSettingsSection />}
          </div>
        </div>
      </div>
    </div>
  );
}
