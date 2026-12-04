// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getQueryKey } from "@trpc/react-query";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { observable } from "@trpc/server/observable";
import { Route, Router, Switch } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { trpc } from "@/lib/trpc";
import Detail from "./Detail";

afterEach(cleanup);

it("refreshes the session list after deleting without refetching the deleted record", async () => {
  const record = { id: 7, userId: 1, spotName: "外澳", date: "2026-12-03", isOwner: true, photos: [], waveQuality: 4 };
  let deleted = false;
  const afterDeletion: string[] = [];
  const client = trpc.createClient({ links: [() => ({ op }) => observable(observer => {
    if (deleted) afterDeletion.push(op.path);
    const data = (() => {
      switch (op.path) {
        case "surfSessions.getById": return deleted ? null : record;
        case "surfSessions.getRecent": return deleted ? [] : [record];
        case "surfSessions.delete": deleted = true; return { success: true };
        default: return [];
      }
    })();
    observer.next({ result: { data } });
    observer.complete();
  })] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  queryClient.setQueryData(getQueryKey(trpc.surfSessions.getRecent, undefined, "query"), [record]);
  const { hook } = memoryLocation({ path: "/detail/7" });
  function Recent() {
    const recent = trpc.surfSessions.getRecent.useQuery();
    return <p>{recent.data?.length === 0 ? "沒有紀錄" : "有紀錄"}</p>;
  }
  render(
    <trpc.Provider client={client} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <Router hook={hook}>
          <Switch>
            <Route path="/detail/:id" component={Detail} />
            <Route path="/" component={Recent} />
          </Switch>
        </Router>
      </QueryClientProvider>
    </trpc.Provider>
  );
  await screen.findByRole("button", { name: "儲存分享設定" });
  fireEvent.click(screen.getByRole("button", { name: "刪除紀錄" }));
  const dialog = screen.getByRole("alertdialog", { name: "確認刪除" });
  fireEvent.click(within(dialog).getByRole("button", { name: "刪除" }));

  await screen.findByText("沒有紀錄");
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  expect(afterDeletion).toEqual(["surfSessions.getRecent"]);
});
