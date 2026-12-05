import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { Button } from "../ui";

type DockIconStyle = "light" | "dark";

const lightIcon = new URL("../../../src-tauri/icons/icon.png", import.meta.url).href;
const darkIcon = new URL("../../assets/scratch-icon-dark.png", import.meta.url).href;

const icons = [
  { style: "light", label: "Light", src: lightIcon },
  { style: "dark", label: "Dark", src: darkIcon },
] as const;

export function AppIconSettings() {
  const [selected, setSelected] = useState<DockIconStyle | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void invoke<DockIconStyle>("get_dock_icon_style").then((style) => {
      if (active) setSelected(style);
    }).catch(() => {
      if (active) toast.error("Could not read the Dock icon setting");
    });
    return () => { active = false; };
  }, []);

  const chooseIcon = async (style: DockIconStyle) => {
    if (selected === style) return;
    setSaving(true);
    try {
      await invoke("set_dock_icon_style", { style });
      setSelected(style);
    } catch {
      toast.error("Could not change the Dock icon");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="dock-icon-heading">
      <h2 id="dock-icon-heading" className="mb-3 text-xl font-medium">Dock Icon</h2>
      <div className="flex gap-2">
        {icons.map(({ style, label, src }) => (
          <Button
            key={label}
            type="button"
            variant="outline"
            aria-pressed={selected === style}
            disabled={selected === null || saving}
            className="h-auto flex-col gap-1 p-2 text-xs aria-pressed:bg-bg-muted"
            onClick={() => void chooseIcon(style)}
          >
            <img src={src} alt="" className="size-14 object-contain" />
            {label}
          </Button>
        ))}
      </div>
    </section>
  );
}
