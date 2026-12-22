import type { CSSProperties, ReactNode } from "react";

export function Reveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
  id,
}: {
  as?: "div" | "section" | "article" | "li" | "span" | "header" | "figure";
  delay?: number;
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  suppressHydrationWarning?: boolean;
}) {
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;
  return (
    <Tag
      data-reveal=""
      className={className}
      style={style}
      id={id}
      suppressHydrationWarning={true}
    >
      {children}
    </Tag>
  );
}
