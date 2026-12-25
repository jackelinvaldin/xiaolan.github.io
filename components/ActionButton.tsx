import Link from "next/link";
import type { AnchorHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

type ActionButtonProps = PropsWithChildren<
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    variant?: "primary" | "ghost";
  }
>;

export function ActionButton({ href, children, className, variant = "primary", ...props }: ActionButtonProps) {
  return (
    <Link href={href} className={cn("btn", variant === "primary" ? "btn-primary" : "btn-ghost", className)} {...props}>
      {children}
    </Link>
  );
}
