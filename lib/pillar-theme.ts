import type { CoursePillar } from "@/types/database";
import { BookOpen, Code2, FileSpreadsheet, Sparkles } from "lucide-react";

export interface PillarThemeConfig {
  icon: typeof BookOpen;
  shortLabel: string;
  badgeClass: string;
  iconBoxClass: string;
  topBarClass: string;
  bannerBgClass: string;
  activeTabClass: string;
  borderHoverClass: string;
}

export const PILLAR_THEME: Record<CoursePillar, PillarThemeConfig> = {
  sgk_kntt: {
    icon: BookOpen,
    shortLabel: "SGK KNTT",
    badgeClass: "border-pillar-sgk/25 bg-pillar-sgk/10 text-pillar-sgk-text",
    iconBoxClass: "border-pillar-sgk/25 bg-pillar-sgk/12 text-pillar-sgk-text",
    topBarClass: "bg-pillar-sgk",
    bannerBgClass: "bg-pillar-sgk/8 border-b border-pillar-sgk/15",
    activeTabClass: "border-pillar-sgk bg-pillar-sgk text-white dark:text-slate-950",
    borderHoverClass: "hover:border-pillar-sgk/45",
  },
  python: {
    icon: Code2,
    shortLabel: "Python",
    badgeClass: "border-pillar-python/25 bg-pillar-python/10 text-pillar-python-text",
    iconBoxClass: "border-pillar-python/25 bg-pillar-python/12 text-pillar-python-text",
    topBarClass: "bg-pillar-python",
    bannerBgClass: "bg-pillar-python/8 border-b border-pillar-python/15",
    activeTabClass: "border-pillar-python bg-pillar-python text-white dark:text-slate-950",
    borderHoverClass: "hover:border-pillar-python/45",
  },
  ai_for_students: {
    icon: Sparkles,
    shortLabel: "AI Học sinh",
    badgeClass: "border-pillar-ai/30 bg-pillar-ai/12 text-pillar-ai-text",
    iconBoxClass: "border-pillar-ai/30 bg-pillar-ai/14 text-pillar-ai-text",
    topBarClass: "bg-pillar-ai",
    bannerBgClass: "bg-pillar-ai/10 border-b border-pillar-ai/18",
    activeTabClass: "border-pillar-ai bg-pillar-ai text-white dark:text-slate-950",
    borderHoverClass: "hover:border-pillar-ai/45",
  },
  office_skills: {
    icon: FileSpreadsheet,
    shortLabel: "Tin văn phòng",
    badgeClass: "border-pillar-office/25 bg-pillar-office/10 text-pillar-office-text",
    iconBoxClass: "border-pillar-office/25 bg-pillar-office/12 text-pillar-office-text",
    topBarClass: "bg-pillar-office",
    bannerBgClass: "bg-pillar-office/8 border-b border-pillar-office/15",
    activeTabClass: "border-pillar-office bg-pillar-office text-white dark:text-slate-950",
    borderHoverClass: "hover:border-pillar-office/45",
  },
};

export function getPillarTheme(pillar: CoursePillar | string | undefined | null): PillarThemeConfig {
  if (pillar && pillar in PILLAR_THEME) {
    return PILLAR_THEME[pillar as CoursePillar];
  }
  return PILLAR_THEME.sgk_kntt;
}
