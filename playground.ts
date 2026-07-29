// playground.ts (tsx 또는 vitest로 실행)
const client = new QueryClient();

const observer = new QueryObserver(client, {
  queryKey: ["posts"],
  queryFn: async () => {
    console.log("🌐 실제 fetch 실행!");
    await new Promise((r) => setTimeout(r, 300));
    return [{ id: 1, title: "hello" }];
  },
});

const unsubscribe = observer.subscribe(() => {
  console.log("🔔 알림:", observer.getResult());
});

// 기대 동작:
// 🌐 실제 fetch 실행!   ← fetch 시작
// 🔔 알림: { isFetching: true, status: "pending", ... }
// 🔔 알림: { status: "success", data: [...], isFetching: false }