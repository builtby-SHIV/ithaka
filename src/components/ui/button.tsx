import type { ComponentProps } from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 ease-out select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-ink-strong bg-ink text-white shadow-button-dark hover:bg-ink-hover",
        light: "border-line bg-canvas text-ink shadow-button-light hover:bg-white",
        outline: "border-line bg-white text-ink shadow-button-light hover:bg-canvas",
        ghost: "border-transparent bg-transparent text-ink-muted hover:bg-neutral-soft hover:text-ink",
        destructive: "border-transparent bg-transparent text-negative hover:bg-negative-soft",
        glass: "border-white/35 bg-white/15 text-white backdrop-blur-md hover:bg-white/25 focus-visible:outline-white",
        ghostOnDark:
          "border-transparent bg-transparent text-white/90 hover:bg-white/10 hover:text-white focus-visible:outline-white",
        link: "h-auto border-transparent px-0 text-ink-muted underline-offset-4 hover:text-ink hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-[0.8125rem]",
        default: "h-10 px-4 text-[0.9375rem]",
        lg: "h-11 px-5 text-[0.9375rem]",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Spinner className="size-3.5" />}
      {children}
    </button>
  );
}
