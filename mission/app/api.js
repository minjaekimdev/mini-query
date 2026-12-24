/**
 * 가짜 API 서버 🏭
 *
 * 실제 네트워크처럼 동작하도록 시뮬레이션해요:
 *   - 응답 지연 (페이지마다 속도가 다르고, 목록 조회는 매번 조금씩 달라요)
 *   - 데이터 변경 (좋아요 → 서버의 원본 데이터가 바뀌어요)
 *   - 네트워크 고장 (콘솔에서 api.simulateError()로 토글)
 *
 * ⚠️ 이 파일은 수정하지 마세요. "서버"는 클라이언트가 마음대로 바꿀 수 없으니까요.
 */
(function () {
  "use strict";

  let requestCount = 0;
  let broken = false;

  // 서버가 소유한 원본 데이터(DB라고 상상해주세요)
  const db = {
    posts: [
      { id: 1, page: 1, likes: 3, title: "서버 상태는 왜 useState와 다를까" },
      { id: 2, page: 1, likes: 1, title: "useEffect로 fetch 하는 코드의 저주" },
      { id: 3, page: 1, likes: 5, title: "옵저버 패턴 10분 요약" },
      { id: 4, page: 2, likes: 2, title: "캐시는 왜 필요한가" },
      { id: 5, page: 2, likes: 0, title: "staleTime과 gcTime의 차이" },
      { id: 6, page: 2, likes: 4, title: "요청 중복 제거(dedup)의 정석" },
      { id: 7, page: 3, likes: 1, title: "레이스 컨디션 방어법" },
      { id: 8, page: 3, likes: 2, title: "캐시 무효화는 왜 어렵다고 하네?" },
      { id: 9, page: 3, likes: 6, title: "structural sharing으로 리렌더 줄이기" },
    ],
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function updateCounter() {
    const el = document.getElementById("request-count");
    if (el) el.textContent = String(requestCount);
  }

  /**
   * 게시글 목록 조회
   * [options]: 대괄호([]) 문법은 매개변수 자체가 선택적이라는 뜻이다.
   * @param {{ page?: number }} [options]
   *   - page 없으면: 전체 목록 (응답 지연 400~900ms, 매번 조금씩 달라요)
   *   - page 있으면: 해당 페이지만. 1페이지는 유독 느리게(1200ms), 2·3페이지는 빠르게(300ms) 응답해요.
   */
  async function getPosts(options) {
    const page = options && options.page;
    const label = page ? "/posts?page=" + page : "/posts";
    const delay = page ? (page === 1 ? 1200 : 300) : 400 + Math.random() * 500;

    requestCount += 1;
    updateCounter();
    console.log("🌐 [서버] GET " + label + " — 약 " + Math.round(delay) + "ms 걸림");

    await sleep(delay);

    if (broken) {
      console.log("💥 [서버] GET " + label + " 실패 (네트워크 고장 시뮬레이션)");
      throw new Error("네트워크가 고장 났어요 (api.simulateError() 상태)");
    }

    const posts = page ? db.posts.filter((p) => p.page === page) : db.posts;
    // 서버가 내려주는 "복사본": 클라이언트가 이걸 마음대로 바꿔도 서버는 모른다
    return posts.map((p) => ({ ...p }));
  }

  /** 좋아요 — 서버의 원본 데이터를 변경한다 (뮤테이션) */
  async function toggleLike(postId) {
    requestCount += 1;
    updateCounter();
    console.log("❤️ [서버] POST /posts/" + postId + "/like");

    await sleep(200);

    const post = db.posts.find((p) => p.id === postId);
    if (!post) throw new Error("404: 게시글 " + postId + " 없음");
    post.likes += 1;
    console.log("   → 서버의 게시글 #" + postId + " 좋아요 수: " + post.likes);
    return { ...post };
  }

  window.api = {
    getPosts,
    toggleLike,
    /** 콘솔에서 호출: 네트워크 고장 시뮬레이션 토글 (한 번 더 부르면 해제) */
    simulateError() {
      broken = !broken;
      console.log(broken ? "💥 네트워크 고장 ON — 이제 GET /posts는 실패해요" : "✅ 네트워크 정상 복구");
    },
  };
})();
