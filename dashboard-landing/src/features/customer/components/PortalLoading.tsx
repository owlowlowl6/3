interface PortalLoadingProps {
  message?: string;
  compact?: boolean;
}

export default function PortalLoading({
  message = "Loading",
  compact = false,
}: PortalLoadingProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? "py-10" : "min-h-[45vh]"}`}
      role="status"
      aria-live="polite"
    >
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
      <p className="text-sm text-muted-foreground">{message}…</p>
    </div>
  );
}
