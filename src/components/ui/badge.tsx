import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.75rem] font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral: "bg-neutral-soft text-ink-muted",
        positive: "bg-positive-soft text-positive-ink",
        caution: "bg-caution-soft text-caution",
        negative: "bg-negative-soft text-negative-ink",
        accent: "bg-accent-soft text-accent-ink",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export function Badge({ className, variant, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
