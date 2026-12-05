import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import React from "react";
import { cn } from "@/utils/cn";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-2xl",
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 w-[94vw] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border-subtle bg-bg-card p-6 shadow-2xl focus:outline-none max-h-[86vh] flex flex-col",
            maxWidthClass
          )}
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-subtle">
            <div>
              <Dialog.Title className="text-lg font-semibold text-text-main tracking-tight">
                {title}
              </Dialog.Title>
              {subtitle && (
                <Dialog.Description className="text-xs text-text-muted mt-1">
                  {subtitle}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close className="rounded-lg p-1.5 text-text-muted hover:text-text-main hover:bg-bg-elevated transition-colors">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="mt-4 overflow-y-auto pr-1">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
