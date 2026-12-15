import type { ReactNode } from "react";
import "./company-pages.css";

export function CompanyHero({
  title,
  description,
  children,
  visual,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  visual?: ReactNode;
}) {
  return (
    <header className="company-hero" data-visual={visual ? "" : undefined}>
      <div className="company-hero-copy">
        <h1>{title}</h1>
        <p>{description}</p>
        {children && <div className="company-actions">{children}</div>}
      </div>
      {visual && <div className="company-hero-visual">{visual}</div>}
    </header>
  );
}
