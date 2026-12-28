import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function Input({ id, label, hint, className = "", ...props }: InputProps) {
  const inputId = id ?? props.name;
  const hintId = hint && inputId ? `${inputId}-hint` : undefined;

  return (
    <div className="field">
      <label className="field__label" htmlFor={inputId}>{label}</label>
      <input
        className={["field__input", className].filter(Boolean).join(" ")}
        id={inputId}
        aria-describedby={hintId}
        {...props}
      />
      {hint && <p className="field__hint" id={hintId}>{hint}</p>}
    </div>
  );
}
