// lib/utils.test.ts
import { describe, it, expect } from 'vitest'; // Jest 사용 시 'vitest' import만 제거하세요.
import { hashKey, QueryKey } from './utils';

describe('hashKey', () => {
  it('동일한 기본형 타임 요소가 포함된 QueryKey는 같은 문자열을 반환해야 한다', () => {
    const key1: QueryKey = ['users', 1, { status: 'active' }];
    const key2: QueryKey = ['users', 1, { status: 'active' }];

    expect(hashKey(key1)).toBe(hashKey(key2));
  });

  it('객체 키의 순서만 다른 경우 같은 문자열로 직렬화되어야 한다', () => {
    const key1: QueryKey = ['todos', { page: 1, sort: 'asc' }];
    const key2: QueryKey = ['todos', { sort: 'asc', page: 1 }];

    expect(hashKey(key1)).toBe(hashKey(key2));
  });

  it('중첩된 객체의 키 순서도 정렬되어 동일하게 처리되어야 한다', () => {
    const key1: QueryKey = ['posts', { filter: { b: 2, a: 1 } }];
    const key2: QueryKey = ['posts', { filter: { a: 1, b: 2 } }];

    expect(hashKey(key1)).toBe(hashKey(key2));
  });

  it('QueryKey 내부 배열의 요소를 순서대로 유지가 되어야 한다 (순서가 다르면 다른 Key)', () => {
    const key1: QueryKey = ['users', 'list'];
    const key2: QueryKey = ['list', 'users'];

    expect(hashKey(key1)).not.toBe(hashKey(key2));
  });

  it('function이나 undefined가 키/값에 포함되어도 결과에서 제외되어 영향이 없어야 한다', () => {
    const dummyFn = () => {};

    const key1: QueryKey = ['users', { id: 10, queryFn: dummyFn, extra: undefined }];
    const key2: QueryKey = ['users', { id: 10 }];

    expect(hashKey(key1)).toBe(hashKey(key2));
  });

  it('null 및 primitive 값들을 올바르게 처리해야 한다', () => {
    const key: QueryKey = ['test', null, true, 123, 'string'];

    expect(hashKey(key)).toBe('["test",null,true,123,"string"]');
  });
});