import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("rounded-[10px] px-3 py-2.5 text-[0.875rem] leading-normal", {
  variants: {
    variant: {
      info: "bg-accent-soft text-accent-ink",
      success: "bg-positive-soft text-positive-ink",
      warning: "bg-caution-soft text-caution",
      error: "bg-negative-soft text-negative-ink",
    },
  },
  defaultVariants: { variant: "info" },
});

export function Alert({ className, variant, ...props }: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div role={variant === "error" ? "alert" : "status"} className={cn(alertVariants({ variant }), className)} {...props} />;
}
