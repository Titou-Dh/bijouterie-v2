"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import toast from "react-hot-toast";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Monitor,
  Info,
  Gem,
  Pencil,
  X,
} from "lucide-react";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/lib/validations";
import { changePassword, updateProfile } from "@/actions/users";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

// ─── Types ─────────────────────────────────────────

interface SettingsUser {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  username?: string;
  role?: string;
}

interface SettingsContentProps {
  user: SettingsUser;
}

// ─── Role labels ───────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  USER: "Utilisateur",
};

// ─── Component ─────────────────────────────────────

export function SettingsContent({ user }: SettingsContentProps) {
  const { theme, setTheme } = useTheme();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSubmittingProfile, setIsSubmittingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user.name || "",
    email: user.email || "",
    username: user.username || "",
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user.name || "",
      email: user.email || "",
      username: user.username || "",
    },
  });

  const onSubmitProfile = async (data: UpdateProfileInput) => {
    setIsSubmittingProfile(true);
    try {
      const result = await updateProfile(data);
      if (result.success && result.data) {
        setProfileData({
          name: result.data.name || "",
          email: result.data.email || "",
          username: result.data.username || "",
        });
        toast.success("Profil mis a jour avec succes");
        setIsEditingProfile(false);
      } else {
        toast.error(result.error || "Erreur lors de la mise a jour du profil");
      }
    } catch {
      toast.error("Une erreur inattendue est survenue");
    } finally {
      setIsSubmittingProfile(false);
    }
  };

  const onSubmitPassword = async (data: ChangePasswordInput) => {
    setIsSubmitting(true);
    try {
      const result = await changePassword(data);
      if (result.success) {
        toast.success("Mot de passe modifie avec succes");
        reset();
      } else {
        toast.error(result.error || "Erreur lors du changement de mot de passe");
      }
    } catch {
      toast.error("Une erreur inattendue est survenue");
    } finally {
      setIsSubmitting(false);
    }
  };

  const themeOptions = [
    { value: "light", label: "Clair", icon: Sun },
    { value: "dark", label: "Sombre", icon: Moon },
    { value: "system", label: "Systeme", icon: Monitor },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader title="Parametres" description="Gerez votre compte et vos preferences" />

      <div className="grid gap-6 max-w-2xl">
        {/* ── Section 1: Profil ──────────────────── */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-5 w-5" />
                Profil
              </CardTitle>
              <CardDescription>
                Informations de votre compte
              </CardDescription>
            </div>
            {!isEditingProfile && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  resetProfile({ name: profileData.name, email: profileData.email, username: profileData.username });
                  setIsEditingProfile(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5 mr-1" />
                Modifier
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {isEditingProfile ? (
              <form onSubmit={handleSubmitProfile(onSubmitProfile)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Nom complet</Label>
                    <Input
                      id="profile-name"
                      placeholder="Votre nom"
                      {...registerProfile("name")}
                    />
                    {profileErrors.name && (
                      <p className="text-xs text-destructive">{profileErrors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-email">Email</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      placeholder="votre@email.com"
                      {...registerProfile("email")}
                    />
                    {profileErrors.email && (
                      <p className="text-xs text-destructive">{profileErrors.email.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="profile-username">Nom d&apos;utilisateur</Label>
                    <Input
                      id="profile-username"
                      placeholder="username"
                      {...registerProfile("username")}
                    />
                    {profileErrors.username && (
                      <p className="text-xs text-destructive">{profileErrors.username.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Role</Label>
                    <p className="text-sm font-medium pt-2">
                      {ROLE_LABELS[user.role || ""] || user.role || "-"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={isSubmittingProfile}>
                    {isSubmittingProfile ? "Enregistrement..." : "Enregistrer"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditingProfile(false)}
                    disabled={isSubmittingProfile}
                  >
                    <X className="h-3.5 w-3.5 mr-1" />
                    Annuler
                  </Button>
                </div>
              </form>
            ) : (
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Nom</Label>
                    <p className="text-sm font-medium">{profileData.name || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <p className="text-sm font-medium">{profileData.email || "-"}</p>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Nom d&apos;utilisateur</Label>
                    <p className="text-sm font-medium">{profileData.username || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Role</Label>
                    <p className="text-sm font-medium">
                      {ROLE_LABELS[user.role || ""] || user.role || "-"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Section 2: Changer le mot de passe ── */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-5 w-5" />
              Changer le mot de passe
            </CardTitle>
            <CardDescription>
              Mettez a jour votre mot de passe pour securiser votre compte
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmitPassword)} className="space-y-4">
              {/* Current password */}
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Mot de passe actuel</Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showCurrentPassword ? "text" : "password"}
                    placeholder="Entrez votre mot de passe actuel"
                    {...register("currentPassword")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.currentPassword && (
                  <p className="text-xs text-destructive">{errors.currentPassword.message}</p>
                )}
              </div>

              {/* New password */}
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Entrez votre nouveau mot de passe"
                    {...register("newPassword")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="text-xs text-destructive">{errors.newPassword.message}</p>
                )}
              </div>

              {/* Confirm password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirmez votre nouveau mot de passe"
                    {...register("confirmPassword")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Modification en cours..." : "Modifier le mot de passe"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* ── Section 3: Apparence ──────────────── */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sun className="h-5 w-5" />
              Apparence
            </CardTitle>
            <CardDescription>
              Personnalisez l&apos;apparence de l&apos;application
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              {themeOptions.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setTheme(value)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:bg-accent min-w-[100px]",
                    theme === value
                      ? "border-primary bg-primary/5"
                      : "border-border"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      theme === value ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span
                    className={cn(
                      "text-sm font-medium",
                      theme === value ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Section 4: A propos ───────────────── */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Info className="h-5 w-5" />
              A propos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Gem className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold">Gestion Bijouterie v1.0</p>
                <p className="text-xs text-muted-foreground">
                  Logiciel de gestion de bijouterie &mdash; {new Date().getFullYear()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
