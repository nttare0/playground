"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Hexagon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header({ right }: { right?: React.ReactNode }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="relative grid h-8 w-8 place-items-center">
            <Hexagon className="h-8 w-8 text-primary" strokeWidth={1.5} />
            <Sparkles className="absolute h-3.5 w-3.5 text-primary" />
          </span>
          <div className="leading-none">
            <div className="text-sm font-semibold tracking-tight">Synapse</div>
            <div className="text-[10px] text-muted-foreground">
              multi-agent IDE
            </div>
          </div>
        </Link>

        <nav className="ml-2 flex items-center gap-1">
          <NavLink href="/" active={path === "/"}>
            Workspace
          </NavLink>
          <NavLink href="/admin" active={path.startsWith("/admin")}>
            Admin
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-3">{right}</div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
