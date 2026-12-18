import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { InviteGate, InviteSignupPage } from "./pages/InvitePages";
import { admit, finishSocialLogin } from "@/lib/social-login";
import { JoinPage } from "./pages/JoinPage";
import { INVITE_PARAM, inviteCodeFrom } from "./lib/invites";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase, configured } from "@/lib/supabase";
import { previewUser } from "@/lib/demo";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";
import { UploadQueueProvider } from "@/lib/upload-queue";
import { UploadQueueTray } from "@/components/materials/UploadQueueTray";
import { RecordingProvider } from "@/components/recording/RecordingProvider";
import { Icon } from "@/components/icons";
import { ErrorNotice, HomeSkeleton, LoadingState } from "@/components/common";
import { WorkspaceShell as Shell } from "@/components/WorkspaceShell";
import { ShellPresence } from "@/lib/shell-presence";
import {
  LandingPage,
  SignupPage,
  InfoPage,
  FeatureTourPage,
  PricingPage,
  PublicFrame,
} from "@/pages/PublicPages";
import { legacyRedirect } from "@/lib/legacy-routes";

/** 예전 주소를 받는 라우트 조각(`/r/:researchId/` 뒤). 이동 규칙은 lib/legacy-routes.ts */
const LEGACY_RESEARCH_PATHS = [
  "settings",
  "writing/:documentId?",
  "materials/:materialId?",
  "planning",
  "folders/:folderId",
  "questions/:itemId",
  "decisions/:itemId",
] as const;

function LegacyRedirect() {
  const location = useLocation();
  const target = legacyRedirect(location.pathname, location.search);
  return <Navigate to={target ?? "/r"} replace />;
}

/**
 * 배포본에서는 사이트 뿌리(`/`)가 소개 사이트(intro-site/)이고, 앱은 `/app`으로 다시 씁니다
 * (scripts/prepare-public-pages.mjs가 앱 틀에 표시를 넣음). 앱 안에서 `/`로 이동하면 소개 사이트를
 * 새로 불러옵니다. 개발 서버·e2e 빌드에는 표시가 없어 예전 첫 화면(LandingPage)을 그대로 씁니다.
 */
const ROOT_IS_INTRO =
  typeof document !== "undefined" &&
  !!document.querySelector('meta[name="margin-root-intro"]');

function RootPage({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (ROOT_IS_INTRO) window.location.replace("/");
  }, []);
  return ROOT_IS_INTRO ? <InitialLoading /> : <LandingPage signedIn={signedIn} />;
}

/** 예전 주소면 새 주소로 옮기고, 아니면 지금 화면을 그대로 띄웁니다(할 일·피드백 한 건 → 항목 상세). */
function LegacyOr({ children }: { children: ReactNode }) {
  const location = useLocation();
  const target = legacyRedirect(location.pathname, location.search);
  return target ? <Navigate to={target} replace /> : children;
}

import { DocsPage } from "@/pages/docs/DocsPage";
import { DocTabsFrame } from "@/pages/docs/OpenTabs";
import { isHomeEntry } from "@/lib/entry-route";
import { isWorkspaceShellPath } from "@/lib/page-title";
import { Button } from "@/components/ui/button";
import { FlowRoute, HomeRoute } from "@/variants/routes";
import { LoginPage, ResearchSelectPage } from "@/pages/AuthPages";
const WritingPage = lazy(() =>
  import("@/pages/WritingPage").then((m) => ({ default: m.WritingPage })),
);
const OnboardingPage = lazy(() =>
  import("@/pages/OnboardingPage").then((m) => ({ default: m.OnboardingPage })),
);
const PlanningPage = lazy(() =>
  import("@/pages/PlanningPage").then((m) => ({ default: m.PlanningPage })),
);
const PollPage = lazy(() =>
  import("@/pages/PlanningPage").then((m) => ({ default: m.PollPage })),
);
function ReviewRoute() {
  const { requestId } = useParams(),
    { data } = useWorkspace();
  const q = data.reviews.find((r) => r.id === requestId);
  return q && data.researches.some((r) => r.id === q.researchId) ? (
    <Shell researchOverride={q.researchId}>
      <ReviewDetailPage embedded />
    </Shell>
  ) : (
    <ReviewDetailPage />
  );
}
function PollRoute() {
  const { pollId } = useParams(),
    { data } = useWorkspace(),
    p = data.polls.find((p) => p.id === pollId);
  return p && data.researches.some((r) => r.id === p.researchId) ? (
    <Shell researchOverride={p.researchId}>
      <PollPage />
    </Shell>
  ) : (
    <div className="standalone-page">
      <PollPage />
    </div>
  );
}
const MeetingsPage = lazy(() =>
  import("@/pages/student").then((m) => ({ default: m.MeetingsPage })),
);
const TasksHome = lazy(() =>
  import("@/pages/tasks/TasksHome").then((m) => ({ default: m.TasksHome })),
);
const MaterialsPage = lazy(() =>
  import("@/pages/student").then((m) => ({ default: m.MaterialsPage })),
);
// 부분 시안 비교 화면. 미리보기·개발 서버에서만 엽니다(src/parts).
const PartsLab = lazy(() => import("@/parts/PartsLab"));
const LAB_ENABLED = !configured || import.meta.env.DEV;
const ReviewDetailPage = lazy(() =>
  import("@/pages/reviews").then((m) => ({ default: m.ReviewDetailPage })),
);
function InitialLoading() {
  const location = useLocation();
  if (isHomeEntry(location.pathname, location.search)) return <HomeSkeleton />;
  return (
    <div className="initial-loading">
      <LoadingState />
    </div>
  );
}
function WorkspaceRoutes() {
  const { loading, error, refreshError, refresh } = useWorkspace();
  // 틀이 있으면 틀의 띠(02 §7 순서 1)가 같은 안내를 보여, 여기서는 틀 밖 화면에서만 띄웁니다.
  const [shells, setShells] = useState(0);
  const announceShell = useCallback(
    (delta: 1 | -1) => setShells((count) => count + delta),
    [],
  );
  if (loading) return <InitialLoading />;
  if (error)
    return (
      <div className="connection-error">
        <Icon name="lock" size={30} />
        <h1>{t("기록을 불러오지 못했어요")}</h1>
        <ErrorNotice message={error} retry={() => void refresh()} />
        <p>{t("인터넷 연결과 로그인한 계정을 확인해 주세요.")}</p>
        <Button
          variant="outline"
          onClick={async () => {
            await supabase?.auth.signOut();
          }}
        >
          {t("다른 계정으로 로그인")}
        </Button>
      </div>
    );
  return (
    <ShellPresence value={announceShell}>
      {refreshError && shells === 0 && (
        <aside className="workspace-refresh-notice" role="alert">
          <Icon name="warning" size={19} />
          <div>
            <strong>{t("최신 기록을 불러오지 못했어요")}</strong>
            <p>
              {t(
                "지금 화면과 작성 중인 내용은 그대로 있어요. 연결을 확인한 뒤 다시 불러오세요.",
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refresh()}>
            {t("다시 불러오기")}
          </Button>
        </aside>
      )}
      <Routes>
        <Route
          path="/login"
          element={<LoginPage authenticated={configured} />}
        />
        <Route path="/" element={<RootPage signedIn />} />
        {LAB_ENABLED && (
          <Route
            path="/lab"
            element={
              <Suspense fallback={<LoadingState />}>
                <PartsLab />
              </Suspense>
            }
          />
        )}
        <Route
          path="/r/new"
          element={
            <Suspense fallback={<LoadingState />}>
              <OnboardingPage />
            </Suspense>
          }
        />
        <Route element={<Shell />}>
          <Route path="/r" element={<ResearchSelectPage />} />
          {/* IA v2 예전 주소(01 §3.3): 설정은 창(`?settings=`)으로, 나머지는 새 주소로 넘깁니다. */}
          <Route path="/account" element={<LegacyRedirect />} />
          {LEGACY_RESEARCH_PATHS.map((path) => (
            <Route
              key={path}
              path={`/r/:researchId/${path}`}
              element={<LegacyRedirect />}
            />
          ))}
          <Route path="/r/:researchId/assistant" element={<LegacyRedirect />} />
          <Route path="/r/:researchId" element={<HomeRoute />} />
          {/* IA v2 0단계: 새 메뉴 주소는 지금 화면을 그대로 띄웁니다(10-build-plan §2). */}
          <Route path="/r/:researchId/docs" element={<DocsPage />} />
          <Route
            path="/r/:researchId/docs/w/:documentId"
            element={
              <DocTabsFrame kind="w">
                <WritingPage />
              </DocTabsFrame>
            }
          />
          <Route
            path="/r/:researchId/docs/m/:materialId"
            element={
              <DocTabsFrame kind="m">
                <MaterialsPage />
              </DocTabsFrame>
            }
          />
          {/* 연구 흐름(F1). 예전 시간 조율 탭(`tab=schedule`)은 미팅의 시간 조율 보기로 옮깁니다(07 §4). */}
          <Route
            path="/r/:researchId/flow"
            element={
              <LegacyOr>
                <FlowRoute>
                  <PlanningPage />
                </FlowRoute>
              </LegacyOr>
            }
          />
          <Route
            path="/r/:researchId/meetings/:meetingId?"
            element={<MeetingsPage />}
          />
          {/* 5단계: 피드백 목록·한 건·입력 창은 할 일 화면과 항목 상세, 그 자리의 창으로 옮겼습니다(01 §3.3). */}
          <Route
            path="/r/:researchId/feedback/:feedbackId?"
            element={<LegacyRedirect />}
          />
          {/* 할 일 화면(T1). 예전 추가 주소(`new=1`)는 `new=task`로, 한 건(`full=1` 포함)은 항목 상세로 옮깁니다(01 §3.3). */}
          <Route
            path="/r/:researchId/tasks"
            element={
              <LegacyOr>
                <TasksHome />
              </LegacyOr>
            }
          />
          <Route
            path="/r/:researchId/tasks/:taskId"
            element={<LegacyRedirect />}
          />
          {/* 5단계: 수정 결과는 미팅 목록의 검토 보기와 항목 상세로 옮겼습니다(01 §3.3). */}
          <Route
            path="/r/:researchId/results/:resultId?"
            element={<LegacyRedirect />}
          />
          {/* 5단계: 검토 요청 목록·만들기는 미팅 검토 보기와 그 자리의 창으로 옮겼습니다(01 §3.3). */}
          <Route path="/r/:researchId/reviews" element={<LegacyRedirect />} />
        </Route>
        <Route
          path="/schedule/:pollId"
          element={
            <Suspense fallback={<LoadingState />}>
              <PollRoute />
            </Suspense>
          }
        />
        <Route
          path="/reviews/:requestId"
          element={
            <Suspense fallback={<LoadingState />}>
              <ReviewRoute />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <div className="not-found">
              <h1>{t("페이지를 찾을 수 없어요")}</h1>
              <p>{t("주소가 맞는지 확인해 주세요.")}</p>
              <Button asChild>
                <Link to="/r">{t("내 연구로 이동")}</Link>
              </Button>
            </div>
          }
        />
      </Routes>
    </ShellPresence>
  );
}
export function App() {
  const [session, setSession] = useState<Session | null>(null),
    [ready, setReady] = useState(!configured);
  // 초대 코드를 방금 쓴 계정. 계정 정보가 새로 오기 전에도 다시 묻지 않게 기억합니다.
  const [redeemedUser, setRedeemedUser] = useState("");
  const location = useLocation();
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let mounted = true;
    let stop = () => {};
    // 카카오에서 돌아온 주소라면 로그인을 먼저 마친 뒤에 화면을 정합니다.
    void finishSocialLogin(client).then(() => {
      if (!mounted) return;
      client.auth.getSession().then(({ data }) => {
        if (mounted) {
          setSession(data.session);
          setReady(true);
        }
      });
      const { data } = client.auth.onAuthStateChange((_event, value) => {
        setSession(value);
        setReady(true);
      });
      stop = () => data.subscription.unsubscribe();
    });
    return () => {
      mounted = false;
      stop();
    };
  }, []);
  // 초대 없이 가입한 계정(카카오 포함)을 첫 로그인에서 허용 목록에 넣습니다.
  const userId = session?.user.id ?? "";
  const invitePending = Boolean(
    inviteCodeFrom(session?.user.user_metadata?.invite),
  );
  const [admittedUser, setAdmittedUser] = useState("");
  useEffect(() => {
    if (!supabase || !userId || invitePending) return;
    let live = true;
    void admit(supabase, userId).finally(() => {
      if (live) setAdmittedUser(userId);
    });
    return () => {
      live = false;
    };
  }, [userId, invitePending]);
  const workspaceVisible = !configured || !!session;
  useEffect(() => {
    const path = location.pathname;
    // WorkspaceShell sets the title for its own routes; writing here would overwrite it.
    if (workspaceVisible && isWorkspaceShellPath(path)) return;
    const publicTitles: Record<string, string> = {
      "/features": t("기능 둘러보기"),
      "/pricing": t("플랜"),
      "/guide": t("사용 안내"),
      "/privacy": t("자료와 개인정보"),
    };
    const name =
      publicTitles[path] ??
      (path === "/"
        ? t("흩어진 기록을 모아, 다음 연구가 되도록")
        : path === "/signup"
          ? configured
            ? t("가입")
            : t("가입 과정 미리보기")
          : path === "/login"
            ? t("로그인")
            : path === "/join"
              ? t("연구 초대")
              : path.includes("assistant")
                ? t("연구 도우미")
                : path.includes("settings")
                  ? t("연구 설정")
                  : path === "/account"
                    ? t("계정 설정")
                    : path === "/r/new"
                      ? t("연구 만들기")
                      : path === "/r"
                        ? t("내 연구")
                        : /^\/r\/[^/]+/.test(path)
                          ? path.includes("/meetings")
                            ? t("미팅")
                            : path.includes("/writing")
                              ? t("글쓰기")
                              : path.includes("/tasks")
                                ? t("할 일")
                                : path.includes("/feedback")
                                  ? t("피드백")
                                  : path.includes("/materials")
                                    ? t("자료")
                                    : path.includes("/results")
                                      ? t("수정 결과")
                                      : path.includes("/planning")
                                        ? t("계획과 일정")
                                        : t("연구 홈")
                          : path.startsWith("/reviews")
                            ? t("검토 요청")
                            : path.startsWith("/schedule")
                              ? t("미팅 시간 조율")
                              : t("페이지를 찾을 수 없어요"));
    document.title = t("{name} · 마진", { name });
  }, [location.pathname, workspaceVisible]);
  if (location.pathname === "/") return <RootPage signedIn={!!session} />;
  if (location.pathname === "/signup") {
    if (!configured) return <SignupPage />;
    // 이미 로그인한 계정이 초대 링크를 열면(초대 없이 가입했거나 초대가 만료됐던 경우)
    // 새로 가입하지 않고 그 계정에 초대를 적용합니다.
    const linked = inviteCodeFrom(
      new URLSearchParams(location.search).get(INVITE_PARAM),
    );
    if (!session || !linked) return <InviteSignupPage />;
    if (redeemedUser === session.user.id) return <Navigate to="/r" replace />;
    return (
      <InviteGate
        code={linked}
        onDone={() => setRedeemedUser(session.user.id)}
        onSignOut={() => void supabase?.auth.signOut()}
      />
    );
  }
  // 연구 초대 메일의 수락 주소. 로그인 전후와 아직 허용되지 않은 계정 모두 여기서 이어집니다.
  if (location.pathname === "/join") {
    if (!configured) return <Navigate to="/signup" replace />;
    return <JoinPage session={session} ready={ready} />;
  }
  if (location.pathname === "/features")
    return <FeatureTourPage signedIn={!!session} />;
  if (location.pathname === "/pricing")
    return <PricingPage signedIn={!!session} />;
  if (location.pathname === "/guide" || location.pathname === "/privacy")
    return (
      <InfoPage
        privacy={location.pathname === "/privacy"}
        signedIn={!!session}
      />
    );
  if (
    !(LAB_ENABLED && location.pathname === "/lab") &&
    !/^\/(login|account|r(?:\/[^/]+(?:\/(?:settings|assistant|writing|docs|flow|planning|meetings|feedback|tasks|materials|results|reviews|folders|questions|decisions)(?:\/[^/]+){0,2})?)?|reviews\/[^/]+|schedule\/[^/]+)\/?$/.test(
      location.pathname,
    )
  )
    return (
      <PublicFrame signedIn={!!session} compact>
        <section className="not-found">
          <Icon name="search" size={32} />
          <h1>{t("페이지를 찾을 수 없어요")}</h1>
          <p>{t("주소가 맞는지 확인해 주세요.")}</p>
          <Button asChild>
            <Link to="/">{t("첫 화면으로")}</Link>
          </Button>
        </section>
      </PublicFrame>
    );
  if (!ready) return <InitialLoading />;
  if (configured && !session) {
    if (location.pathname !== "/login")
      return (
        <Navigate
          to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
          replace
        />
      );
    return <LoginPage />;
  }
  // 초대 링크로 가입한 계정은 첫 로그인에서 초대 코드를 써야 기록을 볼 수 있습니다.
  const pendingInvite = inviteCodeFrom(session?.user.user_metadata?.invite);
  if (session && pendingInvite && redeemedUser !== session.user.id)
    return (
      <InviteGate
        code={pendingInvite}
        onDone={() => setRedeemedUser(session.user.id)}
        onSignOut={() => void supabase?.auth.signOut()}
      />
    );
  if (session && !pendingInvite && admittedUser !== session.user.id)
    return <InitialLoading />;
  const user = session
    ? {
        id: session.user.id,
        email: session.user.email ?? "",
        preferences: session.user.user_metadata?.preferences ?? {},
        name:
          session.user.user_metadata?.name ??
          session.user.email?.split("@")[0] ??
          t("사용자"),
      }
    : previewUser;
  return (
    <WorkspaceProvider user={user} mode={configured ? "connected" : "preview"}>
      <UploadQueueProvider>
        {/* 녹음과 자료 업로드는 화면을 옮겨도 이어져요. */}
        <RecordingProvider>
          <WorkspaceRoutes />
          <UploadQueueTray />
        </RecordingProvider>
      </UploadQueueProvider>
    </WorkspaceProvider>
  );
}
