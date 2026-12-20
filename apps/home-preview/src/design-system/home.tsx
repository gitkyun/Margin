import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Switch } from "@montage-ui/core";
import {
  IconArrowRightThick,
  IconBell,
  IconBellFill,
  IconBookmark,
  IconBookmarkFill,
  IconBubble,
  IconBubbleFill,
  IconCalendar,
  IconCalendarFill,
  IconCircleCheck,
  IconCircleCheckFill,
  IconDocumentText,
  IconDocumentTextFill,
  IconFolder,
  IconFolderFill,
  IconHome,
  IconHomeFill,
  IconMicrophone,
  IconMicrophoneFill,
  IconPause,
  IconPin,
  IconPinFill,
  IconPlay,
  IconSend,
  IconSendFill,
  IconSparkle,
  IconSparkleFill,
} from "@montage-ui/icon";
import { Badge } from "@/components/ui/badge";
import { ButtonGroup, ButtonGroupItem, ButtonGroupSeparator } from "@/components/ui/button-group";
import { SlideToConfirm } from "@/components/SlideToConfirm";
import { currentLang, LANGUAGES, setLang } from "@/lib/i18n";
import { toast } from "sonner";
import { PaddingMark, PaddingWordmark } from "./PaddingMark";
import "./home.css";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function PaddingHome({ go }: { go: (route: string) => void }) {
  const footerRef = useRef<HTMLElement>(null);
  const [footerHeight, setFooterHeight] = useState(440);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const measure = () => setFooterHeight(el.offsetHeight || 440);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="pd-home">
      <HeroVideo />
      <BentoSection go={go} />
      <ManifestoAndPrinciples />
      <FoundationMarquee go={go} />
      <div
        className="pd-footer-spacer"
        aria-hidden="true"
        style={{ "--pd-footer-h": `${footerHeight}px` } as CSSProperties}
      />
      <CurtainFooter footerRef={footerRef} go={go} />
    </div>
  );
}

/* ── 1. 히어로 영상 (스크롤 수축 + 일시정지/재생 단일 버튼 + 동작 줄이기 대응) ── */
function HeroVideo() {
  const wrapRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(prefersReducedMotion);
  const [paused, setPaused] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const isReduced = mq.matches;
      setReduced(isReduced);
      const video = videoRef.current;
      if (!video) return;
      if (isReduced) {
        video.pause();
        try {
          if (video.currentTime > 0) video.currentTime = 0;
        } catch {
          // 메타데이터 로드 전이면 무시
        }
        setPaused(true);
      }
    };
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduced) {
      video.pause();
      setPaused(true);
      return;
    }
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        setPaused(video.paused);
      });
    }
  }, [reduced]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const frame = frameRef.current;
    if (!wrap || !frame) return;
    // 줄어드는 정도(--hero-p)를 바깥 틀에도 줘서, 영상 둘레 면이 검정에서 바탕색으로 함께 바뀌게 해요.
    // 면이 절반 넘게 밝아지면 상단 메뉴도 어두운 영상용 색에서 기본 색으로 돌아가요.
    const apply = (progress: number) => {
      const value = progress.toFixed(4);
      frame.style.setProperty("--hero-p", value);
      wrap.style.setProperty("--hero-p", value);
      const tone = progress < 0.5 ? "dark" : undefined;
      if (wrap.dataset.topbarTone !== tone) {
        if (tone) wrap.dataset.topbarTone = tone;
        else delete wrap.dataset.topbarTone;
        window.dispatchEvent(new Event("dsx-topbar-sync"));
      }
    };
    if (reduced) {
      apply(0);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      if (window.innerWidth <= 600) {
        apply(0);
        return;
      }
      // 줄어들수록 칸 높이도 줄어드니, 진행 거리는 칸 높이가 아니라 화면 높이로 정해요(값이 흔들리지 않게).
      const rect = wrap.getBoundingClientRect();
      const total = Math.max(1, window.innerHeight * 0.65);
      apply(Math.min(1, Math.max(0, -rect.top / total)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      const p = video.play();
      setPaused(false);
      if (p && typeof p.catch === "function") {
        p.catch(() => setPaused(true));
      }
    } else {
      video.pause();
      setPaused(true);
    }
  }

  return (
    <section
      ref={wrapRef}
      className="pd-hero-wrap"
      data-topbar-tone="dark"
      aria-label="패딩 소개 영상"
    >
      <div className="pd-hero-sticky">
        <div ref={frameRef} className="pd-hero-frame">
          <div className="pd-hero-media">
            <video
              ref={videoRef}
              className="pd-hero-video"
              autoPlay={!reduced}
              muted
              poster="/brand/padding-intro-poster.jpg"
              aria-label="코드와 글자가 마진 마스코트로 바뀌는 패딩 디자인 시스템 소개 영상"
              playsInline
              preload="auto"
              onPlay={() => setPaused(false)}
              onPause={() => setPaused(true)}
            >
              <source src="/brand/padding-intro.webm" type="video/webm" />
              <source src="/brand/padding-intro.mp4" type="video/mp4" />
            </video>
            <button
              type="button"
              className="pd-hero-toggle"
              aria-label={paused ? "동영상 재생" : "동영상 일시정지"}
              aria-pressed={paused}
              onClick={togglePlay}
            >
              {paused ? (
                <IconPlay width={18} height={18} aria-hidden="true" />
              ) : (
                <IconPause width={18} height={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 2. 부품 진열 칸 (인터랙티브 벤토 6타일) ── */
const DRAG_CHIPS = [
  { id: "a", label: "D-2", cls: "is-a" },
  { id: "b", label: "반영", cls: "is-b" },
  { id: "c", label: "7-1", cls: "is-c" },
  { id: "d", label: "교수님께 보내기", cls: "is-d" },
] as const;

const BENTO_ICONS = [
  { id: "mic", label: "녹음", Line: IconMicrophone, Fill: IconMicrophoneFill },
  { id: "cal", label: "미팅", Line: IconCalendar, Fill: IconCalendarFill },
  { id: "check", label: "할 일", Line: IconCircleCheck, Fill: IconCircleCheckFill },
  { id: "doc", label: "원고", Line: IconDocumentText, Fill: IconDocumentTextFill },
  { id: "send", label: "보내기", Line: IconSend, Fill: IconSendFill },
  { id: "bell", label: "알림", Line: IconBell, Fill: IconBellFill },
  { id: "folder", label: "자료", Line: IconFolder, Fill: IconFolderFill },
  { id: "bubble", label: "피드백", Line: IconBubble, Fill: IconBubbleFill },
  { id: "home", label: "홈", Line: IconHome, Fill: IconHomeFill },
  { id: "pin", label: "고정", Line: IconPin, Fill: IconPinFill },
  { id: "bookmark", label: "표시", Line: IconBookmark, Fill: IconBookmarkFill },
  { id: "sparkle", label: "도우미", Line: IconSparkle, Fill: IconSparkleFill },
] as const;

function BentoSection({ go }: { go: (route: string) => void }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(prefersReducedMotion);

  // Tile 1: draggable chips
  const [chipOffset, setChipOffset] = useState<Record<string, { x: number; y: number; active: boolean }>>({});
  const chipDrag = useRef<{ id: string; startX: number; startY: number } | null>(null);

  // Tile 2: interactive paper highlight & toolbar
  const [markTone, setMarkTone] = useState<"main" | "check" | "cite">("main");
  const [marked, setMarked] = useState(true);
  const [feedbackAdded, setFeedbackAdded] = useState(false);

  // Tile 3: caliper pointer coords
  const [caliper, setCaliper] = useState({ x: 50, y: 50, pxX: 24, pxY: 16 });

  // Tile 4: interactive slide & switch
  const [slideDone, setSlideDone] = useState(false);
  const [autoSave, setAutoSave] = useState(true);

  // Tile 5: interactive glass menu
  const [menuSelected, setMenuSelected] = useState("미팅 기록");

  // Tile 6: interactive line/fill icons
  const [filledIcons, setFilledIcons] = useState<Record<string, boolean>>({
    mic: true,
    check: true,
    send: true,
    sparkle: true,
  });

  useEffect(() => {
    if (visible) return;
    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  function onChipDown(id: string, e: ReactPointerEvent<HTMLSpanElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    chipDrag.current = { id, startX: e.clientX, startY: e.clientY };
    setChipOffset((prev) => ({ ...prev, [id]: { x: 0, y: 0, active: true } }));
  }

  function onChipMove(id: string, e: ReactPointerEvent<HTMLSpanElement>) {
    if (!chipDrag.current || chipDrag.current.id !== id) return;
    const dx = Math.max(-96, Math.min(96, e.clientX - chipDrag.current.startX));
    const dy = Math.max(-96, Math.min(96, e.clientY - chipDrag.current.startY));
    setChipOffset((prev) => ({ ...prev, [id]: { x: dx, y: dy, active: true } }));
  }

  function onChipUp(id: string) {
    if (!chipDrag.current || chipDrag.current.id !== id) return;
    chipDrag.current = null;
    setChipOffset((prev) => ({ ...prev, [id]: { x: 0, y: 0, active: false } }));
  }

  function onCaliperMove(e: ReactPointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCaliper({
      x: Math.round(rx * 100),
      y: Math.round(ry * 100),
      pxX: Math.round((rx * 64) / 4) * 4,
      pxY: Math.round((ry * 48) / 4) * 4,
    });
  }

  return (
    <section className="pd-bento-section" aria-label="패딩 소개와 부품 진열">
      <div className="pd-section-inner">
        <div className="pd-intro">
          <p className="pd-intro-eyebrow">패딩(Padding) · 마진 디자인 시스템</p>
          <h1>
            본문은 종이처럼 조용하게,
            <br />
            돕는 층은 떠서 가볍게.
          </h1>
          <p>
            마진의 모든 화면을 잇는 디자인 언어예요. Wanted Montage 4.2.0 원본 토큰 위에
            떠 있는 유리 층, line·fill 아이콘, 확정 용어 규칙을 담았어요.
          </p>
          <div className="pd-intro-actions">
            <button
              type="button"
              className="pd-cta is-primary"
              onClick={() => go("foundations/overview")}
            >
              시작하기
              <IconArrowRightThick width={16} height={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pd-cta"
              onClick={() => go("components/button")}
            >
              컴포넌트 보기
            </button>
          </div>
        </div>

        <div ref={gridRef} className="pd-bento" data-visible={visible || undefined}>
          {/* 타일 1: 끌어다 놓는 칩·배지 (세로 2칸) */}
          <div className="pd-tile is-chips" data-stagger="1">
            <div className="pd-tile-head is-on-dark">
              <span>끌어서 놓아 보세요</span>
              <button
                type="button"
                className="pd-tile-link"
                onClick={() => go("components/badge")}
              >
                배지 →
              </button>
            </div>
            {DRAG_CHIPS.map((chip) => {
              const st = chipOffset[chip.id] ?? { x: 0, y: 0, active: false };
              return (
                <span
                  key={chip.id}
                  role="button"
                  tabIndex={0}
                  className={`pd-chip ${chip.cls}`}
                  data-dragging={st.active || undefined}
                  style={
                    {
                      "--dx": `${st.x}px`,
                      "--dy": `${st.y}px`,
                    } as CSSProperties
                  }
                  onPointerDown={(e) => onChipDown(chip.id, e)}
                  onPointerMove={(e) => onChipMove(chip.id, e)}
                  onPointerUp={() => onChipUp(chip.id)}
                  onPointerCancel={() => onChipUp(chip.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      go("components/badge");
                    }
                  }}
                >
                  {chip.label}
                </span>
              );
            })}
          </div>

          {/* 타일 2: 클릭해 형광펜을 켜고 유리 버튼 묶음을 조작하는 원고 (가로 2칸) */}
          <div className="pd-tile is-paper" data-stagger="2">
            <div className="pd-tile-head">
              <span>문장을 눌러 형광펜을 바꿔 보세요</span>
              <button
                type="button"
                className="pd-tile-link"
                onClick={() => go("components/button-group")}
              >
                버튼 묶음 →
              </button>
            </div>
            <div className="pd-paper">
              <div className="pd-paper-top">
                <span className="pd-paper-line">2.3 선행연구 비교 기준</span>
                {feedbackAdded ? <Badge tone="cautionary">고칠 것 #7-1</Badge> : null}
              </div>
              <button
                type="button"
                className="pd-paper-text"
                onClick={() => setMarked((v) => !v)}
              >
                서로 다른 연구가 참여자의 경험을 어떻게 기록했는지{" "}
                <mark data-active={marked || undefined} data-tone={markTone}>
                  비교하기 위해 세 가지 기준
                </mark>
                을 세웠다.
              </button>
              <div className="pd-paper-bar">
                <ButtonGroup label="원고 선택 도구" material="glass">
                  <ButtonGroupItem
                    pressed={marked}
                    onClick={() => {
                      setMarked(true);
                      setMarkTone((t) =>
                        t === "main" ? "check" : t === "check" ? "cite" : "main",
                      );
                    }}
                  >
                    형광펜
                  </ButtonGroupItem>
                  <ButtonGroupItem
                    pressed={feedbackAdded}
                    onClick={() => setFeedbackAdded((v) => !v)}
                  >
                    고칠 것
                  </ButtonGroupItem>
                  <ButtonGroupSeparator />
                  <ButtonGroupItem
                    aria-label="연구 도우미"
                    onClick={() => toast.info("연구 도우미가 선택한 문단을 읽어요.")}
                  >
                    <IconSparkleFill width={16} height={16} aria-hidden="true" />
                  </ButtonGroupItem>
                </ButtonGroup>
              </div>
            </div>
          </div>

          {/* 타일 6: 아이콘 Asset 격자 (우측 세로 3칸) */}
          <div className="pd-tile is-icons" data-stagger="6">
            <div className="pd-tile-head">
              <span>눌러서 line ↔ fill 전환</span>
              <button
                type="button"
                className="pd-tile-link"
                onClick={() => go("foundations/iconography")}
              >
                361종 →
              </button>
            </div>
            <div className="pd-icon-matrix">
              {BENTO_ICONS.map(({ id, label, Line, Fill }) => {
                const isFill = Boolean(filledIcons[id]);
                return (
                  <button
                    key={id}
                    type="button"
                    className="pd-icon-cell"
                    aria-pressed={isFill}
                    aria-label={`${label} 아이콘 ${isFill ? "fill" : "line"} 상태 전환`}
                    onClick={() =>
                      setFilledIcons((prev) => ({ ...prev, [id]: !prev[id] }))
                    }
                  >
                    {isFill ? (
                      <Fill width={22} height={22} aria-hidden="true" />
                    ) : (
                      <Line width={22} height={22} aria-hidden="true" />
                    )}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 타일 3: pd 캘리퍼 심볼 + 포인터 반응 눈금 */}
          <div
            className="pd-tile is-mark"
            data-stagger="3"
            onPointerMove={onCaliperMove}
            style={
              {
                "--mx": `${caliper.x}%`,
                "--my": `${caliper.y}%`,
              } as CSSProperties
            }
          >
            <span className="pd-caliper-line is-x" aria-hidden="true" />
            <span className="pd-caliper-line is-y" aria-hidden="true" />
            <span className="pd-caliper-readout" aria-hidden="true">
              {caliper.pxX} × {caliper.pxY}px
            </span>
            <PaddingMark size={108} className="pd-caliper-mark" />
          </div>

          {/* 타일 5: 그림 위 실시간 유리 메뉴 */}
          <div className="pd-tile is-menu" data-stagger="5">
            <span className="pd-menu-art" aria-hidden="true">
              <span className="is-a" />
              <span className="is-b" />
              <span className="is-c" />
            </span>
            <div className="pd-menu ds-glass" data-material="regular" role="menu" aria-label="유리 메뉴 미리보기">
              {[
                { label: "미팅 기록", IconComp: IconMicrophoneFill },
                { label: "원고", IconComp: IconDocumentTextFill },
                { label: "고칠 것", IconComp: IconCircleCheckFill },
                { label: "교수님께 보내기", IconComp: IconSendFill },
              ].map(({ label, IconComp }) => (
                <button
                  key={label}
                  type="button"
                  role="menuitemradio"
                  aria-checked={menuSelected === label}
                  className="pd-menu-item"
                  onClick={() => setMenuSelected(label)}
                >
                  <IconComp width={16} height={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 타일 4: 실제 SlideToConfirm + Switch 조작 (가로 3칸) */}
          <div className="pd-tile is-slide" data-stagger="4">
            <div className="pd-tile-head">
              <span>직접 밀고 켜 보세요</span>
              <button
                type="button"
                className="pd-tile-link"
                onClick={() => go("components/slide")}
              >
                밀어서 확인 →
              </button>
            </div>
            <div className="pd-slide-body">
              <div className="pd-slide-switch-row">
                <div>
                  <strong>자동 받아쓰기</strong>
                  <span>{autoSave ? "미팅 녹음과 동시에 기록해요" : "녹음만 저장해요"}</span>
                </div>
                <Switch
                  checked={autoSave}
                  onCheckedChange={(checked) => setAutoSave(Boolean(checked))}
                  aria-label="자동 받아쓰기 켜기"
                />
              </div>
              <div className="pd-slide-control">
                <SlideToConfirm
                  label={slideDone ? "확인 완료 · 다시 밀기" : "밀어서 공유 중지"}
                  confirmLabel="확인했어요"
                  tone="danger"
                  onConfirm={() => {
                    setSlideDone(true);
                    toast.success("밀어서 확인 동작이 실행됐어요.");
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 3. 선언문 + 디자인 원칙 3단 (어두운 커튼 구간) ── */
const MANIFESTO_WORDS = [
  "마진은",
  "연구자가",
  "생각을",
  "정리하는",
  "조용한",
  "작업대예요.",
  "본문은",
  "종이처럼",
  "차분하게",
  "비우고,",
  "유리와",
  "색은",
  "꼭",
  "필요한",
  "순간에만",
  "나타나요.",
];

type PrincipleKey = "quiet" | "glass" | "signal";

function ManifestoAndPrinciples() {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealCount, setRevealCount] = useState(
    prefersReducedMotion() ? MANIFESTO_WORDS.length : 4,
  );
  const [applied, setApplied] = useState<Record<PrincipleKey, boolean>>({
    quiet: true,
    glass: true,
    signal: true,
  });

  useEffect(() => {
    if (prefersReducedMotion()) {
      setRevealCount(MANIFESTO_WORDS.length);
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const start = window.innerHeight * 0.85;
      const span = Math.max(240, window.innerHeight * 0.7);
      const p = Math.min(1, Math.max(0, (start - rect.top) / span));
      setRevealCount(Math.max(2, Math.round(p * MANIFESTO_WORDS.length)));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const toggle = (key: PrincipleKey) =>
    setApplied((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <section
      ref={sectionRef}
      className="pd-dark-curtain"
      data-topbar-tone="light"
      aria-label="패딩 선언문과 세 가지 원칙"
    >
      <div className="pd-section-inner">
        <div className="pd-manifesto">
          <div className="pd-manifesto-headline" aria-label={MANIFESTO_WORDS.join(" ")}>
            {MANIFESTO_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="pd-manifesto-word"
                data-lit={idx < revealCount || undefined}
              >
                {word}
              </span>
            ))}
          </div>
          <div className="pd-manifesto-side">
            <p>
              디자인 시스템은 부품을 늘리는 목록이 아니라, 화면에서 덜어낼 기준을
              약속하는 문서예요. 패딩은 Montage 원본 토큰을 지키면서 연구 작업에
              필요한 밀도와 시선 순서를 고정해요.
            </p>
            <PaddingMark size={92} className="pd-manifesto-mark" />
          </div>
        </div>

        <div className="pd-principles-split">
          <div className="pd-principles-sticky">
            <span className="pd-principles-eyebrow">세 가지 원칙</span>
            <h2>
              원칙을 눌러
              <br />
              전·후를 비교해 보세요
            </h2>
            <p>
              카드를 누르면 패딩 원칙을 적용하기 전과 적용한 뒤의 화면 차이가 바로
              바뀌어요.
            </p>
          </div>

          <div className="pd-principles-cards">
            {/* 원칙 1: 조용한 본문 */}
            <article className="pd-principle-card">
              <div className="pd-principle-head">
                <div>
                  <span className="pd-principle-num">01</span>
                  <h3>조용한 본문</h3>
                  <p>카드 안 카드를 없애고 흰 면과 1px 구분선, 글자 위계만으로 나눠요.</p>
                </div>
                <button
                  type="button"
                  className="pd-compare-toggle"
                  aria-pressed={applied.quiet}
                  onClick={() => toggle("quiet")}
                >
                  {applied.quiet ? "패딩 적용" : "적용 전"}
                </button>
              </div>
              <div className="pd-principle-stage" data-applied={applied.quiet || undefined}>
                {applied.quiet ? (
                  <div className="pd-demo-clean-list">
                    <div className="pd-demo-clean-row">
                      <strong>2장 선행연구 표 출처 확인</strong>
                      <span>제6차 미팅 · 오늘</span>
                    </div>
                    <div className="pd-demo-clean-row">
                      <strong>참여자 모집 문구 초안 쓰기</strong>
                      <span>제6차 미팅 · 11월 28일</span>
                    </div>
                  </div>
                ) : (
                  <div className="pd-demo-noisy-list">
                    <div className="pd-demo-noisy-card">
                      <span className="pd-demo-color-box is-blue" />
                      <div>
                        <strong>2장 선행연구 표 출처 확인</strong>
                        <span>카드 안 카드 · 불필요한 색 상자</span>
                      </div>
                    </div>
                    <div className="pd-demo-noisy-card">
                      <span className="pd-demo-color-box is-purple" />
                      <div>
                        <strong>참여자 모집 문구 초안 쓰기</strong>
                        <span>장식 테두리 반복</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </article>

            {/* 원칙 2: 떠 있는 유리 */}
            <article className="pd-principle-card">
              <div className="pd-principle-head">
                <div>
                  <span className="pd-principle-num">02</span>
                  <h3>떠 있는 유리</h3>
                  <p>유리는 상단 알약·메뉴·글 선택 막대처럼 떠 있는 층에만 제한해요.</p>
                </div>
                <button
                  type="button"
                  className="pd-compare-toggle"
                  aria-pressed={applied.glass}
                  onClick={() => toggle("glass")}
                >
                  {applied.glass ? "패딩 적용" : "적용 전"}
                </button>
              </div>
              <div className="pd-principle-stage" data-applied={applied.glass || undefined}>
                {applied.glass ? (
                  <div className="pd-demo-glass-good">
                    <p>본문은 불투명한 면에 선명하게 두고, 선택한 글 위 도구 막대만 유리로 띄워요.</p>
                    <div className="pd-demo-float-pill">형광펜 · 고칠 것 · AI</div>
                  </div>
                ) : (
                  <div className="pd-demo-glass-bad">
                    <span>목록 행 1 (탁한 유리)</span>
                    <span>목록 행 2 (탁한 유리)</span>
                    <span>목록 행 3 (탁한 유리)</span>
                  </div>
                )}
              </div>
            </article>

            {/* 원칙 3: 의미 있는 색과 숫자 */}
            <article className="pd-principle-card">
              <div className="pd-principle-head">
                <div>
                  <span className="pd-principle-num">03</span>
                  <h3>의미 있는 색과 숫자</h3>
                  <p>판단에 쓰는 숫자는 크게 두고, 색은 상태(오늘·지남·완료)에만 써요.</p>
                </div>
                <button
                  type="button"
                  className="pd-compare-toggle"
                  aria-pressed={applied.signal}
                  onClick={() => toggle("signal")}
                >
                  {applied.signal ? "패딩 적용" : "적용 전"}
                </button>
              </div>
              <div className="pd-principle-stage" data-applied={applied.signal || undefined}>
                {applied.signal ? (
                  <div className="pd-demo-signal-good">
                    <strong className="pd-demo-big-num">D-2</strong>
                    <div>
                      <span className="pd-demo-signal-title">제7차 논문 지도</span>
                      <div className="pd-demo-signal-badges">
                        <Badge tone="cautionary">오늘 1건</Badge>
                        <Badge tone="positive">반영 2건</Badge>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pd-demo-signal-bad">
                    <Badge>카톡</Badge>
                    <Badge tone="active">한글 파일</Badge>
                    <Badge tone="positive">미팅</Badge>
                    <Badge tone="cautionary">메모</Badge>
                    <span>중요한 날짜가 묻힘</span>
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 4. 파운데이션 2줄 마키 (드래그 스크럽 + 커서 추적 '더보기 →') ── */
interface MarqueeCard {
  route: string;
  label: string;
  title: string;
  meta: string;
  accent: string;
}

const MARQUEE_ROW_1: MarqueeCard[] = [
  { route: "foundations/tokens", label: "토큰", title: "디자인 토큰", meta: "원자·시맨틱 두 겹 · 추가 3묶음", accent: "neutral" },
  { route: "foundations/color", label: "색상", title: "색", meta: "역할 162 · 팔레트 332", accent: "blue" },
  { route: "foundations/typography", label: "글자", title: "타이포그래피", meta: "Pretendard 19단계", accent: "neutral" },
  { route: "foundations/iconography", label: "아이콘", title: "아이콘", meta: "Montage 361종 · line/fill", accent: "violet" },
  { route: "foundations/elevation", label: "층위", title: "그림자·층위", meta: "normal·drop·spread 12단계", accent: "blue" },
  { route: "foundations/material", label: "재질", title: "유리 재질", meta: "얇음·보통·두꺼움 3단계", accent: "violet" },
  { route: "foundations/gradient", label: "그라디언트", title: "그라디언트", meta: "AI 반짝임 · 16-32px 마스크", accent: "blue" },
  { route: "foundations/layout", label: "배치", title: "레이아웃·그리드", meta: "375·768·1200·1440 기준점", accent: "green" },
];

const MARQUEE_ROW_2: MarqueeCard[] = [
  { route: "foundations/spacing", label: "여백", title: "간격", meta: "0-80px · 19단계", accent: "green" },
  { route: "foundations/radius", label: "곡률", title: "모서리", meta: "0-full · 12단계", accent: "amber" },
  { route: "foundations/motion", label: "동작", title: "움직임", meta: "기본 3단계 · 스프링 3곡선", accent: "violet" },
  { route: "foundations/state", label: "상태", title: "상태", meta: "상호작용·옵션 8개 상태", accent: "green" },
  { route: "foundations/feedback", label: "반응", title: "피드백", meta: "겹침 층 · 2px 축소 · 부품 고르기", accent: "blue" },
  { route: "foundations/voice-tone", label: "태도", title: "보이스와 톤", meta: "차분한 조교 · 상황별 톤 7가지", accent: "amber" },
  { route: "foundations/character", label: "캐릭터", title: "마진이", meta: "표정 6 · 색 5 · 한 바퀴 회전", accent: "blue" },
  { route: "foundations/writing", label: "문구", title: "글쓰기", meta: "해요체 · 확정 용어 · 요소별 규칙", accent: "amber" },
  { route: "foundations/inclusive-design", label: "포용", title: "포용적 디자인", meta: "4.5:1 대비 · 40px 터치 · 11기준", accent: "blue" },
  { route: "foundations/i18n", label: "다국어", title: "국제화", meta: "한국어·일본어 · 1.5-2.5배 확장", accent: "neutral" },
];

function MarqueeTrack({
  cards,
  reverse = false,
  go,
  onCursor,
}: {
  cards: MarqueeCard[];
  reverse?: boolean;
  go: (route: string) => void;
  onCursor: (state: { active: boolean; x: number; y: number }) => void;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrubX, setScrubX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef<{ startX: number; base: number; moved: boolean } | null>(null);

  const items = [...cards, ...cards];

  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    dragState.current = { startX: e.clientX, base: scrubX, moved: false };
    setDragging(true);
  }

  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (dragState.current) {
      const delta = e.clientX - dragState.current.startX;
      if (Math.abs(delta) > 6) dragState.current.moved = true;
      setScrubX(Math.max(-520, Math.min(520, dragState.current.base + delta)));
    }
  }

  function onUp() {
    setDragging(false);
    window.setTimeout(() => {
      dragState.current = null;
    }, 0);
  }

  return (
    <div
      ref={viewportRef}
      className="pd-marquee-viewport"
      data-dragging={dragging || undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => {
        onUp();
        onCursor({ active: false, x: 0, y: 0 });
      }}
    >
      <div
        className="pd-marquee-scrub"
        style={{ "--pd-scrub-x": `${scrubX}px` } as CSSProperties}
      >
        <div className="pd-marquee-track" data-reverse={reverse || undefined}>
          {items.map((card, i) => (
            <button
              key={`${card.route}-${i}`}
              type="button"
              className="pd-marquee-card"
              data-accent={card.accent}
              onPointerEnter={(e) =>
                onCursor({
                  active: true,
                  x: Math.min(e.clientX, window.innerWidth - 116),
                  y: e.clientY,
                })
              }
              onPointerMove={(e) =>
                onCursor({
                  active: true,
                  x: Math.min(e.clientX, window.innerWidth - 116),
                  y: e.clientY,
                })
              }
              onPointerLeave={() => onCursor({ active: false, x: 0, y: 0 })}
              onClick={() => {
                if (dragState.current?.moved) return;
                go(card.route);
              }}
            >
              <span className="pd-marquee-eyebrow">{card.label}</span>
              <strong>{card.title}</strong>
              <span className="pd-marquee-meta">{card.meta}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function FoundationMarquee({ go }: { go: (route: string) => void }) {
  const [cursor, setCursor] = useState({ active: false, x: 0, y: 0 });

  return (
    <section className="pd-marquee-section" aria-label="파운데이션 바로가기">
      <div className="pd-section-inner pd-marquee-head">
        <div>
          <p className="pd-intro-eyebrow">파운데이션</p>
          <h2>Montage 원본 토큰에서 읽는 18개 파운데이션</h2>
        </div>
        <p className="pd-marquee-hint">좌우로 끌어 넘기거나 카드를 눌러 문서를 여세요.</p>
      </div>

      <div className="pd-marquee-rows">
        <MarqueeTrack cards={MARQUEE_ROW_1} go={go} onCursor={setCursor} />
        <MarqueeTrack cards={MARQUEE_ROW_2} reverse go={go} onCursor={setCursor} />
      </div>

      {cursor.active ? (
        <span
          className="pd-cursor-pill"
          aria-hidden="true"
          style={
            {
              "--cx": `${cursor.x}px`,
              "--cy": `${cursor.y}px`,
            } as CSSProperties
          }
        >
          더보기 →
        </span>
      ) : null}
    </section>
  );
}

/* ── 5. 커튼형 브랜드 푸터 (큰 pd + padding 묶음) ── */
function CurtainFooter({
  footerRef,
  go,
}: {
  footerRef: React.RefObject<HTMLElement | null>;
  go: (route: string) => void;
}) {
  const lang = currentLang();
  return (
    <footer
      ref={footerRef}
      className="pd-footer"
      data-topbar-tone="dark"
      aria-label="패딩 바닥글"
    >
      <div className="pd-footer-inner">
        <div className="pd-footer-top">
          <div className="pd-footer-about">
            <p className="pd-footer-slogan">흩어진 기록을 모아, 다음 연구가 되도록</p>
            <p className="pd-footer-sub">마진(Margin) 디자인 시스템 · Wanted Montage 4.2.0 기반</p>
          </div>

          <div className="pd-footer-cols">
            <div className="pd-footer-col">
              <strong>문서</strong>
              <button type="button" onClick={() => go("foundations/overview")}>파운데이션</button>
              <button type="button" onClick={() => go("components/button")}>컴포넌트</button>
              <button type="button" onClick={() => go("patterns/list")}>패턴</button>
              <button type="button" onClick={() => go("screens/home")}>화면 시안</button>
            </div>
            <div className="pd-footer-col">
              <strong>소식·서비스</strong>
              <button type="button" onClick={() => go("updates")}>업데이트</button>
              <a href="/">마진 홈으로 ↗</a>
              <div className="pd-footer-lang" role="group" aria-label="언어 선택">
                {LANGUAGES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={lang === item.value}
                    onClick={() => setLang(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pd-footer-lockup" aria-hidden="true">
          <PaddingMark size={132} className="pd-footer-mark" />
          <PaddingWordmark height={92} className="pd-footer-wordmark" />
        </div>
      </div>
    </footer>
  );
}
