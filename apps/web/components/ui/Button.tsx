import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const BASE =
  "inline-flex min-h-12 items-center justify-center gap-gutter-sm rounded-base border text-center text-label-lg uppercase transition-colors ease-state disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS = {
  primary:
    "border-primary bg-primary px-gutter-lg py-gutter-sm text-on-primary hover:border-secondary hover:bg-secondary hover:text-on-secondary",
  "with-icon":
    "border-primary bg-primary px-gutter-lg py-gutter-sm text-on-primary hover:border-secondary hover:bg-secondary hover:text-on-secondary",
  secondary:
    "border-outline bg-transparent px-gutter-lg py-gutter-sm text-on-surface hover:border-primary hover:bg-surface-container-lowest",
  icon: "w-12 border-outline bg-surface-container-lowest text-on-surface hover:border-primary",
} as const;

type Variant = keyof typeof VARIANTS;

type Props = {
  variant?: Variant;
  /** Shown before the label (`with-icon`) or as the only content (`icon`). */
  icon?: ReactNode;
  /** Layout only (width, alignment); a new look is a new variant here. */
  className?: string;
  children?: ReactNode;
};

type ButtonProps = Props &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Props> & {
    href?: undefined;
  };
type LinkProps = Props & { href: string };

export function buttonStyle(variant: Variant, className = "") {
  return `${BASE} ${VARIANTS[variant]} ${className}`.trim();
}

/** Renders a `<Link>` when given `href`, a `<button>` otherwise. */
export function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", icon, className = "", children } = props;
  const style = buttonStyle(variant, className);
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  if (props.href !== undefined)
    return (
      <Link href={props.href} className={style}>
        {content}
      </Link>
    );
  const {
    variant: _v,
    icon: _i,
    className: _c,
    children: _ch,
    type = "button",
    ...rest
  } = props;
  return (
    <button type={type} className={style} {...rest}>
      {content}
    </button>
  );
}
