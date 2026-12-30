export const siteConfig = {
  name: "N-learning",
  tagline: "Kho học liệu tự học Tin học THCS (Lớp 6–9)",
  description:
    "Nền tảng học liệu tự học môn Tin học THCS lớp 6–9: bám sát SGK Kết nối tri thức, lập trình Python, AI cho học sinh và Tin học văn phòng (Word, Excel, PowerPoint).",
  version: "2.0.0",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  author: {
    name: "DataDropX",
    url: "https://datadropx.net",
    email: "hello@datadropx.net",
  },
  developer: {
    name: "DataDropX",
    url: "https://datadropx.net",
  },
  distributor: {
    name: "ThemeWagon",
    url: "https://themewagon.com",
  },
} as const;
