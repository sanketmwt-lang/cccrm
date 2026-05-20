"use client";

import { useState } from "react";
import { format } from "date-fns";
import { MoreHorizontal, Pencil, Trash2, Plus, Calendar, User2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  KANBAN_COLUMNS, PLATFORM_CONFIG, STATUS_CONFIG, PlatformChip, StatusChip,
} from "./post-utils";
import type { ContentPost, ContentStatus } from "@/types/database";
import { cn } from "@/lib/utils";

type PostWithClient = ContentPost & { clients?: { name: string; color: string } | null };

interface KanbanBoardProps {
  posts: PostWithClient[];
  onEdit: (post: PostWithClient) => void;
  onDelete: (post: PostWithClient) => void;
  onStatusChange: (post: PostWithClient, newStatus: ContentStatus) => Promise<void>;
  onNewPost: (status: ContentStatus) => void;
}

function KanbanCard({
  post,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  post: PostWithClient;
  onEdit: (p: PostWithClient) => void;
  onDelete: (p: PostWithClient) => void;
  onStatusChange: (p: PostWithClient, s: ContentStatus) => Promise<void>;
}) {
  const platformCfg = PLATFORM_CONFIG[post.platform];
  const [moving, setMoving] = useState(false);

  const otherStatuses = (["draft", "scheduled", "published", "archived"] as ContentStatus[])
    .filter(s => s !== post.status);

  const handleMove = async (status: ContentStatus) => {
    setMoving(true);
    await onStatusChange(post, status);
    setMoving(false);
  };

  return (
    <div
      className={cn(
        "group bg-card border border-border/60 rounded-xl p-3.5 space-y-2.5 shadow-sm",
        "hover:border-border hover:shadow-md transition-all duration-150 cursor-pointer",
        moving && "opacity-50 pointer-events-none"
      )}
      onClick={() => onEdit(post)}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <PlatformChip platform={post.platform} />
          {post.clients && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium border"
              style={{
                backgroundColor: post.clients.color + "18",
                borderColor: post.clients.color + "40",
                color: post.clients.color,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: post.clients.color }} />
              {post.clients.name}
            </span>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity -mr-1 -mt-0.5"
              onClick={e => e.stopPropagation()}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44" onClick={e => e.stopPropagation()}>
            <DropdownMenuItem onClick={() => onEdit(post)}>
              <Pencil className="h-3.5 w-3.5" /> Edit post
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {otherStatuses.map(s => (
              <DropdownMenuItem key={s} onClick={() => handleMove(s)}>
                <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dotColor}`} />
                Move to {STATUS_CONFIG[s].label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => onDelete(post)}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Title */}
      <p className="text-sm font-medium leading-snug line-clamp-2">{post.title}</p>

      {/* Body preview */}
      {post.body && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {post.body}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          {post.scheduled_at && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {format(new Date(post.scheduled_at), "MMM d")}
            </span>
          )}
          {(post.tags ?? []).length > 0 && (
            <span className="flex items-center gap-1">
              {(post.tags ?? []).slice(0, 2).map(tag => (
                <span key={tag} className="bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded text-[10px]">
                  {tag}
                </span>
              ))}
            </span>
          )}
        </div>
        <span className="text-[10px] text-muted-foreground/60 font-mono">
          {format(new Date(post.created_at), "MMM d")}
        </span>
      </div>
    </div>
  );
}

export function KanbanBoard({ posts, onEdit, onDelete, onStatusChange, onNewPost }: KanbanBoardProps) {
  const getPostsByStatus = (status: ContentStatus) =>
    posts.filter(p => p.status === status);

  const columnHeaderColors: Record<ContentStatus, string> = {
    draft:     "border-t-slate-400",
    scheduled: "border-t-blue-500",
    published: "border-t-emerald-500",
    archived:  "border-t-orange-400",
  };

  const columnCountColors: Record<ContentStatus, string> = {
    draft:     "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
    published: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
    archived:  "bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400",
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {KANBAN_COLUMNS.map(({ status, label, emptyText }) => {
        const columnPosts = getPostsByStatus(status);
        return (
          <div
            key={status}
            className={cn(
              "bg-muted/40 rounded-xl border border-border/50 border-t-2 flex flex-col min-h-[320px]",
              columnHeaderColors[status]
            )}
          >
            {/* Column header */}
            <div className="flex items-center justify-between px-3.5 py-3 border-b border-border/50">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{label}</span>
                <span className={cn("text-xs px-1.5 py-0.5 rounded-full font-medium", columnCountColors[status])}>
                  {columnPosts.length}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                onClick={() => onNewPost(status)}
                title={`New ${label.toLowerCase()} post`}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Cards */}
            <div className="flex-1 p-2.5 space-y-2 overflow-y-auto">
              {columnPosts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <p className="text-xs text-muted-foreground/60">{emptyText}</p>
                  <button
                    onClick={() => onNewPost(status)}
                    className="mt-2 text-xs text-primary hover:underline"
                  >
                    + Add one
                  </button>
                </div>
              ) : (
                columnPosts.map(post => (
                  <KanbanCard
                    key={post.id}
                    post={post}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStatusChange={onStatusChange}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
