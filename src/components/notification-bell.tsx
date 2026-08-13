import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { relativeTime } from "@/lib/format";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function NotificationBell() {
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, title, body, read, created_at, audience")
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          const row = payload.new as { title: string; body: string | null; audience: string };
          if (row.audience === "admin" && !isAdmin) return;
          toast(row.title, { description: row.body ?? undefined });
          qc.invalidateQueries({ queryKey: ["notifications", user.id] });
          qc.invalidateQueries({ queryKey: ["orders"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isAdmin, qc]);

  if (!user) return null;
  const items = data ?? [];
  const unread = items.filter((n) => !n.read).length;

  const markRead = async () => {
    if (unread === 0) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .in(
        "id",
        items.filter((n) => !n.read).map((n) => n.id),
      );
    qc.invalidateQueries({ queryKey: ["notifications", user.id] });
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && markRead()}>
      <DropdownMenuTrigger
        aria-label="Notifications"
        className="relative rounded-md p-2 hover:bg-accent"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
            {unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <p className="border-b border-border px-3 py-2 text-xs uppercase tracking-widest text-muted-foreground">
          Notifications
        </p>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing yet.</p>
          )}
          {items.map((n) => (
            <div key={n.id} className="border-b border-border/60 px-3 py-2.5 last:border-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm">{n.title}</p>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {relativeTime(n.created_at)}
                </span>
              </div>
              {n.body && <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>}
            </div>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
