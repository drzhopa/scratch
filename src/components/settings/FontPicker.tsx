import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDownIcon } from "../icons";
import { Input } from "../ui";
import { cn } from "../../lib/utils";

interface FontPickerProps {
  id: string;
  value: string;
  defaultLabel: string;
  families: string[];
  onChange: (value: string) => void;
}

export function FontPicker({ id, value, defaultLabel, families, onChange }: FontPickerProps) {
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const activeOptionRef = useRef<HTMLLIElement>(null);
  const open = query !== null;
  const selection = value || defaultLabel;
  const listId = `${id}-options`;
  const search = query?.trim().toLocaleLowerCase() ?? "";
  const options = [
    { value: "", label: defaultLabel },
    ...(value && !families.includes(value) ? [{ value, label: value }] : []),
    ...families.map((name) => ({ value: name, label: name })),
  ].filter(({ label }) => label.toLocaleLowerCase().includes(search));
  const activeOption = open ? options[activeIndex] : undefined;

  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeOption?.value]);

  function close() {
    setQuery(null);
    setActiveIndex(-1);
  }

  function select(font: string) {
    onChange(font);
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;

    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!open) setQuery("");
        if (!options.length) return;
        if (event.key === "ArrowDown") {
          setActiveIndex((activeIndex + 1) % options.length);
        } else {
          setActiveIndex(activeIndex <= 0 ? options.length - 1 : activeIndex - 1);
        }
        break;
      }
      case "Enter":
        if (!open) {
          event.preventDefault();
          setQuery("");
        } else if (activeOption) {
          event.preventDefault();
          select(activeOption.value);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          close();
          event.currentTarget.select();
        }
        break;
    }
  }

  return (
    <div className="relative w-48 shrink-0">
      <Input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeOption ? `${listId}-${activeIndex}` : undefined}
        className="h-9 pr-8"
        autoComplete="off"
        spellCheck={false}
        value={query ?? selection}
        placeholder={selection}
        onFocus={() => setQuery("")}
        onClick={() => { if (!open) setQuery(""); }}
        onBlur={close}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-text-muted" />
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 rounded-md border border-border bg-bg shadow-lg">
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={`${id}-label`}
            className="max-h-56 overflow-y-auto overscroll-contain p-1"
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                ref={index === activeIndex ? activeOptionRef : undefined}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={cn(
                  "cursor-pointer rounded px-2 py-1.5 text-sm wrap-break-word hover:bg-bg-muted",
                  option.value === value && "font-semibold",
                  index === activeIndex && "bg-bg-muted",
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(option.value)}
              >
                {option.label}
              </li>
            ))}
          </ul>
          {!options.length && (
            <p role="status" className="px-3 pb-2 text-sm text-text-muted">No matching fonts</p>
          )}
        </div>
      )}
    </div>
  );
}
