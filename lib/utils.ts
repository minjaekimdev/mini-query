// lib/utils.ts
export type QueryKey = readonly unknown[];

// 배열 queryKey를 결정적 문자열로 변환
// 힌트: JSON.stringify의 replacer로 객체 키를 정렬하면 순서 무관해져요
export function hashKey(queryKey: QueryKey): string {
  // TODO
  // 배열을 재귀적으로 순회하며 queryFn이나 undefined가 키에 섞여 있다면 해당 값을 제외시켜야 한다.
  // 객체 키의 순서만 다른 경우 정렬하여 같은 값으로 취급되어야 한다.
  return JSON.stringify(queryKey, (key, value) => {
    // 배열과 객체는 모두 object 타입으로 처리되므로 배열을 먼저 걸러준다.
    if (typeof value === 'function') {
      return undefined;
    }

    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value).sort().reduce((acc, key) => {
        acc[key] = value[key];
        return acc;
      }, {} as Record<string, unknown>);
    }

    return value;
  });
}
