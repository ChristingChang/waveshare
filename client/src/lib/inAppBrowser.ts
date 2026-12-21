export function detectInAppBrowser(userAgent: string) {
  const isLine = /Line\//i.test(userAgent);
  if (!isLine && !/Instagram|Barcelona|FBAN|FBAV|FB_IAB|Messenger/i.test(userAgent)) return null;

  const platform = /Android/i.test(userAgent) ? "android"
    : /iPhone|iPad|iPod|Macintosh.*Mobile/i.test(userAgent) ? "ios"
    : "unknown";
  return { isLine, platform } as const;
}
