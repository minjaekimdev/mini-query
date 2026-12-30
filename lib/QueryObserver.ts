import { Query, QueryState } from "./Query";
import { QueryClient } from "./QueryClient";
import { QueryKey } from "./utils";

// lib/QueryObserver.ts
export class QueryObserver<T = unknown> {
  private client: QueryClient;
  private options: { queryKey: QueryKey; queryFn: () => Promise<T> };
  private query!: Query<T>;

  // client는 useQuery 훅 내부에서 context로 받게 된다.
  constructor(client: QueryClient, options: QueryObserver<T>["options"]) {
    this.client = client;
    // options 저장, cache.build로 query 확보
    this.options = options;
    this.query = client.getQueryCache().build(client, options);
  }

  // 외부(다음 Step의 React)가 구독하는 진입점.
  // query를 구독하고, 필요하면 첫 fetch를 트리거한 뒤, cleanup을 반환
  // listener에는 React가 내부적으로 만들어서 제공하는 신호 함수가 전달된다.
  subscribe(listener: () => void): () => void {
    // 1) this.query.subscribe(listener) -> query.observers 배열에 리스너를 추가한다.
    const cleanup = this.query.subscribe(listener);

    // 2) 아직 한 번도 안 가져왔으면 query.fetch() 트리거
    // query.fetch() -> setState, notify
    // notify() -> observers 배열 순회, 리스너(onStoreChange) 호출
    if (this.query.state.data === undefined) {
      this.query.fetch();
    }
    // 3) cleanup 반환
    return cleanup;
  }

  // 현재 결과 스냅샷 (data/status/isFetching ...)
  getResult(): QueryState<T> {
    // TODO: this.query.state 기반으로 반환 (지금은 그대로 패스해도 OK)
    return this.query.state;
  }
}