import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PostsModule } from "@/components/posts/posts-module";

export const metadata: Metadata = { title: "Content" };

export default async function ContentPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: posts }, { data: clients }] = await Promise.all([
    supabase
      .from("content_posts")
      .select("*, clients(name, color)")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("clients")
      .select("id, name, color")
      .eq("user_id", user!.id)
      .order("name"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Content</h1>
        <p className="text-muted-foreground mt-1">
          Create and manage all your content posts across every platform.
        </p>
      </div>
      <PostsModule posts={posts ?? []} clients={clients ?? []} userId={user!.id} />
    </div>
  );
}
