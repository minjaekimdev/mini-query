// lib/QueryObserver.ts
export class QueryObserver<T = unknown> {
  private client: QueryClient;
  private options: { queryKey: QueryKey; queryFn: () => Promise<T> };
  private query!: Query<T>;

  constructor(client: QueryClient, options: QueryObserver<T>["options"]) {
    // options 저장, cache.build로 query 확보
  }

  // 외부(다음 Step의 React)가 구독하는 진입점.
  // query를 구독하고, 필요하면 첫 fetch를 트리거한 뒤, cleanup을 반환
  subscribe(listener: () => void): () => void {
    // 1) this.query.subscribe(listener)
    // 2) 아직 한 번도 안 가져왔으면 query.fetch() 트리거
    // 3) cleanup 반환
  }

  // 현재 결과 스냅샷 (data/status/isFetching ...)
  getResult(): QueryState<T> {
    // TODO: this.query.state 기반으로 반환 (지금은 그대로 패스해도 OK)
  }
}