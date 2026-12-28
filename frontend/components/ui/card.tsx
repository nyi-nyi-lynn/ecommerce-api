import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  padding?: "sm" | "md" | "lg";
};

export function Card({ children, className = "", padding = "md", ...props }: CardProps) {
  return (
    <article className={["ui-card", `ui-card--${padding}`, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </article>
  );
}
