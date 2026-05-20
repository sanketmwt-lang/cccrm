"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutGrid, Calendar, List, Plus, Search, X,
  Filter, Trash2, Loader2, MoreHorizontal, Pencil,
  ArrowUpDown, ArrowUp, ArrowDown,
} from "lucide-react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PostEditor } from "./post-editor";
import { KanbanBoard } from "./kanban-board";
import { PostsCalendarView } from "./posts-calendar";
import {
  PLATFORM_CONFIG, STATUS_CONFIG, BLANK_POST_FORM,
  PlatformChip, StatusChip, type PostForm,
} from "./post-utils";
import type { ContentPost, ContentStatus, ContentPlatform } from "@/types/database";
import { cn } from "@/lib/utils";

type PostWithClient = ContentPost & { clients?: { name: string; color: string } | null };
type ViewMode = "list" | "kanban" | "calendar";
type SortField = "title" | "platform" | "status" | "scheduled_at" | "created_at";
type SortDir = "asc" | "desc";

interface PostsModuleProps {
  posts: PostWithClient[];
  clients: { id: string; name: string; color: string }[];
  userId: string;
}

export function PostsModule({ posts: initialPosts, clients, userId }: PostsModuleProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // ── Data ─────────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState<PostWithClient[]>(initialPosts);

  // ── UI state ──────────────────────────────────────────────────────────────
  const [view, setView] = useState<ViewMode>("list");
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ContentStatus | "all">("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // ── Editor ────────────────────────────────────────────────────────────────
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostWithClient | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<ContentStatus>("draft");
  const [defaultDate, setDefaultDate] = useState<Date | undefined>();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // ── Delete ────────────────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<PostWithClient | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Derived ───────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...posts];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        (p.body ?? "").toLowerCase().includes(q) ||
        (p.clients?.name ?? "").toLowerCase().includes(q)
      );
    }
    if (platformFilter !== "all") list = list.filter(p => p.platform === platformFilter);
    if (statusFilter !== "all") list = list.filter(p => p.status === statusFilter);

    list.sort((a, b) => {
      let av: string = "", bv: string = "";
      if (sortField === "title")        { av = a.title; bv = b.title; }
      if (sortField === "platform")     { av = a.platform; bv = b.platform; }
      if (sortField === "status")       { av = a.status; bv = b.status; }
      if (sortField === "scheduled_at") { av = a.scheduled_at ?? ""; bv = b.scheduled_at ?? ""; }
      if (sortField === "created_at")   { av = a.created_at; bv = b.created_at; }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [posts, search, platformFilter, statusFilter, sortField, sortDir]);

  const stats = useMemo(() => ({
    total:     posts.length,
    draft:     posts.filter(p => p.status === "draft").length,
    scheduled: posts.filter(p => p.status === "scheduled").length,
    published: posts.filter(p => p.status === "published").length,
  }), [posts]);

  // ── Open editor ───────────────────────────────────────────────────────────
  function openNewPost(status: ContentStatus = "draft", date?: Date) {
    setEditingPost(null);
    setDefaultStatus(status);
    setDefaultDate(date);
    setSaveError(null);
    setEditorOpen(true);
  }

  function openEdit(post: PostWithClient) {
    setEditingPost(post);
    setSaveError(null);
    setEditorOpen(true);
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  async function handleSave(form: PostForm) {
    if (!form.title.trim()) { setSaveError("Title is required."); return; }
    setSaving(true);
    setSaveError(null);

    const supabase = createClient();
    const payload: any = {
      title:        form.title.trim(),
      body:         form.body || null,
      caption:      form.caption || null,
      platform:     form.platform,
      content_type: form.content_type,
      status:       form.status,
      client_id:    form.client_id || null,
      scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
      tags:         form.tags ? form.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
      hashtags:     form.hashtags ? form.hashtags.split(/\s+/).filter(Boolean) : [],
      notes:        form.notes || null,
    };

    if (editingPost) {
      const { error } = await supabase.from("content_posts").update(payload).eq("id", editingPost.id);
      if (error) { setSaveError(error.message); setSaving(false); return; }
      // Update client reference locally
      const clientData = payload.client_id
        ? clients.find(c => c.id === payload.client_id) ?? null
        : null;
      setPosts(prev => prev.map(p =>
        p.id === editingPost.id
          ? { ...p, ...payload, clients: clientData ? { name: clientData.name, color: clientData.color } : null }
          : p
      ));
    } else {
      const { data, error } = await supabase
        .from("content_posts")
        .insert({ ...payload, user_id: userId })
        .select("*, clients(name, color)")
        .single();
      if (error) { setSaveError(error.message); setSaving(false); return; }
      if (data) setPosts(prev => [data as PostWithClient, ...prev]);
    }

    setSaving(false);
    setEditorOpen(false);
    startTransition(() => router.refresh());
  }

  // ── Status change (kanban drag) ───────────────────────────────────────────
  async function handleStatusChange(post: PostWithClient, newStatus: ContentStatus) {
    const supabase = createClient();
    await supabase.from("content_posts").update({ status: newStatus }).eq("id", post.id);
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, status: newStatus } : p));
    startTransition(() => router.refresh());
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const supabase = createClient();
    await supabase.from("content_posts").delete().eq("id", deleteTarget.id);
    setPosts(prev => prev.filter(p => p.id !== deleteTarget.id));
    setDeleting(false);
    setDeleteTarget(null);
    startTransition(() => router.refresh());
  }

  // ── Sort toggle ───────────────────────────────────────────────────────────
  function handleSort(field: SortField) {
    if (field === sortField) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("asc"); }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (field !== sortField) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    return sortDir === "asc"
      ? <ArrowUp className="h-3.5 w-3.5 text-primary" />
      : <ArrowDown className="h-3.5 w-3.5 text-primary" />;
  }

  // ── Stat pills ────────────────────────────────────────────────────────────
  const statPills = [
    { label: "All",       value: stats.total,     filter: "all"      },
    { label: "Drafts",    value: stats.draft,     filter: "draft"    },
    { label: "Scheduled", value: stats.scheduled, filter: "scheduled"},
    { label: "Published", value: stats.published, filter: "published"},
  ] as const;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Toolbar ── */}
      <div className="space-y-3">
        {/* Top row: stats + view toggle + new button */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Status pills */}
          <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
            {statPills.map(({ label, value, filter }) => (
              <button
                key={label}
                onClick={() => setStatusFilter(filter)}
                className={cn(
                  "px-3 py-1 rounded-md text-sm font-medium transition-all",
                  statusFilter === filter
                    ? "bg-background shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                <span className={cn(
                  "ml-1.5 text-xs px-1.5 py-0.5 rounded-full",
                  statusFilter === filter ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                )}>
                  {value}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* View toggle */}
            <div className="flex items-center gap-0.5 bg-muted rounded-lg p-0.5">
              {([
                { mode: "list" as ViewMode, icon: List, title: "List view" },
                { mode: "kanban" as ViewMode, icon: LayoutGrid, title: "Kanban board" },
                { mode: "calendar" as ViewMode, icon: Calendar, title: "Calendar view" },
              ]).map(({ mode, icon: Icon, title }) => (
                <button
                  key={mode}
                  onClick={() => setView(mode)}
                  title={title}
                  className={cn(
                    "p-2 rounded-md transition-colors",
                    view === mode
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>

            <Button onClick={() => openNewPost()} size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" />
              New post
            </Button>
          </div>
        </div>

        {/* Filter row (hidden in calendar view) */}
        {view !== "calendar" && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search posts…"
                className="pl-9 pr-8 h-9"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Select value={platformFilter} onValueChange={v => setPlatformFilter(v as ContentPlatform | "all")}>
              <SelectTrigger className="w-40 h-9 text-sm">
                <SelectValue placeholder="All platforms" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All platforms</SelectItem>
                {Object.entries(PLATFORM_CONFIG).map(([v, cfg]) => (
                  <SelectItem key={v} value={v}>
                    <span className="flex items-center gap-2">
                      <span className={cfg.color}>{cfg.icon}</span>
                      {cfg.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(search || platformFilter !== "all" || statusFilter !== "all") && (
              <button
                onClick={() => { setSearch(""); setPlatformFilter("all"); setStatusFilter("all"); }}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            )}

            <span className="text-xs text-muted-foreground ml-auto">
              {filtered.length} of {posts.length} post{posts.length !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {/* ── Views ── */}

      {/* LIST VIEW */}
      {view === "list" && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                <List className="h-6 w-6 text-muted-foreground" />
              </div>
              {posts.length === 0 ? (
                <>
                  <p className="font-semibold mb-1">No posts yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Create your first content post to get started.</p>
                  <Button onClick={() => openNewPost()} size="sm"><Plus className="h-4 w-4" />Create post</Button>
                </>
              ) : (
                <>
                  <p className="font-semibold mb-1">No results</p>
                  <p className="text-sm text-muted-foreground">Try adjusting your search or filters.</p>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                      <button onClick={() => handleSort("title")} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                        Post <SortIcon field="title" />
                      </button>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground w-32 hidden sm:table-cell">
                      <button onClick={() => handleSort("platform")} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                        Platform <SortIcon field="platform" />
                      </button>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground w-28">
                      <button onClick={() => handleSort("status")} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                        Status <SortIcon field="status" />
                      </button>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground w-36 hidden md:table-cell">
                      Client
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground w-36 hidden lg:table-cell">
                      <button onClick={() => handleSort("scheduled_at")} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                        Scheduled <SortIcon field="scheduled_at" />
                      </button>
                    </th>
                    <th className="w-10 px-3 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map(post => (
                    <tr
                      key={post.id}
                      className="group hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => openEdit(post)}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "w-1 self-stretch rounded-full shrink-0 mt-0.5",
                            STATUS_CONFIG[post.status]?.dotColor ?? "bg-slate-300"
                          )} />
                          <div className="min-w-0">
                            <p className="font-medium truncate leading-tight max-w-[300px]">{post.title}</p>
                            {post.body && (
                              <p className="text-xs text-muted-foreground truncate max-w-[300px] mt-0.5">
                                {post.body}
                              </p>
                            )}
                            {(post.tags ?? []).length > 0 && (
                              <div className="flex gap-1 mt-1">
                                {(post.tags ?? []).slice(0, 3).map(tag => (
                                  <span key={tag} className="text-[10px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 hidden sm:table-cell">
                        <PlatformChip platform={post.platform} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusChip status={post.status} />
                      </td>
                      <td className="px-4 py-3.5 hidden md:table-cell">
                        {post.clients ? (
                          <span className="flex items-center gap-1.5 text-sm">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: post.clients.color }} />
                            <span className="truncate max-w-[120px]">{post.clients.name}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 hidden lg:table-cell text-sm text-muted-foreground">
                        {post.scheduled_at
                          ? format(new Date(post.scheduled_at), "MMM d, h:mm a")
                          : <span className="text-muted-foreground/40">—</span>
                        }
                      </td>
                      <td className="px-2 py-3.5" onClick={e => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => openEdit(post)}>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleteTarget(post)}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Table footer */}
              <div className="px-4 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
                {filtered.length} post{filtered.length !== 1 ? "s" : ""}
                {filtered.length !== posts.length && ` (filtered from ${posts.length})`}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KANBAN VIEW */}
      {view === "kanban" && (
        <KanbanBoard
          posts={filtered}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
          onStatusChange={handleStatusChange}
          onNewPost={openNewPost}
        />
      )}

      {/* CALENDAR VIEW */}
      {view === "calendar" && (
        <PostsCalendarView
          posts={posts}
          onEdit={openEdit}
          onNewPost={(date) => openNewPost("scheduled", date)}
        />
      )}

      {/* ── Post Editor Sheet ── */}
      <PostEditor
        key={editingPost?.id ?? "new"}
        open={editorOpen}
        onOpenChange={open => {
          setEditorOpen(open);
          if (!open) setEditingPost(null);
        }}
        editingPost={editingPost}
        clients={clients}
        onSave={handleSave}
        saving={saving}
        error={saveError}
      />

      {/* ── Delete dialog ── */}
      <Dialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete post?</DialogTitle>
            <DialogDescription>
              <strong>"{deleteTarget?.title}"</strong> will be permanently deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
