"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tags,
  Users,
  AlertTriangle,
  BarChart3,
  Settings,
  Archive,
  ChevronLeft,
  ChevronRight,
  Gem,
  ClipboardList,
  ScrollText,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  adminOnly?: boolean;
  children?: { label: string; href: string }[];
}

const navItems: NavItem[] = [
  { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
  { label: "Ventes", href: "/sales", icon: ShoppingCart },
  { label: "Inventaire", href: "/inventory", icon: Package },
  { label: "Archive", href: "/inventory/archive", icon: Archive, adminOnly: true },
  { label: "Catégories", href: "/categories", icon: Tags, adminOnly: true },
  { label: "Utilisateurs", href: "/users", icon: Users, adminOnly: true },
  { label: "Articles endommagés", href: "/damaged-items", icon: AlertTriangle, adminOnly: true },
  { label: "Rapports", href: "/reports", icon: BarChart3, adminOnly: true },
  { label: "Journal d'audit", href: "/audit-log", icon: ScrollText, adminOnly: true },
  { label: "Paramètres", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";

  const filteredItems = navItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-sidebar text-sidebar-foreground transition-all duration-300 flex flex-col",
        collapsed ? "w-[70px]" : "w-[260px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
        <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
          <Gem className="h-7 w-7 text-gold shrink-0" />
          {!collapsed && (
            <span className="font-bold text-lg text-white whitespace-nowrap">
              Bijouterie
            </span>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        <ul className="space-y-1">
          {filteredItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-gold/15 text-gold"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white"
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-gold")} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="text-xs text-sidebar-foreground/50 text-center">
            © {new Date().getFullYear()} Bijouterie
          </div>
        )}
      </div>
    </aside>
  );
}
