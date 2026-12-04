import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { APP_LOGO, APP_TITLE } from "@/const";

export function AuthHeader() {
  const { isAuthenticated, loading, logout } = useAuth();

  if (!isAuthenticated) return null;

  return (
    <header className="border-b border-border bg-card px-4 py-2">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-2 font-display text-lg font-bold text-primary">
          <img src={APP_LOGO} alt="" width="980" height="680" className="h-auto w-10" />
          {APP_TITLE}
        </a>
        <Button
          variant="ghost"
          size="sm"
          disabled={loading}
          onClick={async () => {
            try {
              await logout();
            } catch {
              toast.error("登出失敗，請稍後再試。");
            }
          }}
        >
          <LogOut className="h-4 w-4" />
          登出
        </Button>
      </div>
    </header>
  );
}
