"use client";

import { useEffect, useState } from "react";
import { applyTheme, THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

/** Settings control for Light / Dark / System. Saved on this device. */
export function ThemePicker() {
  const [preference, setPreference] = useState<ThemePreference | null>(null);

  // localStorage only exists in the browser, so read it after mounting.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPreference(readPreference()), []);

  function choose(value: ThemePreference) {
    setPreference(value);
    try {
      if (value === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      // Storage blocked (private mode): the choice still applies until reload.
    }
    applyTheme(value);
  }

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-lg bg-surface p-1">
        {OPTIONS.map((option) => {
          const selected = preference === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(option.value)}
              className={`flex h-10 items-center justify-center gap-2 rounded-md text-sm font-medium transition ${
                selected ? "bg-background shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              <ThemeIcon value={option.value} />
              {option.label}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted">System follows your device. Saved on this browser only.</p>
    </div>
  );
}

function ThemeIcon({ value }: { value: ThemePreference }) {
  const props = {
    viewBox: "0 0 24 24",
    className: "size-4",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (value === "light") {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  if (value === "dark") {
    return (
      <svg {...props}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}
