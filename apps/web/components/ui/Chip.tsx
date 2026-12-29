import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";

const BASE =
  "inline-flex min-h-10 items-center gap-gutter-sm rounded-base border px-gutter-md py-gutter-xs text-label-sm transition-colors ease-state";

type ActionProps = {
  variant: "action";
  className?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;
type InputProps = {
  variant: "input";
  className?: string;
  children: ReactNode;
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "className" | "children" | "type"
> & { type?: "radio" | "checkbox" };
type IconProps = {
  variant: "with-icon";
  icon: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * action: a button pill (`aria-current` marks the current one). input: a radio or checkbox
 * pill (the native input stays in the DOM, visually hidden). with-icon: a static pill with a
 * leading icon or color dot.
 */
export function Chip(props: ActionProps | InputProps | IconProps) {
  const extra = props.className ?? "";
  if (props.variant === "action") {
    const { variant, className, children, type = "button", ...rest } = props;
    return (
      <button
        type={type}
        className={`${BASE} border-outline bg-surface-container-lowest text-on-surface hover:border-primary aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-on-primary ${extra}`.trim()}
        {...rest}
      >
        {children}
      </button>
    );
  }
  if (props.variant === "input") {
    const { variant, className, children, type = "radio", ...rest } = props;
    return (
      <label
        className={`${BASE} relative min-h-11 cursor-pointer border-outline bg-surface-container-lowest text-body-md normal-case hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${extra}`.trim()}
      >
        <input
          type={type}
          className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
          {...rest}
        />
        {children}
      </label>
    );
  }
  return (
    <span
      className={`${BASE} border-outline-variant bg-surface-container-low text-on-surface ${extra}`.trim()}
    >
      {props.icon}
      {props.children}
    </span>
  );
}
