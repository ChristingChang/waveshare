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
afterEach(cleanup);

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
    expect(preview.getAttribute("src")).toBe("/landing/app-home-w1.webp");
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
