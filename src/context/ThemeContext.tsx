import {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { getSettings, updateSettings } from "../services/notes";
import { SIDEBAR_MIN_PX, SIDEBAR_MAX_PX } from "../lib/sidebar";
import type {
  ThemeSettings,
  EditorFontSettings,
  CustomFontFamilies,
  TextDirection,
  EditorWidth,
  CustomColors,
  ThemeColorKey,
} from "../types/note";

type ThemeMode = "light" | "dark" | "system";

const systemBodyFont =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const systemCodeFont =
  "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Monaco, 'Courier New', monospace";

// Editor width CSS values for presets
const editorWidthMap: Record<Exclude<EditorWidth, "custom">, string> = {
  narrow: "36rem",
  normal: "48rem",
  wide: "64rem",
  full: "100%",
};

// Default custom width in px
const DEFAULT_CUSTOM_WIDTH_PX = 768;

// Default editor font settings (simplified)
const defaultEditorFontSettings: Required<EditorFontSettings> = {
  baseFontSize: 15,
  boldWeight: 600,
  lineHeight: 1.6,
};

const defaultCustomFontFamilies: CustomFontFamilies = {
  bodyFontFamily: "",
  headingFontFamily: "",
  codeFontFamily: "",
};

// Default theme colors (must match App.css :root / .dark values)
const defaultThemeColors: Record<"light" | "dark", Record<ThemeColorKey, string>> = {
  light: {
    bg: "#ffffff",
    "bg-secondary": "#fafaf9",
    "bg-muted": "rgba(28, 25, 23, 0.06)",
    "bg-emphasis": "rgba(28, 25, 23, 0.09)",
    text: "#1c1917",
    "text-muted": "#78716c",
    border: "rgba(28, 25, 23, 0.08)",
    accent: "#1c1917",
    selection: "rgba(250, 204, 21, 0.4)",
  },
  dark: {
    bg: "rgb(22, 20, 19)",
    "bg-secondary": "rgb(14, 12, 11)",
    "bg-muted": "rgba(250, 249, 249, 0.05)",
    "bg-emphasis": "rgba(250, 249, 249, 0.08)",
    text: "#fafaf9",
    "text-muted": "#a8a29e",
    border: "rgba(250, 249, 249, 0.07)",
    accent: "#fafaf9",
    selection: "rgba(253, 224, 71, 0.35)",
  },
};

export { defaultThemeColors };

// Normalize any CSS color string (hex, rgb(), rgba(), hsl(), named) to an RGB
// triple by letting the browser parse it via getComputedStyle.
function parseCssColorToRgb(value: string): [number, number, number] | null {
  if (typeof document === "undefined") return null;
  const probe = document.createElement("div");
  probe.style.color = value;
  probe.style.display = "none";
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  document.body.removeChild(probe);
  const match = computed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
  cycleTheme: () => void;
  editorFontSettings: Required<EditorFontSettings>;
  customFontFamilies: CustomFontFamilies;
  setCustomFontFamily: (key: keyof CustomFontFamilies, value: string) => void;
  setEditorFontSetting: <K extends keyof EditorFontSettings>(
    key: K,
    value: EditorFontSettings[K]
  ) => void;
  resetEditorFontSettings: () => void;
  reloadSettings: () => Promise<void>;
  textDirection: TextDirection;
  setTextDirection: (dir: TextDirection) => void;
  editorWidth: EditorWidth;
  setEditorWidth: (width: EditorWidth) => void;
  interfaceZoom: number;
  setInterfaceZoom: (zoomOrUpdater: number | ((prev: number) => number)) => void;
  customEditorWidthPx: number;
  setCustomEditorWidthPx: (px: number) => void;
  setEditorMaxWidthLive: (value: string) => void;
  sidebarWidthPx: number | null;
  setSidebarWidthPx: (px: number | null) => void;
  setSidebarWidthLive: (px: number) => void;
  customColorsLight: CustomColors;
  customColorsDark: CustomColors;
  setCustomColor: (mode: "light" | "dark", key: ThemeColorKey, value: string) => void;
  resetCustomColor: (mode: "light" | "dark", key: ThemeColorKey) => void;
  resetAllCustomColors: (mode: "light" | "dark") => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}

interface ThemeProviderProps {
  children: ReactNode;
}

// Treat the input as one installed font family, including names with punctuation.
function localFontFamily(name: string, fallback: string): string {
  const trimmed = name.trim();
  if (!trimmed) return fallback;
  const escaped = trimmed.replace(/["\\\n\r\f\0]/g, (character) =>
    "\\" + character.charCodeAt(0).toString(16) + " ",
  );
  return '"' + escaped + '", ' + fallback;
}

// Apply editor font CSS variables (with computed values)
function applyFontCSSVariables(
  fonts: Required<EditorFontSettings>,
  custom: CustomFontFamilies,
) {
  const root = document.documentElement;
  const bodyFamily = localFontFamily(custom.bodyFontFamily, systemBodyFont);
  const baseSize = fonts.baseFontSize;
  const boldWeight = fonts.boldWeight;
  const lineHeight = fonts.lineHeight;

  // Base font settings
  root.style.setProperty("--editor-font-family", bodyFamily);
  root.style.setProperty(
    "--editor-heading-font-family",
    localFontFamily(custom.headingFontFamily, systemBodyFont),
  );
  root.style.setProperty(
    "--editor-code-font-family",
    localFontFamily(custom.codeFontFamily, systemCodeFont),
  );
  root.style.setProperty("--editor-base-font-size", `${baseSize}px`);
  root.style.setProperty("--editor-bold-weight", String(boldWeight));
  root.style.setProperty("--editor-line-height", String(lineHeight));

  // Computed header sizes (based on base)
  root.style.setProperty("--editor-h1-size", `${baseSize * 2.25}px`);
  root.style.setProperty("--editor-h2-size", `${baseSize * 1.75}px`);
  root.style.setProperty("--editor-h3-size", `${baseSize * 1.5}px`);
  root.style.setProperty("--editor-h4-size", `${baseSize * 1.25}px`);
  root.style.setProperty("--editor-h5-size", `${baseSize}px`);
  root.style.setProperty("--editor-h6-size", `${baseSize}px`);

  // Fixed value for paragraph spacing
  root.style.setProperty("--editor-paragraph-spacing", "0.875em");
}

// Apply editor layout width CSS variables
function applyLayoutCSSVariables(
  width: EditorWidth,
  customWidthPx?: number
) {
  const root = document.documentElement;
  if (width === "custom" && customWidthPx) {
    root.style.setProperty("--editor-max-width", `${customWidthPx}px`);
  } else if (width !== "custom") {
    root.style.setProperty("--editor-max-width", editorWidthMap[width]);
  }
}

function isTextDirection(value: unknown): value is TextDirection {
  return value === "auto" || value === "ltr" || value === "rtl";
}

// Consumers mount only after the saved theme has been applied by ThemeProvider.
export function useRevealThemedWindow(ready: boolean) {
  useEffect(() => {
    if (!ready) return;

    let revealed = false;
    let secondFrame = 0;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      const color = getComputedStyle(document.documentElement).backgroundColor;
      const background = parseCssColorToRgb(color) ?? [255, 255, 255];
      void invoke("reveal_themed_window", { background }).catch((error) => {
        console.error("Failed to show the Scratch window:", error);
      });
    };

    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(reveal);
    });
    // A hidden WebView can suspend animation callbacks. The theme is already applied.
    const fallback = window.setTimeout(reveal, 100);

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      window.clearTimeout(fallback);
    };
  }, [ready]);
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [editorFontSettings, setEditorFontSettings] = useState<
    Required<EditorFontSettings>
  >(defaultEditorFontSettings);
  const fontSettingsRef = useRef(editorFontSettings);
  const fontSaveQueue = useRef(Promise.resolve());
  const [customFontFamilies, setCustomFontFamilies] = useState(defaultCustomFontFamilies);
  const customFontsRef = useRef(customFontFamilies);
  const customFontSaveQueue = useRef(Promise.resolve());
  const [textDirection, setTextDirectionState] = useState<TextDirection>("auto");
  const [editorWidth, setEditorWidthState] = useState<EditorWidth>("normal");
  const [interfaceZoom, setInterfaceZoomState] = useState(1.0);
  const [customEditorWidthPx, setCustomEditorWidthPxState] = useState<number>(
    DEFAULT_CUSTOM_WIDTH_PX
  );
  const [sidebarWidthPx, setSidebarWidthPxState] = useState<number | null>(null);
  const [customColorsLight, setCustomColorsLightState] = useState<CustomColors>({});
  const [customColorsDark, setCustomColorsDarkState] = useState<CustomColors>({});
  const [isInitialized, setIsInitialized] = useState(false);

  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() => {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const loadCustomFontFamilies = useCallback(async () => {
    // A delayed load must not overwrite a font edited while it was in flight.
    const pendingSave = customFontSaveQueue.current;
    await pendingSave;
    const fonts = await invoke<CustomFontFamilies>("get_custom_font_families");
    if (customFontSaveQueue.current !== pendingSave) return;
    customFontsRef.current = fonts;
    setCustomFontFamilies(fonts);
  }, []);

  // Function to load settings from backend
  const loadSettingsFromBackend = useCallback(async () => {
    try {
      const [settings] = await Promise.all([
        getSettings(),
        loadCustomFontFamilies().catch((error) => console.error("Failed to load custom fonts:", error)),
      ]);
      if (settings.theme) {
        const mode = settings.theme.mode as ThemeMode;
        if (mode === "light" || mode === "dark" || mode === "system") {
          setThemeState(mode);
        }
      }
      const fontSettings = Object.fromEntries(
        Object.entries(settings.editorFont ?? {}).filter(([, value]) => value != null)
      ) as Partial<EditorFontSettings>;
      const loadedFonts = { ...defaultEditorFontSettings, ...fontSettings };
      fontSettingsRef.current = loadedFonts;
      setEditorFontSettings(loadedFonts);
      if (isTextDirection(settings.textDirection)) {
        setTextDirectionState(settings.textDirection);
      }
      if (
        settings.editorWidth === "narrow" ||
        settings.editorWidth === "normal" ||
        settings.editorWidth === "wide" ||
        settings.editorWidth === "full" ||
        settings.editorWidth === "custom"
      ) {
        setEditorWidthState(settings.editorWidth);
      }
      if (
        typeof settings.interfaceZoom === "number" &&
        settings.interfaceZoom >= 0.7 &&
        settings.interfaceZoom <= 1.5
      ) {
        setInterfaceZoomState(settings.interfaceZoom);
      }
      if (
        typeof settings.customEditorWidthPx === "number" &&
        settings.customEditorWidthPx >= 480
      ) {
        setCustomEditorWidthPxState(settings.customEditorWidthPx);
      }
      if (
        typeof settings.sidebarWidthPx === "number" &&
        settings.sidebarWidthPx >= SIDEBAR_MIN_PX &&
        settings.sidebarWidthPx <= SIDEBAR_MAX_PX
      ) {
        setSidebarWidthPxState(settings.sidebarWidthPx);
      }
      if (settings.customColorsLight) {
        setCustomColorsLightState(settings.customColorsLight);
      }
      if (settings.customColorsDark) {
        setCustomColorsDarkState(settings.customColorsDark);
      }
    } catch {
      // If settings can't be loaded, use defaults
    }
  }, [loadCustomFontFamilies]);

  // Reload settings from backend (exposed to context consumers)
  const reloadSettings = useCallback(async () => {
    await loadSettingsFromBackend();
  }, [loadSettingsFromBackend]);

  // Load settings from backend on mount
  useEffect(() => {
    loadSettingsFromBackend().finally(() => {
      setIsInitialized(true);
    });
  }, [loadSettingsFromBackend]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? "dark" : "light");
    };
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  // Resolve the actual theme to use
  const resolvedTheme = theme === "system" ? systemTheme : theme;

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme]);

  // Save theme mode to backend
  const saveThemeSettings = useCallback(async (newMode: ThemeMode) => {
    try {
      const settings = await getSettings();
      const themeSettings: ThemeSettings = {
        mode: newMode,
      };
      await updateSettings({
        ...settings,
        theme: themeSettings,
      });
    } catch (error) {
      console.error("Failed to save theme settings:", error);
    }
  }, []);

  const setTheme = useCallback(
    (newTheme: ThemeMode) => {
      setThemeState(newTheme);
      saveThemeSettings(newTheme);
    },
    [saveThemeSettings]
  );

  const cycleTheme = useCallback(() => {
    const order: ThemeMode[] = ["light", "dark", "system"];
    const currentIndex = order.indexOf(theme);
    const nextIndex = (currentIndex + 1) % order.length;
    setTheme(order[nextIndex]);
  }, [theme, setTheme]);

  // Apply font CSS variables whenever font settings change
  useEffect(() => {
    applyFontCSSVariables(editorFontSettings, customFontFamilies);
  }, [editorFontSettings, customFontFamilies]);

  // Apply layout CSS variables whenever width changes
  useEffect(() => {
    applyLayoutCSSVariables(editorWidth, customEditorWidthPx);
  }, [editorWidth, customEditorWidthPx]);

  // Apply sidebar width CSS variable whenever it changes (null = no override, fallback to 16rem)
  useEffect(() => {
    if (sidebarWidthPx === null) {
      document.documentElement.style.removeProperty("--sidebar-width");
    } else {
      document.documentElement.style.setProperty("--sidebar-width", `${sidebarWidthPx}px`);
    }
  }, [sidebarWidthPx]);

  // Apply interface zoom whenever it changes (suppress transitions during zoom)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("zoom-no-transition");
    root.style.zoom = String(interfaceZoom);
    root.style.setProperty("--interface-zoom", String(interfaceZoom));
    const raf = requestAnimationFrame(() => {
      root.classList.remove("zoom-no-transition");
    });
    return () => cancelAnimationFrame(raf);
  }, [interfaceZoom]);

  // Serialize typography changes so a slower save cannot overwrite a later one.
  const saveTypographySettings = useCallback(
    (changes: Partial<Parameters<typeof updateSettings>[0]>) => {
      fontSaveQueue.current = fontSaveQueue.current.then(async () => {
        try {
          const settings = await getSettings();
          await updateSettings({ ...settings, ...changes });
        } catch (error) {
          console.error("Failed to save typography settings:", error);
        }
      });
    },
    [],
  );

  const setEditorFontSetting = useCallback(
    <K extends keyof EditorFontSettings>(
      key: K,
      value: EditorFontSettings[K]
    ) => {
      const updated = { ...fontSettingsRef.current, [key]: value };
      fontSettingsRef.current = updated;
      setEditorFontSettings(updated);
      saveTypographySettings({ editorFont: updated });
    },
    [saveTypographySettings],
  );

  const saveCustomFontFamilies = useCallback((fonts: CustomFontFamilies) => {
    customFontsRef.current = fonts;
    setCustomFontFamilies(fonts);
    customFontSaveQueue.current = customFontSaveQueue.current
      .then(() => invoke<void>("set_custom_font_families", { fonts }))
      .catch((error) => console.error("Failed to save custom font families:", error));
  }, []);

  const setCustomFontFamily = useCallback(
    (key: keyof CustomFontFamilies, value: string) => {
      saveCustomFontFamilies({ ...customFontsRef.current, [key]: value });
    },
    [saveCustomFontFamilies],
  );

  const resetEditorFontSettings = useCallback(() => {
    saveCustomFontFamilies(defaultCustomFontFamilies);
    fontSettingsRef.current = defaultEditorFontSettings;
    setEditorFontSettings(defaultEditorFontSettings);
    setTextDirectionState("auto");
    setEditorWidthState("normal");
    setInterfaceZoomState(1.0);
    setCustomEditorWidthPxState(DEFAULT_CUSTOM_WIDTH_PX);
    setSidebarWidthPxState(null);
    setCustomColorsLightState({});
    setCustomColorsDarkState({});
    saveTypographySettings({
      editorFont: defaultEditorFontSettings,
      textDirection: "auto",
      editorWidth: "normal",
      interfaceZoom: 1.0,
      customEditorWidthPx: undefined,
      sidebarWidthPx: undefined,
      customColorsLight: undefined,
      customColorsDark: undefined,
    });
  }, [saveCustomFontFamilies, saveTypographySettings]);

  // Save and set text direction
  const setTextDirection = useCallback(async (dir: TextDirection) => {
    setTextDirectionState(dir);
    try {
      const settings = await getSettings();
      await updateSettings({ ...settings, textDirection: dir });
    } catch (error) {
      console.error("Failed to save text direction:", error);
    }
  }, []);

  // Save and set editor width
  const setEditorWidth = useCallback(async (width: EditorWidth) => {
    setEditorWidthState(width);
    try {
      const settings = await getSettings();
      await updateSettings({ ...settings, editorWidth: width });
    } catch (error) {
      console.error("Failed to save editor width:", error);
    }
  }, []);

  // Save and set interface zoom (accepts absolute value or updater function)
  const setInterfaceZoom = useCallback(
    (zoomOrUpdater: number | ((prev: number) => number)) => {
      setInterfaceZoomState((prev) => {
        const raw =
          typeof zoomOrUpdater === "function"
            ? zoomOrUpdater(prev)
            : zoomOrUpdater;
        return Math.round(Math.min(Math.max(raw, 0.7), 1.5) * 20) / 20;
      });
    },
    [],
  );

  // Persist interface zoom changes to backend
  useEffect(() => {
    if (!isInitialized) return;
    getSettings()
      .then((settings) =>
        updateSettings({ ...settings, interfaceZoom }),
      )
      .catch((error) =>
        console.error("Failed to save interface zoom:", error),
      );
  }, [interfaceZoom, isInitialized]);

  // Set custom width in px (persists to settings)
  const setCustomEditorWidthPx = useCallback(async (px: number) => {
    setEditorWidthState("custom");
    setCustomEditorWidthPxState(px);
    try {
      const settings = await getSettings();
      await updateSettings({
        ...settings,
        editorWidth: "custom",
        customEditorWidthPx: px,
      });
    } catch (error) {
      console.error("Failed to save custom editor width:", error);
    }
  }, []);

  /**
   * Persists the clamped sidebar width to settings.
   * Pass `null` to remove the override and fall back to the CSS default.
   */
  const setSidebarWidthPx = useCallback(async (px: number | null) => {
    if (px === null) {
      setSidebarWidthPxState(null);
      try {
        const settings = await getSettings();
        await updateSettings({ ...settings, sidebarWidthPx: undefined });
      } catch (error) {
        console.error("Failed to reset sidebar width:", error);
      }
    } else {
      const clamped = Math.round(Math.min(Math.max(px, SIDEBAR_MIN_PX), SIDEBAR_MAX_PX));
      setSidebarWidthPxState(clamped);
      try {
        const settings = await getSettings();
        await updateSettings({ ...settings, sidebarWidthPx: clamped });
      } catch (error) {
        console.error("Failed to save sidebar width:", error);
      }
    }
  }, []);

  // Apply custom color CSS variable overrides whenever theme or colors change
  useLayoutEffect(() => {
    const root = document.documentElement;
    const activeColors = resolvedTheme === "dark" ? customColorsDark : customColorsLight;
    const defaults = defaultThemeColors[resolvedTheme];
    const keys: ThemeColorKey[] = [
      "bg", "bg-secondary", "bg-muted", "bg-emphasis",
      "text", "text-muted", "border", "accent", "selection",
    ];
    for (const key of keys) {
      const value = activeColors[key] ?? defaults[key];
      root.style.setProperty(`--color-${key}`, value);
    }

    // Sync the Windows title bar to match bg-secondary (no-op on other OSes).
    const captionColor =
      activeColors["bg-secondary"] ?? defaults["bg-secondary"];
    const rgb = parseCssColorToRgb(captionColor);
    if (rgb) {
      invoke("set_title_bar_theme", {
        isDark: resolvedTheme === "dark",
        r: rgb[0],
        g: rgb[1],
        b: rgb[2],
      }).catch(() => {});
    }
  }, [resolvedTheme, customColorsLight, customColorsDark]);

  // Set a single custom color for a given mode
  const setCustomColor = useCallback(
    async (mode: "light" | "dark", key: ThemeColorKey, value: string) => {
      const setter = mode === "light" ? setCustomColorsLightState : setCustomColorsDarkState;
      const settingsKey = mode === "light" ? "customColorsLight" : "customColorsDark";
      setter((prev) => {
        const updated = { ...prev, [key]: value };
        // Persist in background
        getSettings()
          .then((settings) => updateSettings({ ...settings, [settingsKey]: updated }))
          .catch((err) => console.error("Failed to save custom color:", err));
        return updated;
      });
    },
    [],
  );

  // Reset a single custom color back to theme default
  const resetCustomColor = useCallback(
    async (mode: "light" | "dark", key: ThemeColorKey) => {
      const setter = mode === "light" ? setCustomColorsLightState : setCustomColorsDarkState;
      const settingsKey = mode === "light" ? "customColorsLight" : "customColorsDark";
      setter((prev) => {
        const updated = { ...prev };
        delete updated[key];
        getSettings()
          .then((settings) =>
            updateSettings({
              ...settings,
              [settingsKey]: Object.keys(updated).length > 0 ? updated : undefined,
            }),
          )
          .catch((err) => console.error("Failed to reset custom color:", err));
        return updated;
      });
    },
    [],
  );

  // Reset all custom colors for a given mode
  const resetAllCustomColors = useCallback(
    async (mode: "light" | "dark") => {
      const setter = mode === "light" ? setCustomColorsLightState : setCustomColorsDarkState;
      const settingsKey = mode === "light" ? "customColorsLight" : "customColorsDark";
      setter({});
      try {
        const settings = await getSettings();
        await updateSettings({ ...settings, [settingsKey]: undefined });
      } catch (err) {
        console.error("Failed to reset all custom colors:", err);
      }
    },
    [],
  );

  // Live CSS variable update during drag (no persistence)
  const setEditorMaxWidthLive = useCallback((value: string) => {
    document.documentElement.style.setProperty("--editor-max-width", value);
  }, []);

  /** Updates `--sidebar-width` CSS variable immediately during drag without writing to settings. */
  const setSidebarWidthLive = useCallback((px: number) => {
    document.documentElement.style.setProperty("--sidebar-width", `${px}px`);
  }, []);

  // Don't render until initialized to prevent flash
  if (!isInitialized) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        cycleTheme,
        editorFontSettings,
        customFontFamilies,
        setCustomFontFamily,
        setEditorFontSetting,
        resetEditorFontSettings,
        reloadSettings,
        textDirection,
        setTextDirection,
        editorWidth,
        setEditorWidth,
        interfaceZoom,
        setInterfaceZoom,
        customEditorWidthPx,
        setCustomEditorWidthPx,
        setEditorMaxWidthLive,
        sidebarWidthPx,
        setSidebarWidthPx,
        setSidebarWidthLive,
        customColorsLight,
        customColorsDark,
        setCustomColor,
        resetCustomColor,
        resetAllCustomColors,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
