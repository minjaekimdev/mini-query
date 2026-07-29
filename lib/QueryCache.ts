// lib/QueryCache.ts
export class QueryCache {
  private queries = new Map<string, Query>();

  // queryHash로 기존 Query를 찾고, 없으면 만들어서 등록한 뒤 반환
  build<T>(client: QueryClient, options: { queryKey: QueryKey; queryFn: () => Promise<T> }): Query<T> {
    // TODO: get-or-create 패턴
  }

  get(queryHash: string): Query | undefined {
    // TODO
  }

  getAll(): Query[] {
    // TODO (디버깅/검증용)
  }
}
