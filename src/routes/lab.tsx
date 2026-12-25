import { useQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog.functions";
import { createFileRoute } from "@tanstack/react-router";
import { useLanguage } from "@/lib/language";
import { Express } from "@/studio/express";
export const Route = createFileRoute("/lab")({
  head: () => ({
    meta: [
      { title: "MUHAKI Express | محاكي · Digital Enterprise Lab · E20E.Tools" },
    ],
  }),
  component: Lab,
});
function Lab() {
  const { language } = useLanguage();
  const { data } = useQuery(catalogQueryOptions);
  return (
    <Express
      language={language}
      {...(data ? { catalog: data.products } : {})}
    />
  );
}
