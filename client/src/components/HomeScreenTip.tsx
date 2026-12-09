import { Smartphone } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { detectInAppBrowser } from "@/lib/inAppBrowser";

function getShortcutSteps(userAgent: string) {
  const isIOS = /iPhone|iPad|iPod|Macintosh.*Mobile/i.test(userAgent);
  const isAndroid = /Android/i.test(userAgent);
  if (!isIOS && !isAndroid) return null;

  if (!detectInAppBrowser(userAgent)) {
    if (isIOS) {
      const isSafari = /\(KHTML, like Gecko\) Version\/[\d.]+ (?:Mobile\/\w+ )?Safari\/[\d.]+$/i.test(userAgent);
      const isChrome = /\(KHTML, like Gecko\) CriOS\/[\d.]+ (?:Mobile\/\w+ )?Safari\/[\d.]+$/i.test(userAgent);

      if (isSafari || isChrome) {
        const share = isChrome
          ? "在 Chrome 點網址列旁的分享圖示"
          : "在 Safari 點底部的分享圖示（或先點「⋯」再點「分享」）";
        return `${share}，往下滑（必要時點「檢視較多」），選「加入主畫面」，再點「加入」。`;
      }
    } else if (/\(KHTML, like Gecko\) Chrome\/[\d.]+ (?:Mobile )?Safari\/[\d.]+$/i.test(userAgent)) {
      return "在 Chrome 點右上角的 ⋮ 選單，選「加到主畫面」（或「安裝應用程式」），再點「新增」。";
    }
  }

  return isIOS
    ? "請先用 Safari 或 Chrome 開啟 WaveShare，再從分享選單選「加入主畫面」。"
    : "請先用 Chrome 開啟 WaveShare，再從右上角的 ⋮ 選單選「加到主畫面」。";
}

export function HomeScreenTip({ userId }: { userId: number }) {
  const storageKey = `waveshare:home-screen-tip-dismissed:${userId}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });

  const browser = window.navigator as Navigator & { standalone?: boolean };
  if (dismissed || browser.standalone || window.matchMedia?.("(display-mode: standalone)").matches) {
    return null;
  }

  const steps = getShortcutSteps(browser.userAgent);
  if (!steps) return null;

  return (
    <aside aria-labelledby="home-screen-tip-title" className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-2xl items-start gap-3 px-4 py-3">
        <Smartphone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p id="home-screen-tip-title" className="text-sm font-semibold text-foreground">
            把 WaveShare 加到手機桌面
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{steps}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 text-primary"
          onClick={() => {
            setDismissed(true);
            try {
              window.localStorage.setItem(storageKey, "1");
            } catch {
              // Dismiss for this visit when storage is unavailable.
            }
          }}
        >
          知道了
        </Button>
      </div>
    </aside>
  );
}
