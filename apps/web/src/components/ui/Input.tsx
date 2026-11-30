
import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({
  label,
  error,
  id,
  className = "",
  ...props
}: InputProps) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>

      <input
        {...props}
        id={inputId}
        className={[
          "w-full min-h-11 px-4 py-3 bg-transparent",
          "border border-border rounded-brand",
          "focus:border-shu",
          error ? "border-shu" : "",
          className
        ].join(" ")}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
      />

      {error && (
        <span id={`${inputId}-error`} className="text-xs text-shu">
          {error}
        </span>
      )}
    </div>
  );
}
