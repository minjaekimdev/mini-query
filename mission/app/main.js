/**
 * 🎯 이 파일만 수정해요! (api.js = 가짜 서버, ui.js = 렌더 헬퍼는 제공)
 *
 * React 없이 "데이터를 가져와서 화면에 보여주는" 코드를 직접 작성해요.
 * React 사용자라면: 지금 작성하는 패턴은 useState 3개 + useEffect(fetch, [])의
 * 그 "표준 패턴"과 정확히 같아요. 대응표는 mission/README.md에 있어요.
 *
 * ⚠️ 원칙: 방어 코드 없이, 가장 흔하고 단순한 방식으로 쓰세요.
 *    우아하게 만들면 고통이 안 보여요. 고통이 이 미션의 목적이에요. 😈
 */

// ─────────────────────────────────────────────────────────────
// 화면 요소 참조 (제공)
// ─────────────────────────────────────────────────────────────
const sidebarListEl = document.querySelector("#sidebar .list");
const mainListEl = document.querySelector("#main-panel .list");
const paginationListEl = document.querySelector("#pagination .list");
const likesListEl = document.querySelector("#likes .list");

/* ============================================================
 * 미션 1. 사이드바 — 데이터를 가져와서 보여주기
 * React로 치면: useState 3개 + useEffect(fetch, [])
 * ============================================================ */
const sidebar = { posts: null, isLoading: false, error: null };

function renderSidebar() {
  renderList(sidebarListEl, sidebar);
}

// useEffect에 들어가는 로직과 같다. (renderSidebar로 렌더한 뒤 useEffect로 부수효과 처리)
async function mountSidebar() {
  // TODO 1-1: isLoading = true 로 바꾸고 renderSidebar() — 이렇게 해야 스피너가 보여요
  sidebar.isLoading = true;
  renderSidebar();

  // TODO 1-2: api.getPosts() 호출 (try / catch / finally)
  // TODO 1-3: 성공하면 sidebar.posts 에 저장, 실패하면 sidebar.error 에 저장
  // TODO 1-4: finally 에서 isLoading = false 후 renderSidebar()
  try {
    const posts = await fetchPostsCached();
    sidebar.posts = posts;
  } catch (error) {
    sidebar.error = error;
  } finally {
    sidebar.isLoading = false;
    renderSidebar();
  }
}

// 컴포넌트 재마운트 시뮬레이션용: unmount되면 상태도 사라진다 (제공)
function unmountSidebar() {
  sidebar.posts = null;
  sidebar.isLoading = false;
  sidebar.error = null;
  renderSidebar();
}

document
  .querySelector('[data-action="remount-sidebar"]')
  .addEventListener("click", async () => {
    // QUESTION: 이벤트 핸들러인데 await을 붙이는 이유가 뭘까?
    unmountSidebar();
    await mountSidebar();
  });

/* ============================================================
 * 미션 2. 메인 패널 — 같은 데이터를 보여주는 "컴포넌트" 하나 더
 * 힌트: 미션 1의 코드를 복사해서 붙여넣어보세요. 바로 이 복붙이 첫 고통이에요.
 * ============================================================ */
const mainPanel = { posts: null, isLoading: false, error: null };

function renderMain() {
  renderList(mainListEl, mainPanel);
}

async function mountMain() {
  // TODO 미션 2: 미션 1과 똑같은 패턴으로 api.getPosts()를 가져와 보여주세요.

  mainPanel.isLoading = true;
  renderMain();

  try {
    const posts = await api.getPosts();
    mainPanel.posts = posts;
  } catch (error) {
    mainPanel.error = error;
  } finally {
    mainPanel.isLoading = false;
    renderMain();
  }
}

/* ============================================================
 * 미션 3. 나갔다 돌아오기 — 탭 이탈 후 복귀 시 다시 fetch
 * (🔄 재마운트 버튼은 미션 1 아래에 이미 연결돼 있어요. 클릭해서 관찰하세요.)
 * ============================================================ */
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  // TODO 3-1: 사이드바와 메인 패널을 다시 불러오세요 (mountSidebar(), mountMain())
  // 힌트: 위에서 만든 함수를 그대로 재사용하면 돼요.
  mountSidebar();
  mountMain();
  //       재사용이 편하다는 게 아니라, "재사용할수록 요청이 계속 나간다"는 게 포인트예요.
});

/* ============================================================
 * 미션 4. 페이지네이션 — 레이스 컨디션 체감
 * 가짜 서버: 1페이지는 1.2초, 2·3페이지는 0.3초 걸려요.
 * ============================================================ */
const pagination = { posts: null, isLoading: false, error: null };

function renderPagination() {
  renderList(paginationListEl, pagination);
}

async function loadPage(page) {
  // TODO 4-1: isLoading = true 로 바꾸고 renderPagination()
  pagination.isLoading = true;
  renderPagination();

  // TODO 4-2: api.getPosts({ page }) 호출 (try / catch / finally)
  // TODO 4-3: 성공하면 pagination.posts 에 저장, 실패하면 pagination.error 에 저장
  //           finally 에서 isLoading = false 후 renderPagination()
  try {
    pagination.posts = await api.getPosts({ page });
  } catch (error) {
    pagination.error = error;
  } finally {
    pagination.isLoading = false;
    renderPagination();
  }
  // ⚠️ 일부러 아무 방어도 하지 말고 "가장 단순한" 코드로 쓰세요.
  //    방어가 없어야 미션 4의 고통(레이스 컨디션)이 보여요.
}

// 페이지 버튼 연결 (제공)
document.querySelectorAll("#pagination .page-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const page = Number(btn.dataset.page);
    document
      .querySelectorAll("#pagination .page-buttons button")
      .forEach((b) => b.classList.toggle("active", b === btn));
    loadPage(page);
  });
});

/* ============================================================
 * 미션 5. 좋아요 — 데이터를 바꿔보기 (동기화/무효화 체감)
 * ============================================================ */
const likes = { posts: null, isLoading: false, error: null };

function renderLikes() {
  // TODO 5-1: renderList에 onLike 콜백을 함께 넘겨야 해요.
  //   지금은 상태만 넘겨서 "좋아요 버튼 없는" 목록이 그려져요.
  //   renderList(likesListEl, { ...likes, onLike: (postId) => { ... } })
  renderList(likesListEl, {
    ...likes,
    onLike: async (postId) => {
      await api.toggleLike(postId);
      await mountLikes();
    },
  });
}

async function mountLikes() {
  // TODO 5-2: 데이터를 가져와서 renderLikes()로 그려주세요 (미션 1과 같은 패턴).
  // TODO 5-3: onLike 안에서는:
  //   1) api.toggleLike(postId)   — 서버의 "원본"이 바뀌어요
  //   2) 이 패널만 다시 가져와서 그리기
  //   ⚠️ 사이드바/메인 패널은 건드리지 마세요. 그게 관찰 포인트예요!
  likes.isLoading = true;
  renderLikes();

  try {
    likes.posts = await api.getPosts();
  } catch (error) {
    likes.error = error;
  } finally {
    likes.isLoading = false;
    renderLikes();
  }
}

/* ============================================================
 * 미션 6 (도전). 모듈 레벨 캐시 — 직접 고쳐보기, 그리고 벽 만나기
 *
 * 위 미션들의 고통의 근원은 "컴포넌트마다 복사본을 따로 들고 있다"는 것.
 * 이제 모듈(전역) 레벨에 캐시를 하나 두고 고쳐보세요.
 *
 *   const cache = new Map();     // queryKey → 데이터
 *   const inflight = new Map();  // queryKey → 진행 중 Promise
 *
 *   async function fetchPostsCached(queryKey) {
 *     // 1) cache에 있으면 → 즉시 반환 (요청 0회)
 *     // 2) inflight에 있으면 → 그 Promise를 그대로 반환 (요청 공유 = dedup)
 *     // 3) 둘 다 없으면 → fetch 시작, inflight에 등록,
 *     //    끝나면 cache에 저장 + inflight에서 제거
 *   }
 *
 * 그리고 각 mount 함수가 이 함수를 쓰도록 바꿔보세요.
 * 좋아요(미션 5) 후에는: cache.delete(queryKey) 하고 다시 fetch → "무효화"의 시작점.
 *
 * 구현하다 만나게 될 질문들 (정답은 docs와 steps에 있어요):
 *   - 캐시가 언제 "오래됐다(stale)"고 판단할 수 있을까? (dataUpdatedAt?)
 *   - 무효화 후, 그 데이터를 보고 있는 다른 패널은 어떻게 알까?
 *     → 알림(notify)이 필요하다 → 누가 누구를 구독하지? (Step 1 옵저버!)
 *   - 키가 ["/posts", 2] 처럼 배열·객체면 Map 키는 어떻게 만들지? (Step 1 hashKey!)
 *   - "탭 복귀 시 무조건 재요청"과 "캐시 있으면 스킵"을 절충하려면? (Step 4 staleTime!)
 * ============================================================ */

const cache = new Map();
const inflight = new Map();

async function fetchPostsCached(queryKey) {
  const parsedQueryKey = JSON.stringify(queryKey);
  if (cache.has(parsedQueryKey)) {
    return cache.get(parsedQueryKey);
  }
  if (inflight.has(parsedQueryKey)) {
    return inflight.get(parsedQueryKey);
  }

  const promise = api.getPosts(queryKey);
  inflight.set(parsedQueryKey, promise);

  // fetch가 끝나면 (프로미스가 이행되면) cache에 저장, inflight에서 제거
  const result = await promise;
  console.log(result);
  cache.set(parsedQueryKey, result);
  inflight.delete(parsedQueryKey);

  return result;
}

/* ============================================================
 * 초기 실행 (제공) — 페이지가 열리면 각 "컴포넌트"가 마운트된다
 * ============================================================ */
renderSidebar();
renderMain();
renderPagination();
renderLikes();
mountSidebar();
mountMain();
loadPage(1);
mountLikes();
