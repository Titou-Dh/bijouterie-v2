"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Users, UserPlus, Edit, Trash2, Shield } from "lucide-react";
import toast from "react-hot-toast";

import { userSchema, type UserInput } from "@/lib/validations";
import { createUser, updateUser, deleteUser } from "@/actions/users";
import { formatDate } from "@/lib/utils";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: "ADMIN" | "USER";
  active: boolean;
  avatarUrl: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count: { sales: number };
}

interface UsersContentProps {
  initialUsers: User[];
  currentUserId: string;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function UsersContent({ initialUsers, currentUserId }: UsersContentProps) {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  // ---- Form ----
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UserInput>({
    resolver: zodResolver(userSchema),
  });

  // ---- Open dialog for create / edit ----
  const openCreate = () => {
    setEditingUser(null);
    reset({
      name: "",
      username: "",
      email: "",
      password: "",
      role: "USER",
      active: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    reset({
      name: user.name,
      username: user.username,
      email: user.email,
      password: undefined,
      role: user.role,
      active: user.active,
    });
    setDialogOpen(true);
  };

  // ---- Submit handler ----
  const onSubmit = async (data: UserInput) => {
    try {
      // On create, password is required
      if (!editingUser && (!data.password || data.password.length === 0)) {
        toast.error("Le mot de passe est requis pour la création");
        return;
      }

      // On edit, strip empty password so it's treated as "keep current"
      const payload = { ...data };
      if (editingUser && (!payload.password || payload.password.length === 0)) {
        delete (payload as Record<string, unknown>).password;
      }

      if (editingUser) {
        const result = await updateUser(editingUser.id, payload);
        if (!result.success) {
          toast.error(result.error ?? "Erreur lors de la mise à jour");
          return;
        }
        toast.success("Utilisateur mis à jour avec succès");
      } else {
        const result = await createUser(payload);
        if (!result.success) {
          toast.error(result.error ?? "Erreur lors de la création");
          return;
        }
        toast.success("Utilisateur créé avec succès");
      }

      setDialogOpen(false);
      router.refresh();
      // Refresh local state
      const refreshed = await (await import("@/actions/users")).getUsers();
      if (refreshed.success && refreshed.data) {
        setUsers(refreshed.data as User[]);
      }
    } catch {
      toast.error("Une erreur est survenue");
    }
  };

  // ---- Delete handler ----
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const result = await deleteUser(deleteTarget.id);
      if (!result.success) {
        toast.error(result.error ?? "Erreur lors de la suppression");
        return;
      }
      toast.success("Utilisateur supprimé avec succès");
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      router.refresh();
    } catch {
      toast.error("Une erreur est survenue");
    }
  };

  // ---- Render ----
  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des utilisateurs"
        description="Gérer les comptes utilisateurs et leurs permissions"
      >
        <Button onClick={openCreate}>
          <UserPlus className="h-4 w-4" />
          Ajouter un utilisateur
        </Button>
      </PageHeader>

      {users.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Users}
              title="Aucun utilisateur"
              description="Commencez par créer le premier compte utilisateur."
            >
              <Button onClick={openCreate} variant="outline">
                <UserPlus className="h-4 w-4" />
                Ajouter un utilisateur
              </Button>
            </EmptyState>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Identifiant</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Créé le</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {user.name}
                        {user.id === currentUserId && (
                          <span className="text-xs text-muted-foreground">(vous)</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.username}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      {user.role === "ADMIN" ? (
                        <Badge variant="default" className="gap-1">
                          <Shield className="h-3 w-3" />
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Utilisateur</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.active ? (
                        <Badge variant="success">Actif</Badge>
                      ) : (
                        <Badge variant="destructive">Inactif</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(user.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(user)}
                          title="Modifier"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (user.id === currentUserId) {
                              toast.error("Vous ne pouvez pas supprimer votre propre compte");
                              return;
                            }
                            setDeleteTarget(user);
                          }}
                          title="Supprimer"
                          disabled={user.id === currentUserId}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Create / Edit Dialog ───────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Modifiez les informations de l'utilisateur."
                : "Remplissez les informations pour créer un nouveau compte."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Nom complet</Label>
                <Input
                  id="name"
                  placeholder="Jean Dupont"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username">Identifiant</Label>
                <Input
                  id="username"
                  placeholder="jean.dupont"
                  {...register("username")}
                />
                {errors.username && (
                  <p className="text-sm text-destructive">{errors.username.message}</p>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="jean@exemple.fr"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">
                Mot de passe
                {editingUser && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    (laisser vide pour conserver l'actuel)
                  </span>
                )}
              </Label>
              <Input
                id="password"
                type="password"
                placeholder={editingUser ? "••••••••" : "Min. 8 caractères"}
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Role */}
              <div className="space-y-2">
                <Label>Rôle</Label>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un rôle" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USER">Utilisateur</SelectItem>
                        <SelectItem value="ADMIN">Administrateur</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.role && (
                  <p className="text-sm text-destructive">{errors.role.message}</p>
                )}
              </div>

              {/* Active switch */}
              <div className="space-y-2">
                <Label>Statut du compte</Label>
                <Controller
                  control={control}
                  name="active"
                  render={({ field }) => (
                    <div className="flex items-center gap-3 h-9">
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                      <span className="text-sm">
                        {field.value ? "Actif" : "Inactif"}
                      </span>
                    </div>
                  )}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? "Enregistrement..."
                  : editingUser
                    ? "Mettre à jour"
                    : "Créer"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm Dialog ──────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer l'utilisateur"
        description={
          deleteTarget
            ? `Êtes-vous sûr de vouloir supprimer le compte de "${deleteTarget.name}" (${deleteTarget.email}) ? Cette action est irréversible.`
            : ""
        }
        confirmText="Supprimer"
        variant="danger"
      />
    </div>
  );
}
