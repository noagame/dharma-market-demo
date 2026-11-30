
import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  fullWidth?: boolean;
};

export function Button({
  children,
  variant = "primary",
  fullWidth = false,
  className = "",
  ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-sumi text-washi hover:bg-shu",
    secondary: "bg-stone text-sumi hover:bg-[#c7bfb2]",
    outline: "border border-sumi text-sumi hover:bg-sumi hover:text-washi",
    ghost: "text-sumi hover:bg-stone/50"
  };

  return (
    <button
      className={[
        "min-h-11 px-6 py-3 text-sm font-medium",
        "transition-colors duration-300",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        fullWidth ? "w-full" : "",
        className
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
