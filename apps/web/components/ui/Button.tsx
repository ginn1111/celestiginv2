import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-gutter-sm rounded-base border text-body-md font-semibold transition-colors ease-state disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS = {
  primary:
    "border-primary bg-primary px-gutter-lg py-gutter-sm text-on-primary hover:bg-primary-container hover:text-on-primary-container",
  "with-icon":
    "border-primary bg-primary px-gutter-lg py-gutter-sm text-on-primary hover:bg-primary-container hover:text-on-primary-container",
  secondary:
    "border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-sm text-primary hover:bg-surface-container",
  icon: "w-11 border-outline-variant bg-surface-container-lowest text-primary hover:bg-surface-container",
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
