import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const FRAME = "rounded-base border border-outline-variant";
const PRESS =
  "transition-colors ease-state text-left disabled:cursor-not-allowed disabled:opacity-50";

type Base = { className?: string; children: ReactNode };

type CardProps = Base &
  (
    | { variant?: "elevated" }
    | ({
        variant: "action";
      } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Base>)
    | { variant: "interactive"; href: string }
    | ({
        variant: "interactive-2";
        selected: boolean;
      } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Base>)
  );

/**
 * elevated: a flat tonal surface with a hairline. action: a full-width button card.
 * interactive: a link card. interactive-2: a toggle card (`selected` draws the primary frame).
 */
export function Card(props: CardProps) {
  const extra = props.className ?? "";
  if (props.variant === "action") {
    const { variant, className, children, type = "button", ...rest } = props;
    return (
      <button
        type={type}
        className={`${FRAME} ${PRESS} w-full border-outline bg-surface-container-lowest p-gutter-lg hover:border-primary ${extra}`.trim()}
        {...rest}
      >
        {children}
      </button>
    );
  }
  if (props.variant === "interactive")
    return (
      <Link
        href={props.href}
        className={`${FRAME} ${PRESS} group flex min-h-14 items-center justify-between gap-gutter-md border-outline bg-transparent px-gutter-lg py-gutter-md text-on-surface hover:border-primary hover:bg-surface-container-lowest ${extra}`.trim()}
      >
        {props.children}
      </Link>
    );
  if (props.variant === "interactive-2") {
    const {
      variant,
      className,
      children,
      selected,
      type = "button",
      ...rest
    } = props;
    return (
      <button
        type={type}
        aria-pressed={selected}
        className={`${FRAME} ${PRESS} border-outline bg-surface-container-lowest p-gutter-sm hover:border-primary aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary ${extra}`.trim()}
        {...rest}
      >
        {children}
      </button>
    );
  }
  return (
    <div
      className={`${FRAME} bg-surface-container-lowest p-gutter-md md:p-gutter-lg ${extra}`.trim()}
    >
      {props.children}
    </div>
  );
}
