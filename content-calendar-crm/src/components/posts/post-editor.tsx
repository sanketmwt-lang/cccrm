"use client";

import { useState } from "react";
import { Loader2, Calendar, Tag, FileText, AlignLeft, Hash, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
  SheetDescription, SheetFooter,
} from "@/components/ui/sheet";
import {
  BLANK_POST_FORM, PLATFORM_CONFIG, STATUS_CONFIG, CONTENT_TYPES,
  type PostForm,
} from "./post-utils";
import type { ContentPlatform, ContentStatus, ContentType, ContentPost } from "@/types/database";

interface PostEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPost: ContentPost | null;
  clients: { id: string; name: string; color: string }[];
  onSave: (form: PostForm) => Promise<void>;
  saving: boolean;
  error: string | null;
}

export function PostEditor({
  open, onOpenChange, editingPost, clients, onSave, saving, error,
}: PostEditorProps) {
  const [form, setForm] = useState<PostForm>(() =>
    editingPost
      ? {
          title:        editingPost.title,
          body:         editingPost.body ?? "",
          caption:      (editingPost as any).caption ?? "",
          platform:     editingPost.platform,
          content_type: editingPost.content_type,
          status:       editingPost.status,
          client_id:    editingPost.client_id ?? "",
          scheduled_at: editingPost.scheduled_at
            ? editingPost.scheduled_at.slice(0, 16)
            : "",
          tags:         (editingPost.tags ?? []).join(", "),
          notes:        editingPost.notes ?? "",
          hashtags:     ((editingPost as any).hashtags ?? []).join(" "),
        }
      : { ...BLANK_POST_FORM }
  );

  // Reset form when editingPost changes
  const effectiveForm = editingPost && form.title === BLANK_POST_FORM.title && !form.title
    ? {
        title:        editingPost.title,
        body:         editingPost.body ?? "",
        caption:      (editingPost as any).caption ?? "",
        platform:     editingPost.platform,
        content_type: editingPost.content_type,
        status:       editingPost.status,
        client_id:    editingPost.client_id ?? "",
        scheduled_at: editingPost.scheduled_at?.slice(0, 16) ?? "",
        tags:         (editingPost.tags ?? []).join(", "),
        notes:        editingPost.notes ?? "",
        hashtags:     ((editingPost as any).hashtags ?? []).join(" "),
      }
    : form;

  const set = (key: keyof PostForm, value: string) =>
    setForm(f => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(form);
  };

  const platformCfg = PLATFORM_CONFIG[form.platform];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col p-0 w-full sm:max-w-2xl">
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5 mb-1">
            <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${platformCfg?.bg ?? ""}`}>
              <span className={platformCfg?.color ?? ""}>{platformCfg?.icon}</span>
            </span>
            <SheetTitle className="text-lg">
              {editingPost ? "Edit post" : "New post"}
            </SheetTitle>
          </div>
          <SheetDescription>
            {editingPost
              ? `Editing "${editingPost.title}"`
              : "Fill in the details to create a new content post."}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">
            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/30 px-4 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* ── Core ── */}
            <section className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="pe-title" className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="pe-title"
                  value={form.title}
                  onChange={e => set("title", e.target.value)}
                  placeholder="Post title or working title…"
                  required
                  className="font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pe-platform">Platform <span className="text-destructive">*</span></Label>
                  <Select value={form.platform} onValueChange={v => set("platform", v as ContentPlatform)}>
                    <SelectTrigger id="pe-platform">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PLATFORM_CONFIG).map(([value, cfg]) => (
                        <SelectItem key={value} value={value}>
                          <span className="flex items-center gap-2">
                            <span className={cfg.color}>{cfg.icon}</span>
                            {cfg.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pe-type">Content type</Label>
                  <Select value={form.content_type} onValueChange={v => set("content_type", v as ContentType)}>
                    <SelectTrigger id="pe-type"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CONTENT_TYPES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pe-status">Status</Label>
                  <Select value={form.status} onValueChange={v => set("status", v as ContentStatus)}>
                    <SelectTrigger id="pe-status"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_CONFIG).map(([value, cfg]) => (
                        <SelectItem key={value} value={value}>
                          <span className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${cfg.dotColor}`} />
                            {cfg.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pe-client">Client</Label>
                  <Select value={form.client_id || "none"} onValueChange={v => set("client_id", v === "none" ? "" : v)}>
                    <SelectTrigger id="pe-client"><SelectValue placeholder="No client" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No client</SelectItem>
                      {clients.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                            {c.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <Separator />

            {/* ── Schedule ── */}
            <section className="space-y-1.5">
              <Label htmlFor="pe-scheduled" className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Schedule date &amp; time
              </Label>
              <Input
                id="pe-scheduled"
                type="datetime-local"
                value={form.scheduled_at}
                onChange={e => set("scheduled_at", e.target.value)}
                className="w-full"
              />
            </section>

            <Separator />

            {/* ── Content ── */}
            <section className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="pe-caption" className="flex items-center gap-1.5">
                  <AlignLeft className="h-3.5 w-3.5 text-muted-foreground" />
                  Caption / short copy
                </Label>
                <Textarea
                  id="pe-caption"
                  value={form.caption}
                  onChange={e => set("caption", e.target.value)}
                  placeholder="The caption or hook that appears with the post…"
                  rows={3}
                  className="resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pe-body" className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  Full body / article content
                </Label>
                <Textarea
                  id="pe-body"
                  value={form.body}
                  onChange={e => set("body", e.target.value)}
                  placeholder="Full content, article text, or script…"
                  rows={6}
                  className="resize-none font-mono text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pe-hashtags" className="flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                  Hashtags
                </Label>
                <Input
                  id="pe-hashtags"
                  value={form.hashtags}
                  onChange={e => set("hashtags", e.target.value)}
                  placeholder="#contentmarketing #socialmedia #marketing"
                />
              </div>
            </section>

            <Separator />

            {/* ── Meta ── */}
            <section className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="pe-tags" className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Tags <span className="text-muted-foreground text-xs">(comma-separated)</span>
                </Label>
                <Input
                  id="pe-tags"
                  value={form.tags}
                  onChange={e => set("tags", e.target.value)}
                  placeholder="campaign-q1, product-launch, evergreen"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pe-notes" className="flex items-center gap-1.5">
                  <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
                  Internal notes
                </Label>
                <Textarea
                  id="pe-notes"
                  value={form.notes}
                  onChange={e => set("notes", e.target.value)}
                  placeholder="Notes for your team — won't be published…"
                  rows={3}
                  className="resize-none"
                />
              </div>
            </section>
          </div>

          <SheetFooter className="px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : editingPost ? "Save changes" : "Create post"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
