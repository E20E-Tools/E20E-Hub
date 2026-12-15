import { Fragment } from "react";
import { Heart } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog.functions";
import { pick } from "@/lib/language-core";
import { useLanguage } from "@/lib/language";
import { linkedFooterParts, type FooterLink } from "@/lib/footer-links";

export function FooterContent({
  text,
  links,
}: {
  text: string;
  links: FooterLink[];
}) {
  return (
    <div className="site-footer-bottom">
      {text.split(/\r?\n/).map((line, index) =>
        line.trim() ? (
          <p dir="auto" key={index}>
            {linkedFooterParts(line, links).map((part, i) => {
              const content = part.text.split("♥").map((piece, j) => (
                <Fragment key={j}>
                  {j > 0 && (
                    <Heart className="footer-heart" aria-label="♥" role="img" />
                  )}
                  {piece}
                </Fragment>
              ));
              return part.url ? (
                <a
                  key={i}
                  href={part.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {content}
                </a>
              ) : (
                <Fragment key={i}>{content}</Fragment>
              );
            })}
          </p>
        ) : null,
      )}
    </div>
  );
}

export function SiteFooter() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const { language } = useLanguage();
  const { footerText, footerTextEn, footerLinks } = data.settings;
  const text = pick(language, footerText, footerTextEn);
  if (!text) return null;
  return (
    <footer className="site-footer">
      <FooterContent text={text} links={footerLinks ?? []} />
    </footer>
  );
}
