/**
 * ✅ 참고용 완성 코드 (미션 1~5만 완성한 상태)
 *
 * ❗미션 전에 열면 재미가 반으로 줄어요. 미션을 끝낸 뒤 자기 코드와 비교하는 용도예요.
 *   비교하려면 index.html에서 <script src="main.js"></script>를
 *   <script src="main.reference.js"></script>로 잠시 바꿔서 실행해보세요.
 *   (확인 후에는 꼭 main.js로 되돌려주세요!)
 *
 * 이 코드는 미션에서 요구한 대로 "가장 단순하고 방어 없는" 패턴이에요.
 * 그래서 여전히 고통은 그대로예요: 중복 요청, 캐시 없음, 레이스 컨디션, 동기화 실패.
 * — 이 고통들을 해결하는 게 바로 steps 1~7에서 만들 mini-query예요.
 *
 * (미션 6 — 모듈 레벨 캐시 도전 — 의 정답은 일부러 제공하지 않아요.
 *  그 정답이 곧 mini-query니까요. 직접 도전해보세요!)
 */

// ─────────────────────────────────────────────────────────────
// 화면 요소 참조
// ─────────────────────────────────────────────────────────────
const sidebarListEl = document.querySelector("#sidebar .list");
const mainListEl = document.querySelector("#main-panel .list");
const paginationListEl = document.querySelector("#pagination .list");
const likesListEl = document.querySelector("#likes .list");

// ─────────────────────────────────────────────────────────────
// 미션 1. 사이드바
// ─────────────────────────────────────────────────────────────
const sidebar = { posts: null, isLoading: false, error: null };

function renderSidebar() {
  renderList(sidebarListEl, sidebar);
}

async function mountSidebar() {
  sidebar.isLoading = true;
  renderSidebar();
  try {
    sidebar.posts = await api.getPosts();
    sidebar.error = null;
  } catch (e) {
    sidebar.error = e;
  } finally {
    sidebar.isLoading = false;
    renderSidebar();
  }
}

function unmountSidebar() {
  sidebar.posts = null;
  sidebar.isLoading = false;
  sidebar.error = null;
  renderSidebar();
}

document
  .querySelector('[data-action="remount-sidebar"]')
  .addEventListener("click", async () => {
    unmountSidebar();
    await mountSidebar();
  });

// ─────────────────────────────────────────────────────────────
// 미션 2. 메인 패널 (미션 1의 복붙 — 중복 요청의 시작)
// ─────────────────────────────────────────────────────────────
const mainPanel = { posts: null, isLoading: false, error: null };

function renderMain() {
  renderList(mainListEl, mainPanel);
}

async function mountMain() {
  mainPanel.isLoading = true;
  renderMain();
  try {
    mainPanel.posts = await api.getPosts();
    mainPanel.error = null;
  } catch (e) {
    mainPanel.error = e;
  } finally {
    mainPanel.isLoading = false;
    renderMain();
  }
}

// ─────────────────────────────────────────────────────────────
// 미션 3. 탭 복귀 시 전부 다시 fetch — 캐시가 없으니 당연한(?) 흐름
// ─────────────────────────────────────────────────────────────
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  mountSidebar();
  mountMain();
});

// ─────────────────────────────────────────────────────────────
// 미션 4. 페이지네이션 (방어 없음 — 레이스 컨디션 재현용)
// ─────────────────────────────────────────────────────────────
const pagination = { posts: null, isLoading: false, error: null };

function renderPagination() {
  renderList(paginationListEl, pagination);
}

async function loadPage(page) {
  pagination.isLoading = true;
  renderPagination();
  try {
    pagination.posts = await api.getPosts({ page });
    pagination.error = null;
  } catch (e) {
    pagination.error = e;
  } finally {
    pagination.isLoading = false;
    renderPagination();
  }
}

document.querySelectorAll("#pagination .page-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const page = Number(btn.dataset.page);
    document
      .querySelectorAll("#pagination .page-buttons button")
      .forEach((b) => b.classList.toggle("active", b === btn));
    loadPage(page);
  });
});

// ─────────────────────────────────────────────────────────────
// 미션 5. 좋아요 (이 패널만 갱신 — 다른 패널은 옛날 데이터 그대로)
// ─────────────────────────────────────────────────────────────
const likes = { posts: null, isLoading: false, error: null };

function renderLikes() {
  renderList(likesListEl, {
    ...likes,
    onLike: async (postId) => {
      await api.toggleLike(postId); // 서버의 원본이 바뀐다
      await mountLikes(); // 그리고 "이 패널만" 다시 가져온다
    },
  });
}

async function mountLikes() {
  likes.isLoading = true;
  renderLikes();
  try {
    likes.posts = await api.getPosts();
    likes.error = null;
  } catch (e) {
    likes.error = e;
  } finally {
    likes.isLoading = false;
    renderLikes();
  }
}

// ─────────────────────────────────────────────────────────────
// 초기 실행
// ─────────────────────────────────────────────────────────────
renderSidebar();
renderMain();
renderPagination();
renderLikes();
mountSidebar();
mountMain();
loadPage(1);
mountLikes();
