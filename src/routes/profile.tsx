import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — Domain Expansion" },
      { name: "description", content: "Update your Domain Expansion contact details and default shipping address." },
      { property: "og:title", content: "Your profile — Domain Expansion" },
      { property: "og:description", content: "Manage your contact and shipping details." },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { user, loading, isAdmin } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setFullName(data?.full_name ?? "");
        setPhone(data?.phone ?? "");
      });
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="py-32 text-center">
        <h1 className="font-display text-3xl">Sign in to view your profile</h1>
        <Link to="/auth" search={{ next: "/profile" }} className="mt-3 inline-block text-sm underline underline-offset-4">
          Sign in
        </Link>
      </div>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone })
      .eq("id", user!.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Profile saved");
  };

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <h1 className="font-display text-4xl">Profile</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {user?.email}
        {isAdmin && " · admin"}
      </p>
      <form onSubmit={save} className="mt-8 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </form>
    </div>
  );
}
