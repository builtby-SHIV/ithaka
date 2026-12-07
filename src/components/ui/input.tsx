import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const fieldStyles =
  "w-full min-w-0 rounded-[10px] border border-line bg-white px-3 text-base text-ink shadow-button-light transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-ink-faint focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-negative aria-invalid:ring-negative/20 sm:text-[0.9375rem]";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        fieldStyles,
        "h-10",
        type === "file" &&
          "h-auto cursor-pointer py-2 file:me-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-neutral-soft file:px-2.5 file:py-1 file:text-[0.8125rem] file:font-medium file:text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldStyles, "min-h-20 py-2.5 leading-relaxed", className)} {...props} />;
}

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        fieldStyles,
        "h-10 cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><path d=%22M4 6l4 4 4-4%22 fill=%22none%22 stroke=%22%23666%22 stroke-width=%221.5%22 stroke-linecap=%22round%22/></svg>')] bg-[length:16px] bg-[position:right_0.75rem_center] bg-no-repeat pe-9",
        className,
      )}
      {...props}
    />
  );
}
