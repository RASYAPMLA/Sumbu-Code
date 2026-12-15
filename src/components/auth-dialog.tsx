"use client";

import { useState } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AuthModalButtonProps {
  label?: string;
  nextPath?: string;
  onBeforeRedirect?: () => void;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  defaultTab?: "login" | "register";
}

export function AuthModalButton({
  label = "Masuk Email",
  nextPath = "/dashboard",
  onBeforeRedirect,
  variant = "outline",
  size = "sm",
  className,
  defaultTab = "login",
}: AuthModalButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={size}
          className={className}
          onClick={() => onBeforeRedirect?.()}
        >
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--muted)]">
            Akses Portal Proyek · Sumbu Kode
          </p>
          <DialogTitle className="mt-1 text-xl font-semibold tracking-tight">
            Masuk atau Daftar Akun Klien
          </DialogTitle>
          <DialogDescription>
            Gunakan akun Google untuk akses instan, atau masuk/daftar dengan
            email dan kata sandi Anda.
          </DialogDescription>
        </DialogHeader>

        <AuthPanel
          nextPath={nextPath}
          onBeforeRedirect={onBeforeRedirect}
          onAuthSuccess={() => setOpen(false)}
          defaultTab={defaultTab}
        />
      </DialogContent>
    </Dialog>
  );
}
