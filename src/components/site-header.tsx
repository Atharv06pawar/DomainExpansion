import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Moon, ShoppingBag, Sun, User2 } from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import { useCart } from "@/lib/cart";
import { NotificationBell } from "@/components/notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("de-theme") || window.localStorage.getItem("kanda-theme");
    const isDark = stored === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  return (
    <button
      aria-label="Toggle dark mode"
      className="rounded-md p-2 hover:bg-accent"
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        window.localStorage.setItem("de-theme", next ? "dark" : "light");
      }}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const { data: cart } = useCart();
  const navigate = useNavigate();
  const count = (cart ?? []).reduce((n, l) => n + l.qty, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <Link to="/" className="flex items-center gap-2.5 group focus:outline-none" aria-label="Domain Expansion Home">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background font-display font-bold text-sm tracking-tighter shadow-sm transition-transform group-hover:scale-105">
            DE
          </span>
          <span className="font-display text-lg tracking-tight text-foreground sm:inline-block">
            Domain Expansion
          </span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
          <Link to="/shop" className="hover:text-foreground" activeProps={{ className: "text-foreground" }}>
            Shop
          </Link>
          {user && (
            <Link
              to="/orders"
              className="hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              Orders
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              Admin
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <NotificationBell />
          <Link
            to="/cart"
            aria-label="Cart"
            className="relative rounded-md p-2 hover:bg-accent"
          >
            <ShoppingBag className="h-4 w-4" />
            {count > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Account" className="rounded-md p-2 hover:bg-accent">
                <User2 className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <p className="truncate px-2 py-1.5 text-xs text-muted-foreground">{user.email}</p>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate({ to: "/orders" })}>
                  Orders
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onSelect={() => navigate({ to: "/admin" })}>
                    Admin console
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={async () => {
                    await signOut();
                    navigate({ to: "/" });
                  }}
                >
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              to="/auth"
              className="ml-1 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
