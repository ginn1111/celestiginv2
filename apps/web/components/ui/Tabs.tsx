import type { ReactNode } from "react";

type Tab<T extends string> = { id: T; label: string; icon?: ReactNode };

/**
 * A segmented switch: a group of toggle buttons (`aria-pressed`), one active.
 * horizontal: text only. with-icon: each tab shows its `icon` before the label.
 */
export function Tabs<T extends string>({
  variant = "horizontal",
  label,
  tabs,
  value,
  onChange,
  className = "",
}: {
  variant?: "horizontal" | "with-icon";
  label: string;
  tabs: readonly Tab<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex rounded-base border border-outline-variant bg-surface-container-low p-gutter-xs ${className}`.trim()}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={tab.id === value}
          onClick={() => onChange(tab.id)}
          className="inline-flex min-h-9 items-center gap-gutter-xs rounded-sm px-gutter-md text-label-lg uppercase text-on-surface-variant transition-colors ease-state hover:text-on-surface aria-pressed:bg-surface-container-lowest aria-pressed:text-on-surface aria-pressed:ring-1 aria-pressed:ring-outline-variant"
        >
          {variant === "with-icon" && tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}
