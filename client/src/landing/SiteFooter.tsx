/**
 * The footer of every public page behind the front page. There used to be twelve copies of it, each
 * with its own list of links; the links are now the front page's own (landing/content.ts), so a page
 * that is added or taken away changes in one place.
 */
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { FOOTER_COLUMNS, LEGAL_LINKS } from "./content";

export function SiteFooter({ logo, onBack }: { logo: ReactNode; onBack?: () => void }) {
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    // a new tab or window is the reader's choice; a plain click stays in the page
    if (!onBack || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onBack();
  };
  return (
    <footer className="wx-footer">
      <div className="wx-footer-top">
        <p className="wx-footer-tagline">Keep crews, materials, and schedules moving together.</p>
        <nav className="wx-footer-links" aria-label="Footer">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              {column.links.map((link) => (
                <a href={link.hash} key={link.hash}>
                  {link.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="wx-footer-word" aria-hidden="true">
        {"BuildFlow".split("").map((letter, index) => (
          <span key={index} style={{ "--i": index } as CSSProperties}>
            {letter}
          </span>
        ))}
      </div>

      <div className="wx-footer-legal">
        <div className="wx-footer-brand">
          {logo}
          <strong>BuildFlow</strong>
        </div>
        <div className="wx-footer-legal-links">
          <a href="/" onClick={goHome}>
            Back to home
          </a>
          {LEGAL_LINKS.map((link) => (
            <a href={link.hash} key={link.hash}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
