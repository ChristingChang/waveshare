// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useAuth } from "./_core/hooks/useAuth";
import App from "./App";

vi.mock("./_core/hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("./pages/Home", () => ({ default: () => <div>首頁內容</div> }));
vi.mock("./pages/Friends", () => ({ default: () => null }));
vi.mock("./pages/Calendar", () => ({ default: () => null }));
vi.mock("./pages/MapPage", () => ({ default: () => null }));
vi.mock("./pages/Stats", () => ({ default: () => null }));
vi.mock("./pages/Upload", () => ({ default: () => null }));
vi.mock("./pages/Detail", () => ({ default: () => null }));
vi.mock("./pages/Edit", () => ({ default: () => null }));
vi.mock("./components/ui/sonner", () => ({ Toaster: () => null }));

const logout = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/");
  vi.mocked(useAuth).mockReturnValue({ isAuthenticated: true, loading: false, logout } as never);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("regular page authentication", () => {
  it.each(["/", "/friends", "/calendar", "/map", "/stats", "/upload", "/detail/1", "/edit/1", "/404", "/unknown"])("shows logout on %s", path => {
    window.history.replaceState({}, "", path);
    render(<App />);
    expect(screen.getByRole("button", { name: "登出" })).toBeTruthy();
  });

  it("shows the WaveShare logo in the signed-in header", () => {
    render(<App />);
    const brand = screen.getByRole("link", { name: "WaveShare 浪旅誌" });
    expect(brand.querySelector("img")?.getAttribute("src")).toBe("/logo.png");
  });

  it("lands on a signed-out screen without automatically starting OAuth again", async () => {
    logout.mockImplementationOnce(async () => {
      vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false, loading: false, logout } as never);
    });
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "登出" }));
    await waitFor(() => expect(logout).toHaveBeenCalledOnce());
    rerender(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("每一道浪，都值得留下。");
    const emblem = screen.getByRole("link", { name: "WaveShare 浪旅誌首頁" }).querySelector("img");
    expect(emblem?.getAttribute("src")).toBe("/logo.png");
    const preview = screen.getByRole("img", { name: "WaveShare 衝浪紀錄首頁預覽，使用示範資料" });
    expect(preview.getAttribute("src")).toBe("/landing/app-home-w1-v2.webp");
    expect(screen.getByRole("img", { name: "WaveShare 首頁：總衝浪次數、浪點數量、平均評分與最近紀錄" }).getAttribute("src")).toBe("/landing/app-home-w1-v2.webp");
    expect(preview.previousElementSibling?.getAttribute("src")).toBe("/landing/phone-status.svg");
    expect(preview.previousElementSibling?.getAttribute("alt")).toBe("");
    expect(screen.getByRole("figure", { name: "浪況自動帶入示意" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "你決定誰看得到" })).toBeTruthy();
    expect(screen.getByText(/影片、照片預設只有自己登入後看得到/)).toBeTruthy();
    expect(screen.getByText(/轉傳紀錄連結不會開放存取/)).toBeTruthy();
    expect(screen.getByText(/已發出的短效檔案連結，在到期前仍可開啟/)).toBeTruthy();
    for (const link of screen.getAllByRole("link", { name: "使用 Google 登入" })) {
      expect(link.getAttribute("href")).toBe("/api/auth/google");
    }
    expect(screen.getByRole("link", { name: /先看看 WaveShare/ }).getAttribute("href")).toBe("#features");
    expect(screen.getByRole("link", { name: "隱私權政策" }).getAttribute("href")).toBe("/privacy");
    expect(screen.getByRole("link", { name: "服務條款" }).getAttribute("href")).toBe("/terms");
    expect(screen.queryByRole("button", { name: "登出" })).toBeNull();
    expect(screen.queryByText("首頁內容")).toBeNull();
    expect(window.location.pathname).toBe("/");
  });
});

describe("landing Google sign-in", () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({ isAuthenticated: false, loading: false, logout } as never);
    window.history.replaceState({}, "", "/?src=ig");
  });

  const browserPanel = "在瀏覽器開啟 WaveShare";

  it.each(["Safari/604.1", "CriOS/143.0.0.0 Mobile/15E148 Safari/604.1"])("keeps direct login in iOS %s", userAgent => {
    vi.stubGlobal("navigator", { userAgent: `Mozilla/5.0 (iPhone) ${userAgent}` });
    render(<App />);
    for (const login of screen.getAllByRole("link", { name: /登入/ })) {
      expect(login.getAttribute("href")).toBe("/api/auth/google");
    }
    expect(screen.queryByRole("region", { name: browserPanel })).toBeNull();
  });

  it.each(["Instagram 360", "Barcelona 360", "FBAN/FBIOS", "FBAV/508.0", "Messenger", "Line/15.0"])(
    "routes all login links to external-browser instructions for iOS %s",
    userAgent => {
      vi.stubGlobal("navigator", { userAgent: `Mozilla/5.0 (iPhone) ${userAgent}` });
      render(<App />);
      const loginLinks = screen.getAllByRole("link", { name: /登入/ });
      expect(loginLinks).toHaveLength(3);
      for (const login of loginLinks) {
        expect(login.getAttribute("href")).toBe("#open-in-browser");
      }
      expect(screen.getByRole("region", { name: browserPanel }).id).toBe("open-in-browser");
      expect(screen.queryByRole("link", { name: "用 Safari 開啟" })).toBeNull();
      expect(screen.getByRole("button", { name: "複製連結" })).toBeTruthy();
      expect(screen.getByText(/請用 Chrome 或 Safari 開啟/)).toBeTruthy();
      expect(screen.getByText(/⋯.*在外部瀏覽器開啟/)).toBeTruthy();
    },
  );

  it("offers Chrome and copies the original campaign link on Android", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Linux; Android 15) Instagram 360", clipboard: { writeText } });
    window.history.replaceState({}, "", "/?src=ig&campaign=summer");
    render(<App />);
    expect(screen.getByRole("link", { name: "用 Chrome 開啟" }).getAttribute("href"))
      .toBe(`intent://${window.location.host}/?src=ig&campaign=summer#Intent;scheme=https;package=com.android.chrome;end`);
    expect(screen.getByText(/⋮.*在外部瀏覽器開啟/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "複製連結" }));
    expect((await screen.findByRole("status")).textContent).toBe("已複製連結。");
    expect(writeText.mock.calls).toEqual([[`${window.location.origin}/?src=ig&campaign=summer`]]);
  });

  it("shows a selectable link when the clipboard is unavailable", async () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone) Barcelona 360" });
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "複製連結" }));
    const link = await screen.findByRole<HTMLInputElement>("textbox", { name: "WaveShare 連結" });
    expect(link.value).toBe(`${window.location.origin}/?src=ig`);
  });

  it("offers a manual retry after a failed Google callback", () => {
    window.history.replaceState({}, "", "/?authError=google");
    render(<App />);
    expect(screen.getByRole("alert").textContent).toMatch(/同一個瀏覽器重新開始登入/);
    expect(screen.getByRole("link", { name: "登入" }).getAttribute("href")).toBe("/api/auth/google");
  });
});
