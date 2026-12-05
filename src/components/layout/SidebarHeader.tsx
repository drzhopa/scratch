import type { ReactNode } from "react";
import { isWindows } from "../../lib/platform";

export function SidebarHeader({
  title,
  count,
  leadingAction,
  children,
}: {
  title: string;
  count?: number;
  leadingAction?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      {!isWindows && <div className="h-(--app-titlebar-height) shrink-0" data-tauri-drag-region />}
      <div className={`flex items-center justify-between pl-4 pr-3 pb-2 border-b border-border shrink-0${isWindows ? " pt-2" : ""}`}>
        <div className="flex items-center gap-1.5">
          {leadingAction && <div className="-ml-2 flex shrink-0">{leadingAction}</div>}
          <div className="flex items-baseline gap-1.5">
            <div className="font-medium text-base">{title}</div>
            {count !== undefined && (
              <span className="text-2xs text-text-muted tabular-nums">{count}</span>
            )}
          </div>
        </div>
        {children && <div className="flex items-center gap-px">{children}</div>}
      </div>
    </>
  );
}
