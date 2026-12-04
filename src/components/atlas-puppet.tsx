import { Apple, BookOpen, Smartphone, Dumbbell } from "lucide-react";
import type { ArchyAnimation } from "@/lib/archy-mascot";
import archyPortrait from "@/assets/archy.webp";
import "./atlas-puppet.css";

const objects = {
  Eat: Apple,
  Read: BookOpen,
  Phone: Smartphone,
  Exercise: Dumbbell,
};
export function AtlasPuppet({ action }: { action: ArchyAnimation }) {
  const ObjectIcon = objects[action as keyof typeof objects];
  return (
    <span className="atlas-stage" aria-hidden="true">
      <img
        src={archyPortrait}
        className="atlas-portrait"
        alt=""
        draggable={false}
      />
      {ObjectIcon && (
        <span className="atlas-object">
          <ObjectIcon />
        </span>
      )}
    </span>
  );
}
export const atlasActions = [
  ["Wave", "لوّح لي", "Wave hello"],
  ["Think", "فكّر معي", "Think with me"],
  ["Sleep", "خذ قيلولة", "Take a nap"],
  ["Eat", "وقت التفاحة", "Snack time"],
  ["Exercise", "تمرّن", "Work out"],
  ["Read", "اقرأ كتابًا", "Read a book"],
  ["Laugh", "اضحك معي", "Laugh with me"],
  ["Hop", "اقفز", "Jump"],
  ["Phone", "ردّ على الجوال", "Take a call"],
] as const;
