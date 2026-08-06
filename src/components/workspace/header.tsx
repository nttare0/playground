"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Hexagon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header({ right }: { right?: React.ReactNode }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-hairline bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1400px] items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-ink text-canvas">
            <Hexagon className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight">
            Synapse
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink href="/" active={path === "/"}>
            Workspace
          </NavLink>
          <NavLink href="/admin" active={path.startsWith("/admin")}>
            Admin
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">{right}</div>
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
        "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-surface-soft text-ink"
          : "text-body hover:bg-surface-soft hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
