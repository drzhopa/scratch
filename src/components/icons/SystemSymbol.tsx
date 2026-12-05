import type { ReactNode } from "react";
import { isMac } from "../../lib/platform";
const assets = import.meta.glob<Partial<Record<string, string>>>("./system-symbols.json", {
  eager: true,
  import: "default",
})["./system-symbols.json"];

export const systemSymbols: Partial<Record<string, string>> | undefined =
  isMac ? assets : undefined;

export function SystemSymbol({
  source,
  className = "w-4.5 h-4.5",
  children,
}: {
  source?: string;
  className?: string;
  children: ReactNode;
}) {
  if (!source) return children;

  const mask = `url(${source}) center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block bg-current ${className}`}
      style={{ mask, WebkitMask: mask }}
    />
  );
}
