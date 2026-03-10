"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ScrollText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Filter,
  X,
} from "lucide-react";

import { getAuditLogs } from "@/actions/audit";
import { getUsers } from "@/actions/users";
import { cn, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ─── Action Labels (French) ────────────────────────

const ACTION_LABELS: Record<string, string> = {
  USER_CREATED: "Utilisateur cree",
  USER_UPDATED: "Utilisateur modifie",
  USER_DELETED: "Utilisateur supprime",
  PRODUCT_CREATED: "Produit cree",
  PRODUCT_UPDATED: "Produit modifie",
  PRODUCT_DELETED: "Produit supprime",
  PRODUCT_ARCHIVED: "Produit archive",
  PRODUCT_UNARCHIVED: "Produit desarchive",
  CATEGORY_CREATED: "Categorie creee",
  CATEGORY_UPDATED: "Categorie modifiee",
  CATEGORY_DELETED: "Categorie supprimee",
  SALE_CREATED: "Vente creee",
  DAMAGED_ITEM_CREATED: "Article endommage declare",
  PASSWORD_RESET_REQUESTED: "Reinitialisation demandee",
  PASSWORD_RESET_COMPLETED: "Mot de passe reinitialise",
  PASSWORD_CHANGED: "Mot de passe change",
  STOCK_MODIFIED: "Stock modifie",
  SETTINGS_UPDATED: "Parametres modifies",
};

// ─── Color categories ──────────────────────────────

type BadgeCategory = "user" | "product" | "category" | "sale" | "security" | "stock" | "settings";

const ACTION_CATEGORY: Record<string, BadgeCategory> = {
  USER_CREATED: "user",
  USER_UPDATED: "user",
  USER_DELETED: "user",
  PRODUCT_CREATED: "product",
  PRODUCT_UPDATED: "product",
  PRODUCT_DELETED: "product",
  PRODUCT_ARCHIVED: "product",
  PRODUCT_UNARCHIVED: "product",
  CATEGORY_CREATED: "category",
  CATEGORY_UPDATED: "category",
  CATEGORY_DELETED: "category",
  SALE_CREATED: "sale",
  DAMAGED_ITEM_CREATED: "sale",
  PASSWORD_RESET_REQUESTED: "security",
  PASSWORD_RESET_COMPLETED: "security",
  PASSWORD_CHANGED: "security",
  STOCK_MODIFIED: "stock",
  SETTINGS_UPDATED: "settings",
};

const BADGE_COLORS: Record<BadgeCategory, string> = {
  user: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  product: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  category: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  sale: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  security: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  stock: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  settings: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

// ─── Types ─────────────────────────────────────────

interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: unknown;
  createdAt: string | Date;
  user: {
    id: string;
    name: string | null;
    username: string;
  } | null;
}

interface UserOption {
  id: string;
  name: string | null;
  username: string;
}

// ─── Component ─────────────────────────────────────

export function AuditLogContent() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [actionFilter, setActionFilter] = useState<string>("");
  const [userFilter, setUserFilter] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  // Expanded details
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const result = await getAuditLogs({
      page,
      action: actionFilter ? (actionFilter as string) : undefined,
      userId: userFilter || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    });

    if (result.success && result.data) {
      setLogs(result.data.logs as unknown as AuditLogEntry[]);
      setTotalPages(result.data.totalPages);
      setTotal(result.data.total);
    }
    setLoading(false);
  }, [page, actionFilter, userFilter, dateFrom, dateTo]);

  const fetchUsers = useCallback(async () => {
    const result = await getUsers();
    if (result.success && result.data) {
      setUsers(
        result.data.map((u) => ({ id: u.id, name: u.name, username: u.username }))
      );
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const toggleExpanded = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const resetFilters = () => {
    setActionFilter("");
    setUserFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasFilters = actionFilter || userFilter || dateFrom || dateTo;

  const actionOptions = Object.keys(ACTION_LABELS);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal d'audit"
        description={`${total} enregistrement${total !== 1 ? "s" : ""} au total`}
      />

      {/* ── Filters ─────────────────────────────── */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Action</label>
          <Select value={actionFilter} onValueChange={(v) => { setActionFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Toutes les actions" />
            </SelectTrigger>
            <SelectContent>
              {actionOptions.map((action) => (
                <SelectItem key={action} value={action}>
                  {ACTION_LABELS[action] || action}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Utilisateur</label>
          <Select value={userFilter} onValueChange={(v) => { setUserFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Tous les utilisateurs" />
            </SelectTrigger>
            <SelectContent>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name || u.username}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Date debut</label>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="w-[160px]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Date fin</label>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="w-[160px]"
          />
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="h-9">
            <X className="mr-1 h-4 w-4" />
            Reinitialiser
          </Button>
        )}
      </div>

      {/* ── Table ───────────────────────────────── */}
      {loading ? (
        <div className="rounded-xl border bg-card">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border-b p-4 last:border-b-0">
              <div className="grid grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, j) => (
                  <div key={j} className="h-4 rounded bg-muted animate-pulse" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="Aucun enregistrement"
          description={
            hasFilters
              ? "Aucun resultat ne correspond aux filtres selectionnes."
              : "Le journal d'audit est vide pour le moment."
          }
        >
          {hasFilters && (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <Filter className="mr-2 h-4 w-4" />
              Reinitialiser les filtres
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <div className="rounded-xl border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Date / Heure</TableHead>
                  <TableHead className="w-[150px]">Utilisateur</TableHead>
                  <TableHead className="w-[220px]">Action</TableHead>
                  <TableHead className="w-[120px]">Type entite</TableHead>
                  <TableHead className="w-[140px]">ID entite</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const category = ACTION_CATEGORY[log.action] || "settings";
                  const badgeColor = BADGE_COLORS[category];
                  const hasDetails =
                    log.details !== null &&
                    typeof log.details === "object" &&
                    Object.keys(log.details).length > 0;
                  const isExpanded = expandedRows.has(log.id);

                  return (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.user?.name || log.user?.username || "Systeme"}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
                            badgeColor
                          )}
                        >
                          {ACTION_LABELS[log.action] || log.action}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {log.entityType || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground font-mono text-xs">
                        {log.entityId ? (
                          <span title={log.entityId}>
                            {log.entityId.length > 12
                              ? `${log.entityId.slice(0, 12)}...`
                              : log.entityId}
                          </span>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {hasDetails ? (
                          <div>
                            <button
                              onClick={() => toggleExpanded(log.id)}
                              className="flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="h-3 w-3" />
                                  Masquer
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3 w-3" />
                                  Voir details
                                </>
                              )}
                            </button>
                            {isExpanded && (
                              <pre className="mt-2 max-w-md overflow-auto rounded bg-muted p-2 text-xs">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* ── Pagination ──────────────────────── */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page} sur {totalPages} ({total} resultat{total !== 1 ? "s" : ""})
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Precedent
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
