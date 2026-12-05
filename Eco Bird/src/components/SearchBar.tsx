import React from "react";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { cn } from "@/utils/cn";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  variant?: "default" | "ai";
  buttonLabel?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search organizational knowledge...",
  variant = "default",
  buttonLabel = "Ask AI",
  className,
}: SearchBarProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onSubmit) {
      e.preventDefault();
      onSubmit();
    }
  };

  if (variant === "ai") {
    return (
      <div
        className={cn(
          "relative flex items-center rounded-2xl border border-primary/35 bg-bg-card/90 p-1.5 shadow-glow backdrop-blur-md transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
          className
        )}
      >
        <div className="flex items-center pl-3 pr-2 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 bg-transparent py-2.5 text-sm sm:text-base text-text-main placeholder:text-text-muted focus:outline-none"
        />
        {onSubmit && (
          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-secondary px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-sm hover:opacity-95 transition-opacity"
          >
            <span>{buttonLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex items-center rounded-xl border border-border-subtle bg-bg-card px-3 transition-colors focus-within:border-primary/60",
        className
      )}
    >
      <Search className="h-4 w-4 text-text-muted shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full bg-transparent px-2.5 py-2 text-sm text-text-main placeholder:text-text-muted focus:outline-none"
      />
    </div>
  );
}
