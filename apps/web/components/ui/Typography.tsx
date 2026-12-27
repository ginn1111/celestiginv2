import type { ElementType, HTMLAttributes, ReactNode } from "react";

type Props = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "className" | "children"> &
  (
    | { variant: "display"; size?: "lg" | "md" | "sm" }
    | { variant: "body"; size?: "lg" | "md" }
    | { variant: "label"; mono?: boolean }
  );

const DISPLAY = {
  lg: "font-display text-display-lg-mobile md:text-display-lg",
  md: "font-display text-headline-md",
  sm: "font-display text-title-md",
} as const;

const BODY = {
  lg: "text-body-lg",
  md: "text-body-md",
} as const;

const DEFAULT_TAG = {
  display: "p",
  body: "p",
  label: "span",
} as const;

/**
 * display: Space Grotesk headlines (lg = page title, md = section, sm = item).
 * body: Instrument Sans copy. label: uppercase tracked index headers; `mono` switches to
 * Space Mono for hex codes and percentages (tabular figures).
 */
export function Typography(props: Props) {
  let style: string;
  let rest;
  if (props.variant === "display") {
    const { variant, size = "lg", ...others } = props;
    style = DISPLAY[size];
    rest = others;
  } else if (props.variant === "body") {
    const { variant, size = "lg", ...others } = props;
    style = BODY[size];
    rest = others;
  } else {
    const { variant, mono, ...others } = props;
    style = mono
      ? "font-mono text-label-sm uppercase tabular-nums"
      : "text-label-lg uppercase text-on-surface-variant";
    rest = others;
  }
  const { as, className = "", children, ...attrs } = rest;
  const Tag = as ?? DEFAULT_TAG[props.variant];
  return (
    <Tag className={`${style} ${className}`.trim()} {...attrs}>
      {children}
    </Tag>
  );
}
