"use client";

import { useState } from "react";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameMonth, isSameDay, isToday, addMonths, subMonths,
  startOfWeek, endOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Clock, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PLATFORM_CONFIG, STATUS_CONFIG, PlatformChip, StatusChip } from "./post-utils";
import type { ContentPost, ContentStatus } from "@/types/database";

type PostWithClient = ContentPost & { clients?: { name: string; color: string } | null };

interface CalendarViewProps {
  posts: PostWithClient[];
  onEdit: (post: PostWithClient) => void;
  onNewPost: (date?: Date) => void;
}

const MAX_VISIBLE = 3;

export function PostsCalendarView({ posts, onEdit, onNewPost }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const monthStart  = startOfMonth(currentDate);
  const monthEnd    = endOfMonth(currentDate);
  const calStart    = startOfWeek(monthStart);
  const calEnd      = endOfWeek(monthEnd);
  const days        = eachDayOfInterval({ start: calStart, end: calEnd });

  const getPostsForDay = (day: Date) =>
    posts.filter(p => p.scheduled_at && isSameDay(new Date(p.scheduled_at), day))
         .sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""));

  const selectedDayPosts = selectedDay ? getPostsForDay(selectedDay) : [];
  const totalThisMonth   = posts.filter(p =>
    p.scheduled_at && isSameMonth(new Date(p.scheduled_at), currentDate)
  ).length;

  return (
    <div className="space-y-4">
      {/* Month header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentDate(d => subMonths(d, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentDate(d => addMonths(d, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            {format(currentDate, "MMMM yyyy")}
          </h2>
          <span className="text-sm text-muted-foreground">
            {totalThisMonth} post{totalThisMonth !== 1 ? "s" : ""} scheduled
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </Button>
          <Button size="sm" className="h-8" onClick={() => onNewPost()}>
            <Plus className="h-3.5 w-3.5" />
            New post
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Calendar grid */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-border overflow-hidden">
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 border-b border-border">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
              <div key={d} className="py-2.5 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {days.map((day, i) => {
              const dayPosts   = getPostsForDay(day);
              const isSelected = selectedDay && isSameDay(day, selectedDay);
              const isCurrentM = isSameMonth(day, currentDate);
              const isTod      = isToday(day);
              const overflow   = dayPosts.length - MAX_VISIBLE;

              return (
                <div
                  key={day.toString()}
                  onClick={() => setSelectedDay(isSelected ? null : day)}
                  className={cn(
                    "min-h-[88px] p-1.5 border-r border-b border-border/40 cursor-pointer transition-colors",
                    "hover:bg-muted/40",
                    i % 7 === 6 && "border-r-0",
                    !isCurrentM && "bg-muted/20",
                    isSelected && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                  )}
                >
                  {/* Date number */}
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium mb-1 transition-colors",
                    isTod && "bg-primary text-primary-foreground",
                    !isTod && isCurrentM && "text-foreground",
                    !isTod && !isCurrentM && "text-muted-foreground/40",
                    isSelected && !isTod && "ring-1 ring-primary text-primary",
                  )}>
                    {format(day, "d")}
                  </div>

                  {/* Post pills */}
                  <div className="space-y-0.5">
                    {dayPosts.slice(0, MAX_VISIBLE).map(post => {
                      const pcfg = PLATFORM_CONFIG[post.platform];
                      return (
                        <div
                          key={post.id}
                          onClick={e => { e.stopPropagation(); onEdit(post); }}
                          className={cn(
                            "flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium truncate border cursor-pointer hover:opacity-80 transition-opacity",
                            pcfg?.bg ?? "bg-muted"
                          )}
                          title={post.title}
                        >
                          <span className={pcfg?.color ?? ""}>{pcfg?.icon}</span>
                          <span className="truncate">{post.title}</span>
                        </div>
                      );
                    })}
                    {overflow > 0 && (
                      <div className="text-[10px] text-muted-foreground pl-1">
                        +{overflow} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Day detail panel */}
        <div className="bg-card rounded-xl border border-border overflow-hidden flex flex-col">
          {selectedDay ? (
            <>
              <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
                <div>
                  <p className="font-semibold">{format(selectedDay, "EEEE")}</p>
                  <p className="text-sm text-muted-foreground">{format(selectedDay, "MMMM d, yyyy")}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => onNewPost(selectedDay)}
                >
                  <Plus className="h-3 w-3" />
                  Post
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {selectedDayPosts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                    <p className="text-sm text-muted-foreground mb-3">No posts scheduled for this day.</p>
                    <Button size="sm" variant="outline" onClick={() => onNewPost(selectedDay)}>
                      <Plus className="h-3.5 w-3.5" />
                      Schedule a post
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 space-y-2">
                    {selectedDayPosts.map(post => (
                      <button
                        key={post.id}
                        onClick={() => onEdit(post)}
                        className="w-full text-left p-3 rounded-lg border border-border hover:bg-muted/50 hover:border-border/80 transition-all group"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <PlatformChip platform={post.platform} />
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5" />
                        </div>
                        <p className="text-sm font-medium leading-snug line-clamp-2 mb-1.5">
                          {post.title}
                        </p>
                        {post.scheduled_at && (
                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {format(new Date(post.scheduled_at), "h:mm a")}
                          </div>
                        )}
                        <div className="mt-2">
                          <StatusChip status={post.status} />
                        </div>
                        {post.clients && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: post.clients.color }}
                            />
                            {post.clients.name}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center px-6">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                <ChevronLeft className="h-5 w-5 text-muted-foreground rotate-180" />
              </div>
              <p className="text-sm font-medium mb-1">Select a day</p>
              <p className="text-xs text-muted-foreground">
                Click any day on the calendar to see scheduled posts.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Platform legend */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <span className="text-xs text-muted-foreground font-medium">Platforms:</span>
        {Object.entries(PLATFORM_CONFIG).map(([key, cfg]) => (
          <span key={key} className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className={cfg.color}>{cfg.icon}</span>
            {cfg.label}
          </span>
        ))}
      </div>
    </div>
  );
}
