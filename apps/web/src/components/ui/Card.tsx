
import type { HTMLAttributes } from "react";

export function Card({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={[
        "bg-white border border-border rounded-brand overflow-hidden",
        className
      ].join(" ")}
    >
      {children}
    </div>
  );
}
