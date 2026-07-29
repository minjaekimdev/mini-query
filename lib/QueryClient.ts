// lib/QueryClient.ts
export class QueryClient {
  private queryCache: QueryCache;

  constructor(config?: { defaultOptions?: { queries?: { staleTime?: number; gcTime?: number } } }) {
    // queryCache 생성, defaultOptions 저장 (옵션은 Step 4에서 본격 사용)
  }

  getQueryCache(): QueryCache {
    // TODO
  }

  // 캐시에 있으면 그 데이터를, 없으면 undefined
  getQueryData<T>(queryKey: QueryKey): T | undefined {
    // TODO
  }
}
