import { createFileRoute } from "@tanstack/react-router";
import { useLanguage } from "@/lib/language";
import { StudyLab } from "@/studio/study";
export const Route = createFileRoute("/lab")({
  head: () => ({
    links: [{ rel: "manifest", href: "/muhaki.webmanifest" }],
    meta: [
      { title: "MUHAKI 7.0 | محاكي · Digital Enterprise Lab · E20E.Tools" },
    ],
  }),
  component: Lab,
});
function Lab() {
  const { language } = useLanguage();
  return <StudyLab language={language} />;
}
