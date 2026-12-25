import { MIN_PASSWORD_LENGTH, PASSWORD_HELP } from "../lib/password-policy";
import { PasswordStrength } from "@/components/PasswordStrength";
import { Input } from "@/components/ui/input";
import {
  BrandMark,
  BrandWordmark,
} from "@/components/brand/Brand";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { useTheme } from "@/lib/theme";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Disclosure } from "@/components/ui/disclosure";
import { t } from "@/lib/i18n";
import { safeNext } from "@/lib/social-login";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { CloudShader } from "@/components/marketing/CloudShader";
import { CoverText, RevealLine } from "@/components/marketing/TextEffects";
import { FooterControls } from "@/components/marketing/FooterControls";
import { FooterGlyphField } from "@/components/marketing/FooterGlyphField";
import { PublicNavigation } from "@/components/marketing/PublicNavigation";
import { TranscriptionDemo } from "@/components/marketing/TranscriptionDemo";
import { LanguageMenu } from "@/components/LanguageMenu";
import {
  DEMO_STEPS,
  DemoSceneView,
  EvidenceSection,
  IntroDemo,
  IntroDemoProvider,
  ReviewRoles,
  type DemoScene,
} from "@/components/marketing/IntroDemo";
import { StartGlow } from "@/components/marketing/MarketingEffects";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@montage-ui/core";
import { configured } from "@/lib/supabase";
import { signupInputProblem } from "@/lib/invites";
import { GuideReplay } from "@/components/GuideReplay";
import { PRIVATE_BY_DEFAULT, PROFESSOR_VISIBILITY } from "@/lib/sharing-copy";
import { TextLink } from "@/components/common";
import { CONTACT_MAILTO } from "@/lib/contact";

/** 히어로 제목 등장(최대 600ms)이 끝난 뒤에 시작 버튼 강조를 돌립니다. */
const HERO_SETTLE_MS = 700;

type FaqItem = readonly [question: string, answer: string];

/** 소개 화면의 자주 묻는 질문: 쓰기 전에 알아야 할 것 */
const INTRO_FAQ: readonly FaqItem[] = [
  [
    t("AI 없이도 사용할 수 있나요?"),
    t(
      "네. 메모, 피드백, 수정 방법, 할 일, 검토 요청은 모두 직접 쓸 수 있어요. AI는 직접 요청할 때만 실행되고, 직접 고른 AI 제안만 기록에 들어가요.",
    ),
  ],
  [
    t("교수님께는 어디까지 보이나요?"),
    `${PROFESSOR_VISIBILITY} ${t("개인 메모, AI 대화, 선택하지 않은 AI 제안은 보이지 않아요.")}`,
  ],
  [
    t("어떻게 가입하나요?"),
    configured
      ? t("초대 없이 이메일이나 카카오로 가입할 수 있어요.")
      : t("현재는 가입 과정을 미리 볼 수 있어요."),
  ],
];

/** 사용 안내의 자주 묻는 질문: 쓰는 중에 생기는 것 */
const GUIDE_FAQ: readonly FaqItem[] = [
  [
    t("동료와 함께 쓰려면 어떻게 하나요?"),
    t(
      "연구 설정에서 초대 링크를 만들어 동료에게 전달해 주세요. 동료가 수락하면 공동 기록과 할 일, 일정 조율을 함께 쓸 수 있어요. 개인 메모와 AI 대화는 자동으로 공개되지 않아요.",
    ),
  ],
  [
    t("AI 제안을 선택하면 할 일이 끝나나요?"),
    t(
      "아니요. 선택한 방법은 할 일에 추가할 수 있어요. 할 일을 끝냈다는 표시는 직접 해요.",
    ),
  ],
  [
    t("버전은 언제 생기나요?"),
    t(
      "저장만으로는 버전이 생기지 않아요. 비교하고 싶은 시점에 ‘지금 버전 남기기’로 직접 남겨요.",
    ),
  ],
  [
    t("검토 링크를 만들면 교수님께 바로 가나요?"),
    t("아니요. 링크만 만들어져요. 복사해서 교수님께 직접 전달해 주세요."),
  ],
  [
    t("다시 고치면 이전 검토는 사라지나요?"),
    t(
      "아니요. 보낸 설명, 파일, 교수님 검토 의견은 그때 그대로 남아요. 고친 항목에 다시 확인을 요청하면 2차, 3차 검토로 따로 쌓여요.",
    ),
  ],
];

function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className="lp-faq-list">
      {items.map(([question, answer]) => (
        <Disclosure
          key={question}
          summary={
            <>
              {question}
              <Icon name="plus" size={18} />
            </>
          }
        >
          <p>{answer}</p>
        </Disclosure>
      ))}
    </div>
  );
}
function ResearchMark({ small = false }: { small?: boolean }) {
  return <BrandMark className={`lp-mark ${small ? "lp-mark-small" : ""}`} />;
}
export function PublicFrame({
  children,
  compact = false,
  signedIn = false,
}: {
  children: ReactNode;
  compact?: boolean;
  signedIn?: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  // 맨 위에서는 평평한 막대, 스크롤하면 가운데 떠 있는 유리 알약(디자인 시스템 '패딩'과 같은 방식)
  const [floating, setFloating] = useState(false);
  const location = useLocation();
  const [params] = useSearchParams();
  // 검토 링크로 로그인·가입 화면에 온 교수님이 위·아래의 로그인·가입 링크를 눌러도
  // 그 검토로 돌아오게 합니다. 그냥 가입하면 연구 만들기 화면부터 나와요(07 3-1의 7).
  const reviewNext = safeNext(params.get("next"));
  const returnTo = reviewNext.startsWith("/reviews/")
    ? `?next=${encodeURIComponent(reviewNext)}`
    : "";
  useEffect(() => {
    if (menu) header.current?.querySelector<HTMLButtonElement>(".lp-nav-trigger")?.focus();
  }, [menu]);
  useEffect(() => {
    const onScroll = () => setFloating(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!location.hash) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(decodeURIComponent(location.hash.slice(1)))
        ?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);
  return (
    <div
      className={`public-site lp-site ${compact ? "public-compact lp-compact" : ""}`}
    >
      <a className="skip-link" href="#public-main">
        {t("본문으로 이동")}
      </a>
      <header
        ref={header}
        className="lp-header"
        data-floating={floating || undefined}
        onKeyDown={(event) => {
          if (!menu || event.key !== "Escape" || event.defaultPrevented) return;
          event.preventDefault();
          setMenu(false);
          menuButton.current?.focus();
        }}
      >
        <div className="lp-nav-shell">
          <Link to="/" className="lp-brand" aria-label={t("마진(Margin) 홈")}>
            <ResearchMark small />
            <BrandWordmark />
          </Link>
          <PublicNavigation
            open={menu}
            signedIn={signedIn}
            returnTo={returnTo}
            onNavigate={() => setMenu(false)}
          />
          <div className="lp-nav-actions">
            {/* 지금 보고 있는 화면으로 가는 단추는 두지 않아요. 로그인 화면의 파란 단추는 양식 안에 하나뿐이에요. */}
            {!signedIn && location.pathname !== "/login" && (
              <Link className="lp-login" to={`/login${returnTo}`}>
                {t("로그인")}
              </Link>
            )}
            {/* 첫 화면에는 파란 단추가 하나(히어로)뿐이에요. 스크롤해 머리가 떠오르면 그때 파랗게 바뀌어요. */}
            {(signedIn || location.pathname !== "/signup") && (
              <Button asChild variant={compact || !floating ? "outline" : "default"}>
                <Link to={signedIn ? "/r" : `/signup${returnTo}`}>
                  {signedIn ? t("내 연구 열기") : t("시작하기")}
                </Link>
              </Button>
            )}
            <button
              ref={menuButton}
              type="button"
              className="lp-menu-toggle"
              aria-label={t("메뉴")}
              aria-controls="public-navigation"
              aria-expanded={menu}
              onClick={() => setMenu((open) => !open)}
            >
              <Icon name={menu ? "close" : "menu"} size={22} />
            </button>
          </div>
        </div>
      </header>
      <main id="public-main">{children}</main>
      <footer className="lp-footer" id="footer">
        <FooterGlyphField />
        <div className="lp-footer-inner">
          <div className="lp-footer-intro">
            <Link className="lp-brand" to="/" aria-label={t("마진(Margin) 홈")}>
              <ResearchMark />
              <BrandWordmark />
            </Link>
            <p>
              {t("미팅 기록과 피드백, 할 일, 원고 버전을")}
              <br />
              {t("연구별로 정리해요.")}
            </p>
            <Link className="lp-footer-start" to={signedIn ? "/r" : "/signup"}>
              {signedIn ? t("내 연구 열기") : t("시작하기")}
            </Link>
          </div>
          <div className="lp-footer-columns">
            <div>
              <h3>{t("서비스")}</h3>
              <Link to="/">{t("서비스 소개")}</Link>
              <Link to="/features">{t("주요 기능")}</Link>
              <Link to="/pricing">{t("플랜")}</Link>
              <a href={CONTACT_MAILTO}>{t("문의")}</a>
              <Link to={signedIn ? "/r" : "/login"}>
                {signedIn ? t("내 연구") : t("로그인")}
              </Link>
            </div>
            <div>
              <h3>{t("기능")}</h3>
              <Link to="/features?view=meeting">{t("미팅과 기록")}</Link>
              <Link to="/features?view=ai">{t("AI와 수정 방법")}</Link>
              <Link to="/features?view=writing">{t("작성과 버전 비교")}</Link>
              <Link to="/features?view=review">{t("교수 검토")}</Link>
            </div>
            <div>
              <h3>{t("도움말")}</h3>
              <Link to="/guide">{t("사용 안내")}</Link>
              <Link to="/guide#questions">{t("자주 묻는 질문")}</Link>
              <Link to="/privacy">{t("자료와 개인정보")}</Link>
              {/* 서비스 밖의 별도 페이지(디자인 시스템 문서)라 라우터 링크가 아닌 일반 링크 */}
              <a href="/design-system.html">{t("패딩 디자인 시스템")}</a>
              <Link to={`/signup${returnTo}`}>
                {configured ? t("가입하기") : t("가입 과정 미리보기")}
              </Link>
            </div>
          </div>
          <div className="lp-footer-bottom">
            <span>
              © {new Date().getFullYear()} {t("마진")}
            </span>
            <span>{t("흩어진 기록을 모아, 다음 연구가 되도록")}</span>
            <div className="lp-footer-settings">
              <LanguageMenu className="language-segments-in-footer" />
              <FooterControls />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
export function LandingPage({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <IntroDemoProvider>
      <Landing signedIn={signedIn} />
    </IntroDemoProvider>
  );
}

function Landing({ signedIn }: { signedIn: boolean }) {
  const { resolvedTheme } = useTheme();
  const showDemo = () => {
    const demo = document.getElementById("demo");
    demo?.scrollIntoView({ block: "start" });
    demo?.focus({ preventScroll: true });
  };
  return (
    <PublicFrame signedIn={signedIn}>
      <section className="lp-hero">
        <div className="lp-hero-copy">
          <p className="lp-hero-intro">
            <ResearchMark small />
            {t("논문 지도를 위한 연구 공간")}
          </p>
          <h1>
            <RevealLine>{t("흩어진 기록을 모아,")}</RevealLine>
            <br />
            <RevealLine delay={0.12}>
              <CoverText>{t("다음 연구가 되도록")}</CoverText>
            </RevealLine>
          </h1>
          <p>{t("교수님이 남긴 피드백을 할 일로 정리하고, 원고를 어디서 왜 고쳤는지 남겨요.")}</p>
          <div className="lp-hero-actions">
            <StartGlow delay={HERO_SETTLE_MS}>
              <Button asChild size="lg">
                <Link to={signedIn ? "/r" : "/signup"}>
                  {signedIn ? t("내 연구 열기") : t("시작하기")}
                </Link>
              </Button>
            </StartGlow>
            <Button size="lg" variant="outline" onClick={showDemo}>
              {t("예시로 둘러보기")}
            </Button>
          </div>
        </div>
        <div className="lp-hero-stage">
          <CloudShader
            className="lp-cloud"
            speed={0.35}
            count={3}
            cloudColor={resolvedTheme === "dark" ? "#24334a" : "#f8fbff"}
            skyTopColor={resolvedTheme === "dark" ? "#080d1a" : "#72afea"}
            skyBottomColor={resolvedTheme === "dark" ? "#121d30" : "#d6eafe"}
            sunIntensity={0}
          />
          <IntroDemo />
        </div>
      </section>
      <TranscriptionDemo />
      <section className="lp-section lp-evidence-section" id="evidence">
        <div className="lp-section-heading">
          <h2>
            {t("바뀐 문장 옆에")}
            <br />
            {t("고친 이유가 남아요")}
          </h2>
          <p>{t("버전은 저장과 따로, 비교하고 싶은 시점에 직접 남겨요.")}</p>
        </div>
        <EvidenceSection />
        <Link className="lp-section-link" to="/features?view=writing">
          {t("원고 작성 자세히 보기")}
        </Link>
      </section>
      <section className="lp-section lp-roles-section" id="review">
        <div className="lp-section-heading">
          <h2>
            {t("교수님께는")}
            <br />
            {t("검토할 것만 보여요")}
          </h2>
          <p>{PROFESSOR_VISIBILITY}</p>
        </div>
        <ReviewRoles />
        <Link className="lp-section-link" to="/features?view=review">
          {t("교수 검토 자세히 보기")}
        </Link>
      </section>
      <section className="lp-section lp-trust" id="privacy-ai">
        <div className="lp-section-heading">
          <h2>
            {t("내 기록과 AI는")}
            <br />
            {t("이렇게 다뤄요")}
          </h2>
          <Link className="lp-section-link" to="/privacy">
            {t("자료와 개인정보 보기")}
          </Link>
        </div>
        <dl className="lp-trust-list">
          <div>
            <dt>
              <Icon name="lock" size={20} />
              {t("기본은 나만 보기")}
            </dt>
            <dd>{PRIVATE_BY_DEFAULT}</dd>
          </div>
          <div>
            <dt>
              <Icon name="sparkles" size={20} />
              {t("AI는 요청할 때만")}
            </dt>
            <dd>
              {t("AI는 직접 요청할 때만 실행되고, 직접 고른 제안만 기록에 들어가요. 원문, AI 제안, 확인할 가정을 나눠 보여 줘요.")}
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="check-circle" size={20} />
              {t("결정은 사람이")}
            </dt>
            <dd>
              {t("제안을 골라도 할 일이 끝나거나 원고가 바뀌지 않아요. 할 일 완료와 교수님 검토 의견도 따로 남아요.")}
            </dd>
          </div>
        </dl>
      </section>
      <section className="lp-section lp-faq" id="faq">
        <div>
          <h2>
            {t("자주 묻는 질문")}
          </h2>
          <div className="lp-faq-links">
            <Link to="/guide">{t("사용 안내 보기")}</Link>
            <Link to="/pricing" id="plans">{t("플랜 보기")}</Link>
          </div>
        </div>
        <FaqList items={INTRO_FAQ} />
      </section>
      <section className="lp-close" aria-labelledby="lp-close-title">
        <div className="lp-close-copy">
          <h2 id="lp-close-title">{t("다음 미팅을 마진에서 준비해요")}</h2>
          <Button asChild size="lg">
            <Link to={signedIn ? "/r" : "/signup"}>
              {signedIn ? t("내 연구 열기") : t("시작하기")}
            </Link>
          </Button>
        </div>
        <img
          className="lp-close-image"
          src="/brand/margin-glyph-field.webp"
          alt=""
          width={1536}
          height={1024}
          loading="lazy"
          decoding="async"
        />
      </section>
    </PublicFrame>
  );
}

const tourViews = ["meeting", "ai", "writing", "review"] as const;
/** 기능 상세 네 쪽(설계안 7절): 쪽마다 다른 질문, 제목, 구성, 대표 조작 */
const tourPages = [
  {
    title: t("교수님이 하신 말을 다시 찾아요"),
    description: t("피드백을 남기면 미팅에서 그 말을 한 시각도 함께 남아요."),
    action: t("피드백을 눌러 받아쓴 글에서 해당 부분을 찾아보세요."),
    steps: [
      t("녹음하며 한국어로 받아쓴 글이 시각과 함께 남아요."),
      t("원문을 보며 피드백, 결정 사항, 질문을 정리해요. 직접 쓰거나 AI 제안 중 필요한 항목만 골라요."),
      t("정리한 항목은 원래 발화 시각을 기억해서, 언제든 그 구간으로 돌아가요."),
      t("피드백에서 만든 할 일과 자료를 다음 미팅 준비에 넣어 둬요."),
      t("녹음 없이 직접 적어도 같은 방식으로 정리할 수 있어요."),
    ],
    note: t("예시의 받아쓴 글은 준비된 문장이에요. 실제 받아쓰기 품질을 보장하는 예시가 아니에요."),
  },
  {
    title: t("내 원고에 맞는 수정 방법을 골라요"),
    description: t("연구 도우미가 제안한 방법과 확인할 가정을 함께 살펴봐요."),
    action: t("방법을 바꿔 보고, 할 일 초안이 어떻게 달라지는지 확인하세요."),
    steps: [
      t("고른 피드백과 이 연구의 기록을 바탕으로 연구 도우미가 방법을 제안해요."),
      t("방법마다 설명, 확인할 가정, 할 일 초안이 따로 나와요."),
      t("방법을 골라도 원고가 바뀌거나 할 일이 끝나지 않아요."),
      t("고른 방법은 할 일로 만들 수 있고, 원래 피드백 출처가 함께 남아요."),
      t("AI 없이 직접 방법을 적어도 돼요. 선택하지 않은 제안은 공유되지 않아요."),
    ],
    note: t("피드백을 고르는 것은 집중할 대상을 정하는 일이에요. 연구 도우미가 읽는 범위를 그 하나로 줄이는 뜻은 아니에요."),
  },
  {
    title: t("어떤 문장을 왜 고쳤는지 남겨요"),
    description: t("이전에 남긴 버전과 비교하고, 바뀐 문장을 원래 피드백과 함께 확인해요."),
    action: t("같은 문단의 이전 버전과 수정 버전을 비교해 보세요."),
    steps: [
      t("고칠 문단과 연결된 피드백을 함께 열어 둬요."),
      t("저장만으로는 버전이 생기지 않아요. 비교하고 싶은 시점에 ‘지금 버전 남기기’로 직접 남겨요."),
      t("두 버전의 같은 문단을 나란히 놓고 바뀐 문장을 확인해요."),
      t("바꾼 이유에서 원래 피드백으로 돌아갈 수 있어요."),
      t("수정 설명과 그 시점의 PDF를 검토 요청에 넣을 준비를 해요."),
    ],
    note: t("예시의 수정 문단은 준비된 예시예요. AI가 원고를 자동으로 써 주는 기능이 아니에요."),
  },
  {
    title: t("고친 항목마다 교수님 답을 받아요"),
    description: t("수정 설명과 파일을 묶어 보내고, 어떤 항목을 더 고쳐야 하는지 확인해요."),
    action: t("교수 화면에서 ‘추가 수정 필요’를 선택해 보세요."),
    steps: [
      t("검토 항목마다 수정 설명과 보낼 파일, 볼 위치를 적어요."),
      t("볼 위치는 확인할 곳을 안내할 뿐이에요. 보낸 파일 전체가 공유돼요."),
      t("링크를 만든 뒤 복사해서 직접 전달해요. 자동으로 보내지지 않아요."),
      t("교수님은 항목마다 ‘수정 내용 확인’ 또는 ‘추가 수정 필요’를 남기고, ‘추가 수정 필요’에는 이유를 적어요."),
      t("다시 검토를 요청하면 새 회차가 생겨요. 이전 회차의 설명과 파일, 답변은 그대로 남아요."),
    ],
    note: PROFESSOR_VISIBILITY,
  },
];

export function FeatureTourPage({ signedIn = false }: { signedIn?: boolean }) {
  const [params, setParams] = useSearchParams();
  const selected = Math.max(
    0,
    tourViews.indexOf((params.get("view") ?? "meeting") as (typeof tourViews)[number]),
  ) as DemoScene;
  const page = tourPages[selected];
  return (
    <PublicFrame signedIn={signedIn}>
      <section className="lp-section lp-destination">
        <div className="lp-tour-layout">
          <div
            className="lp-tour-index"
            role="group"
            aria-label={t("둘러볼 기능 선택")}
          >
            {DEMO_STEPS.map((item, index) => (
              <button
                key={item.label}
                aria-pressed={selected === index}
                onClick={() =>
                  setParams(
                    { view: tourViews[index] },
                    { preventScrollReset: true },
                  )
                }
              >
                <Icon name={item.icon} size={21} />
                <span>{item.label}</span>
              </button>
            ))}
            <Link className="lp-tour-guide" to="/guide">
              {t("처음이라면 사용 안내 보기")}
            </Link>
          </div>
          <div className="lp-tour-main">
            <div className="lp-destination-heading">
              <h1>{page.title}</h1>
              <p className="lp-tour-description">{page.description}</p>
            </div>
            <IntroDemoProvider key={selected} initialScene={selected} standalone>
              <div className="lp-tour-stage">
                <p className="lp-tour-action">
                  <Icon name="info" size={15} />
                  {page.action}
                </p>
                <div className="lp-product-window">
                  <div className="lp-window-body">
                    <div className="lp-window-content">
                      <DemoSceneView scene={selected} />
                    </div>
                  </div>
                </div>
              </div>
            </IntroDemoProvider>
            <ol className="lp-tour-steps">
              {page.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="lp-tour-note">{page.note}</p>
          </div>
        </div>
        <div className="lp-destination-next">
          <span>{t("연구를 만들고 미팅 기록부터 시작하세요.")}</span>
          <Button asChild size="lg">
            <Link to={signedIn ? "/r" : "/signup"}>
              {signedIn ? t("내 연구 열기") : t("시작하기")}
            </Link>
          </Button>
        </div>
      </section>
    </PublicFrame>
  );
}

export function PricingPage({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <PublicFrame signedIn={signedIn}>
      <section className="lp-section lp-destination lp-pricing">
        <div className="lp-destination-heading lp-heading-centered">
          <h1>{t("연구 방식에 맞는 플랜")}</h1>
          <p>
            {t("지금은 Free 플랜만 제공해요. Pro와 Team은 출시 예정이에요.")}
          </p>
        </div>
        <SubscriptionPlans signedIn={signedIn} />
        <div className="lp-plan-help">
          <Icon name="users" size={24} />
          <div>
            <h2>{t("함께 쓰려면 Team 플랜이 필요한가요?")}</h2>
            <p>
              {t(
                "아니요. 초대한 공동연구자가 수락하면 Free에서도 공동 기록을 쓸 수 있어요. Team은 연구실 운영을 위해 준비 중인 플랜이고, 결제는 아직 열리지 않았어요.",
              )}
            </p>
            <Link to="/#faq">
              {t("자주 묻는 질문 보기")}
            </Link>
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}

/** 가입·초대 화면 왼쪽 안내. 가입 미리보기와 초대 가입(`AuthLayout`)이 함께 씁니다. */
export function AuthStory() {
  return (
    <div className="auth-story">
      <h1>
        {t("지난 미팅에서")}
        <br />
        {t("다음 미팅까지")}
      </h1>
      <p>
        {t("피드백, 할 일, 원고 버전, 교수님 의견을")}
        <br />
        {t("연구별로 모아 둬요.")}
      </p>
      <div className="auth-proof">
        <Icon name="lock" size={19} />
        <span>
          {PRIVATE_BY_DEFAULT}
          <br />
          {PROFESSOR_VISIBILITY}
        </span>
      </div>
    </div>
  );
}

/** 가입 칸 아래의 공개 범위 두 줄. 왼쪽 소개 글은 화면 읽기 프로그램에만 남아 있어 여기서 보여 줘요. */
export function AuthPrivacy() {
  return (
    <p className="auth-privacy" aria-hidden="true">
      <Icon name="lock" variant="fill" size={16} />
      <span>
        {PRIVATE_BY_DEFAULT}
        <br />
        {PROFESSOR_VISIBILITY}
      </span>
    </p>
  );
}

export function SignupPage() {
  const [step, setStep] = useState(0),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [passwordProblem, setPasswordProblem] = useState(""),
    [role, setRole] = useState("student");
  return (
    <PublicFrame compact>
      <section className="signup-layout login-layout">
        <AuthStory />
        <div className="auth-panel">
          <span className="demo-label">{t("가입 과정 미리보기")}</span>
          {step === 0 ? (
            <>
              <h2>{t("마진 시작하기")}</h2>
              <p>
                {t(
                  "계정은 만들어지지 않아요. 입력한 정보는 서버로 보내지 않아요.",
                )}
              </p>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  const problem = signupInputProblem({ name, email, password });
                  if (problem) {
                    setPasswordProblem(problem);
                    return;
                  }
                  setPasswordProblem("");
                  setPassword("");
                  setStep(1);
                }}
              >
                <label className="field">
                  {t("이름")}
                  <Input
                    required
                    maxLength={40}
                    autoComplete="off"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t("예: 홍길동")}
                  />
                </label>
                <label className="field">
                  {t("이메일")}
                  <Input
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@university.ac.kr"
                  />
                </label>
                <label className="field">
                  {t("비밀번호")}
                  <Input
                    type="password"
                    minLength={MIN_PASSWORD_LENGTH}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={PASSWORD_HELP}
                  />
                  <PasswordStrength value={password} />
                  <small>{t("실제로 쓰는 비밀번호는 입력하지 마세요.")}</small>
                  {passwordProblem && (
                    <span className="rms-error" role="alert">
                      {passwordProblem}
                    </span>
                  )}
                </label>
                <fieldset className="role-choice">
                  <legend>{t("어떤 목적으로 사용하나요?")}</legend>
                  <RadioGroup
                    className="role-choice-group"
                    name="role"
                    value={role}
                    onValueChange={setRole}
                  >
                    {[
                      ["student", t("학생"), t("내 연구 기록과 수정 관리")],
                      ["professor", t("교수"), t("학생의 검토 요청 확인")],
                    ].map(([v, l, d]) => {
                      const radioId = `signup-role-${v}`;
                      return (
                        <label
                          key={v}
                          htmlFor={radioId}
                          className={role === v ? "selected" : ""}
                        >
                          <span className="role-choice-head">
                            <RadioGroupItem
                              id={radioId}
                              size="small"
                              value={v}
                            />
                            <strong>{l}</strong>
                          </span>
                          <small>{d}</small>
                        </label>
                      );
                    })}
                  </RadioGroup>
                </fieldset>
                <Button fullWidth size="lg" type="submit">
                  {t("가입 미리보기 마치기")}
                </Button>
              </form>
              <p className="auth-switch">
                {t("발급받은 계정이 있나요?")}{" "}
                <Link to="/login">{t("로그인")}</Link>
              </p>
            </>
          ) : (
            <div className="signup-finish" role="status">
              <Icon name="check-circle" size={38} />
              <h2>
                {t("{name}님,", { name })}
                <br />
                {t("가입 미리보기를 마쳤어요")}
              </h2>
              <p>
                {email}
                <br />
                {t("선택한 이용 목적: {role}", {
                  role: role === "student" ? t("학생") : t("교수"),
                })}
              </p>
              <p>
                {t("실제 계정은 만들어지지 않았고,")}
                <br />
                {t("인증 메일도 보내지 않았어요.")}
              </p>
              <Button fullWidth size="lg" asChild>
                <Link to="/login">{t("발급받은 계정으로 로그인")}</Link>
              </Button>
              <Button
                variant="outline"
                fullWidth
                size="lg"
                onClick={() => setStep(0)}
              >
                {t("입력 화면으로 돌아가기")}
              </Button>
            </div>
          )}
        </div>
      </section>
    </PublicFrame>
  );
}
/** 사용 순서 한 단계: 그림, 이름, 짧은 문장. 문장 안의 단추 이름은 화면에 있는 그대로 적어요. */
const GUIDE_STEPS: readonly {
  icon: string;
  title: string;
  lines: readonly { text: string; button?: string }[];
}[] = [
  {
    icon: "calendar",
    title: t("미팅 기록하기"),
    lines: [
      { button: t("기록 추가"), text: t("미팅 목록 위에서 다음 미팅을 잡아요. 날짜는 나중에 정해도 돼요.") },
      { button: t("녹음 시작"), text: t("미팅 중에는 녹음하거나 메모해요. 메모는 저절로 저장돼요.") },
    ],
  },
  {
    icon: "edit",
    title: t("수정 방법 고르기"),
    lines: [
      { button: t("정리하기"), text: t("미팅에서 나온 말을 피드백과 할 일로 나눠요.") },
      { button: t("제안받기"), text: t("피드백을 열고 고칠 방법을 연구 도우미에게 받아요. 직접 적어도 돼요.") },
      { button: t("할 일 추가"), text: t("고른 방법을 할 일로 옮기고, 고친 뒤에는 수정 결과로 남겨요.") },
    ],
  },
  {
    icon: "send",
    title: t("교수님께 검토 요청하기"),
    lines: [
      { button: t("검토 요청"), text: t("미팅 목록 아래에서 보낼 원고나 수정 결과를 골라요.") },
      { button: t("링크 복사"), text: t("만든 링크를 교수님께 직접 전해요. 메일은 보내지 않아요.") },
      { button: t("다시 확인 요청"), text: t("‘추가 수정 필요’를 받으면 고친 뒤 다시 보내요.") },
    ],
  },
];

function GuideSteps() {
  return (
    <ol className="guide-steps">
      {GUIDE_STEPS.map((step, index) => (
        <li key={step.title}>
          <span className="guide-step-node" aria-hidden="true">
            <Icon name={step.icon} variant="fill" size={20} />
          </span>
          <div>
            <h2>
              <small>{index + 1}</small> {step.title}
            </h2>
            <ul>
              {step.lines.map((line) => (
                <li key={line.text}>
                  <span className="guide-step-button">{line.button}</span>
                  <span>{line.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function InfoPage({
  privacy = false,
  signedIn = false,
}: {
  privacy?: boolean;
  signedIn?: boolean;
}) {
  return (
    <PublicFrame compact signedIn={signedIn}>
      <article className="public-article">
        <TextLink to="/">
          <Icon name="arrow-left" size={16} />
          {t("서비스 소개")}
        </TextLink>
        <h1>{privacy ? t("자료와 개인정보") : t("마진 사용 안내")}</h1>
        <p>
          {privacy
            ? t(
                "마진은 수업 시연을 위해 제한적으로 공개한 서비스예요. 아래 내용은 지금 서비스가 동작하는 방식을 설명하며, 정식 이용약관이나 개인정보 처리방침을 대신하지 않아요.",
              )
            : t("미팅 기록부터 교수 검토 요청까지, 기본 사용 순서를 안내해요.")}
        </p>
        {!privacy && signedIn && <GuideReplay />}
        {privacy &&
          [
              [
                t("개인 기록과 공유"),
                t(
                  "공동연구자가 참여하면 ‘나만 보기’로 둔 기록을 뺀 나머지를 함께 봐요. 개인 메모, 받아쓴 글, AI 대화, 선택하지 않은 AI 제안은 언제나 나만 볼 수 있어요.",
                ),
              ],
              [
                t("교수님께 보이는 기록"),
                t("교수님은 검토를 요청한 항목과 파일, 연구 이름, 연구 목적과 질문을 볼 수 있어요. 일정 조율에 초대하면 해당 일정도 볼 수 있어요."),
              ],
              [
                t("AI 처리"),
                t(
                  "연구 도우미에 질문하면 이 연구에서 볼 수 있는 기록과 함께 구글 AI 모델에 보내요. 기록에는 내가 저장한 받아쓴 글이 포함될 수 있어요.",
                ),
              ],
              [
                t("웹 검색"),
                t("웹 검색에는 질문만 보내요."),
              ],
              [
                t("녹음과 받아쓰기"),
                t(
                  "실시간 받아쓰기는 브라우저의 음성 인식을 써요. 녹음을 공유해도 비공개인 받아쓴 글은 공개되지 않아요.",
                ),
              ],
              [
                t("AI 받아쓰기와 다듬기"),
                t("AI 받아쓰기를 실행하면 녹음을 구글 AI 모델로 보낼 수 있어요. AI 다듬기를 실행하면 받아쓴 글을 보낼 수 있어요."),
              ],
              [
                t("라인 로그인과 이메일"),
                t(
                  "라인으로 시작하면 라인에서 이름, 프로필 사진, 이메일 주소를 받아요. 이메일 주소는 마진 계정을 만들고 확인하는 데만 쓰고 광고에는 쓰지 않아요. 이메일 제공에 동의하지 않으면 라인으로 가입할 수 없어요. 받은 정보를 지우려면 문의 주소로 알려 주세요.",
                ),
              ],
              [
                t("기록 저장"),
                t(
                  "연구 기록은 Supabase에 저장해요. 새 PDF는 Cloudflare R2에 저장해요.",
                ),
              ],
              [
                t("가입"),
                configured
                  ? t("초대 없이 이메일이나 카카오로 가입할 수 있어요.")
                  : t("현재는 가입 과정을 미리 볼 수 있어요."),
              ],
          ].map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        {!privacy && <GuideSteps />}
        {!privacy && (
          <section className="lp-guide-questions" id="questions">
            <h2>{t("자주 묻는 질문")}</h2>
            <FaqList items={GUIDE_FAQ} />
          </section>
        )}
        <Button size="lg" asChild>
          <Link to={signedIn ? "/r" : "/signup"}>
            {signedIn ? t("내 연구 열기") : t("시작하기")}
          </Link>
        </Button>
      </article>
    </PublicFrame>
  );
}
