
import type { HTMLAttributes } from "react";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "new" | "limited" | "founder";
};

export function Badge({
  children,
  variant = "default",
  className = "",
  ...props
}: BadgeProps) {
  const styles = {
    default: "bg-stone text-sumi",
    new: "bg-indigo text-white",
    limited: "bg-shu text-white",
    founder: "bg-sumi text-washi"
  };

  return (
    <span
      {...props}
      className={[
        "inline-flex px-3 py-1 text-[10px] uppercase tracking-widest",
        styles[variant],
        className
      ].join(" ")}
    >
      {children}
    </span>
  );
}
