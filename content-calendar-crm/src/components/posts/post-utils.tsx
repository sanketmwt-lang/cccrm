import {
  Instagram, Twitter, Linkedin, Youtube, Globe,
  Mail, Facebook, Video, Hash,
} from "lucide-react";
import type { ContentPlatform, ContentStatus, ContentType } from "@/types/database";

// ── Platform config ───────────────────────────────────────────────────────────

export const PLATFORM_CONFIG: Record<ContentPlatform, {
  label: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
  dot: string;
}> = {
  instagram:  { label: "Instagram",  icon: <Instagram className="h-3.5 w-3.5" />,  color: "text-pink-500",   bg: "bg-pink-500/10 border-pink-500/20",   dot: "bg-pink-500" },
  twitter:    { label: "Twitter/X",  icon: <Twitter className="h-3.5 w-3.5" />,    color: "text-sky-500",    bg: "bg-sky-500/10 border-sky-500/20",     dot: "bg-sky-500" },
  linkedin:   { label: "LinkedIn",   icon: <Linkedin className="h-3.5 w-3.5" />,   color: "text-blue-600",   bg: "bg-blue-500/10 border-blue-500/20",   dot: "bg-blue-500" },
  facebook:   { label: "Facebook",   icon: <Facebook className="h-3.5 w-3.5" />,   color: "text-indigo-500", bg: "bg-indigo-500/10 border-indigo-500/20", dot: "bg-indigo-500" },
  tiktok:     { label: "TikTok",     icon: <Hash className="h-3.5 w-3.5" />,       color: "text-slate-500",  bg: "bg-slate-500/10 border-slate-500/20", dot: "bg-slate-500" },
  youtube:    { label: "YouTube",    icon: <Youtube className="h-3.5 w-3.5" />,    color: "text-red-500",    bg: "bg-red-500/10 border-red-500/20",     dot: "bg-red-500" },
  blog:       { label: "Blog",       icon: <Globe className="h-3.5 w-3.5" />,      color: "text-amber-500",  bg: "bg-amber-500/10 border-amber-500/20", dot: "bg-amber-500" },
  newsletter: { label: "Newsletter", icon: <Mail className="h-3.5 w-3.5" />,       color: "text-violet-500", bg: "bg-violet-500/10 border-violet-500/20", dot: "bg-violet-500" },
};

// ── Status config ─────────────────────────────────────────────────────────────

export const STATUS_CONFIG: Record<ContentStatus, {
  label: string;
  className: string;
  dotColor: string;
}> = {
  draft:     { label: "Draft",     className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",             dotColor: "bg-slate-400" },
  scheduled: { label: "Scheduled", className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800",                 dotColor: "bg-blue-500" },
  published: { label: "Published", className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800", dotColor: "bg-emerald-500" },
  archived:  { label: "Archived",  className: "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/50 dark:text-orange-400 dark:border-orange-800",     dotColor: "bg-orange-400" },
};

// ── Content types ─────────────────────────────────────────────────────────────

export const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "post",    label: "Post" },
  { value: "story",   label: "Story" },
  { value: "reel",    label: "Reel / Short" },
  { value: "article", label: "Article" },
  { value: "video",   label: "Video" },
  { value: "email",   label: "Email" },
];

// ── Kanban columns ────────────────────────────────────────────────────────────

export const KANBAN_COLUMNS: { status: ContentStatus; label: string; emptyText: string }[] = [
  { status: "draft",     label: "Draft",     emptyText: "No drafts" },
  { status: "scheduled", label: "Scheduled", emptyText: "Nothing scheduled" },
  { status: "published", label: "Published", emptyText: "Nothing published" },
  { status: "archived",  label: "Archived",  emptyText: "Nothing archived" },
];

// ── Blank form ────────────────────────────────────────────────────────────────

export const BLANK_POST_FORM = {
  title: "",
  body: "",
  caption: "",
  platform: "instagram" as ContentPlatform,
  content_type: "post" as ContentType,
  status: "draft" as ContentStatus,
  client_id: "",
  scheduled_at: "",
  tags: "",
  notes: "",
  hashtags: "",
};

export type PostForm = typeof BLANK_POST_FORM;

// ── Small reusable badge ──────────────────────────────────────────────────────

export function PlatformChip({ platform }: { platform: ContentPlatform }) {
  const cfg = PLATFORM_CONFIG[platform] ?? PLATFORM_CONFIG.blog;
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium border ${cfg.bg} ${cfg.color}`}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function StatusChip({ status }: { status: ContentStatus }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${cfg.className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotColor}`} />
      {cfg.label}
    </span>
  );
}
