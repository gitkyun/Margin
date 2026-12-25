import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { t } from "@/lib/i18n";
import { isIncomingOnly } from "@/lib/command-items";
import { useWorkspace } from "@/lib/workspace";
import { AssistantSection } from "@/pages/settings/AssistantSection";
import { DisplaySection } from "@/pages/settings/DisplaySection";
import { LifecycleSection } from "@/pages/settings/LifecycleSection";
import { MeetingCadenceSection } from "@/pages/settings/MeetingCadenceSection";
import { NotificationSection } from "@/pages/settings/NotificationSection";
import { PeopleSection } from "@/pages/settings/PeopleSection";
import { ProfileSection } from "@/pages/settings/ProfileSection";
import { ResearchSection } from "@/pages/settings/ResearchSection";
import { ShortcutSection } from "@/pages/settings/ShortcutSection";
import { UsageSection } from "@/pages/settings/UsageSection";
import { InlineEmpty } from "../common";
import { Icon } from "../icons";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { Press } from "../ui/press";
import {
  ACCOUNT_SECTIONS,
  RESEARCH_SECTIONS,
  isResearchSection,
  resolveSettingsSection,
  sectionLabel,
  withSettings,
  type ResearchSection as ResearchSectionId,
  type SettingsSection,
  type SettingsSectionInfo,
} from "./settings-sections";
import "./settings-dialog.css";

const CLOSE_DEBOUNCE_MS = 400;
/** 받은 검토만 있는 사람(교수님)에게는 보이지 않는 칸 */
const STUDENT_ONLY_SECTIONS = new Set<SettingsSection>(["assistant", "usage"]);

// Montage 대화상자는 층(layer) 밖 규칙으로 크기를 정해, 크기만 인라인 변수로 넘깁니다.
// 실제 값은 settings-dialog.css의 --settings-dialog-*(폭별)에 있습니다.
const FRAME_STYLE = {
  width: "var(--settings-dialog-width)",
  height: "var(--settings-dialog-height)",
  maxWidth: "none",
  maxHeight: "none",
  borderRadius: "var(--settings-dialog-radius)",
  "--modal-content-margin-x": "0px",
  "--modal-content-margin-y": "0px",
  "--modal-content-default-padding-top": "0px",
} as CSSProperties;

/**
 * IA v2 설정 창(07 §1). 왼쪽 목록과 오른쪽 머리(칸 이름, 닫기)는 여기서, 칸마다의 내용은
 * `pages/settings/*Section.tsx`가 같은 줄 규격(settings-parts)으로 그립니다.
 */
export function SettingsDialog({ researchId }: { researchId?: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { data, user } = useWorkspace();
  const incomingOnly = isIncomingOnly(data, user.id);
  const raw = new URLSearchParams(location.search).get("settings");
  const baseResolved = resolveSettingsSection(raw, !!researchId);
  const resolved =
    incomingOnly &&
    baseResolved &&
    baseResolved !== "invalid" &&
    STUDENT_ONLY_SECTIONS.has(baseResolved)
      ? "profile"
      : baseResolved;
  const section = resolved === "invalid" ? null : resolved;
  const [mobileView, setMobileView] = useState<"list" | "content">("content");

  // 틀린 값은 지우고, 연구 밖에서 받은 연구 구획은 프로필로 바꿔 둡니다.
  useEffect(() => {
    if (resolved === null || resolved === raw) return;
    navigate(
      {
        pathname: location.pathname,
        search: withSettings(
          location.search,
          resolved === "invalid" ? null : resolved,
        ),
      },
      { replace: true, state: location.state },
    );
  }, [resolved, raw, location, navigate]);

  useEffect(() => {
    if (!section) setMobileView("content");
  }, [section]);

  const choose = (next: SettingsSection) => {
    setMobileView("content");
    if (next === section) return;
    navigate(
      {
        pathname: location.pathname,
        search: withSettings(location.search, next),
      },
      { replace: true, state: location.state },
    );
  };
  // 닫기가 두 번 불려도(Esc + 바깥 누르기 등) 뒤로 가기는 한 번만 합니다.
  const closing = useRef(false);
  useEffect(() => {
    closing.current = false;
  }, [section]);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    // 저장 안 한 내용 확인 창에서 '취소'하면 창이 남으니, 잠시 뒤 다시 닫을 수 있게 풉니다.
    window.setTimeout(() => (closing.current = false), CLOSE_DEBOUNCE_MS);
    const opened = (location.state as { settingsOpened?: boolean } | null)
      ?.settingsOpened;
    if (opened) navigate(-1);
    else
      navigate(
        {
          pathname: location.pathname,
          search: withSettings(location.search, null),
        },
        { replace: true },
      );
  };

  return (
    <Dialog open={!!section} onOpenChange={(open) => !open && close()}>
      <DialogContent className="settings-dialog" style={FRAME_STYLE} bare>
        {section && (
          <div className="settings-dialog-frame" data-view={mobileView}>
            <SectionList
              current={section}
              inResearch={!!researchId}
              incomingOnly={incomingOnly}
              onChoose={choose}
            />
            <div className="settings-dialog-content">
              <header className="settings-dialog-head">
                <Press
                  className="settings-dialog-back"
                  onClick={() => setMobileView("list")}
                >
                  <Icon name="chevron-left" size={18} />
                  {t("설정")}
                </Press>
                <h2>{sectionLabel(section)}</h2>
              </header>
              {/* 칸을 바꾸면 맨 위에서 다시 시작합니다. */}
              <div className="settings-dialog-body" key={section}>
                <SectionBody section={section} researchId={researchId} />
              </div>
            </div>
            {/* 붙박이 머리 위에 그려지게 내용 뒤에 둡니다. */}
            <Press className="settings-dialog-close" aria-label={t("닫기")} onClick={close}>
              <Icon name="close" size={20} />
            </Press>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SectionList({
  current,
  inResearch,
  incomingOnly,
  onChoose,
}: {
  current: SettingsSection;
  inResearch: boolean;
  incomingOnly: boolean;
  onChoose: (section: SettingsSection) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  // 왼쪽 목록은 ↑/↓로 옮깁니다(07 §1.1 접근성).
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>(".settings-dialog-item") ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(index + step + items.length) % items.length]?.focus();
  };
  const group = <S extends SettingsSection>(
    title: string,
    sections: readonly SettingsSectionInfo<S>[],
  ) => (
    <div className="settings-dialog-group" role="group" aria-label={title}>
      <p aria-hidden>{title}</p>
      {sections.map((item) => (
        <Press
          key={item.id}
          depth={0.98}
          className="settings-dialog-item"
          aria-current={item.id === current ? "page" : undefined}
          onClick={() => onChoose(item.id)}
          data-section={item.id}
        >
          <Icon name={item.icon} size={18} />
          {item.label}
          {/* 휴대폰에서는 목록이 다음 화면으로 들어가는 메뉴예요. */}
          <Icon className="settings-dialog-item-go" name="chevron-right" size={16} />
        </Press>
      ))}
    </div>
  );
  return (
    <nav
      ref={ref}
      className="settings-dialog-nav"
      aria-label={t("설정 항목")}
      onKeyDown={onKeyDown}
    >
      <DialogTitle className="settings-dialog-title">{t("설정")}</DialogTitle>
      {group(
        t("내 계정"),
        incomingOnly
          ? ACCOUNT_SECTIONS.filter((item) => !STUDENT_ONLY_SECTIONS.has(item.id))
          : ACCOUNT_SECTIONS,
      )}
      {inResearch && group(t("이 연구"), RESEARCH_SECTIONS)}
    </nav>
  );
}

function SectionBody({
  section,
  researchId,
}: {
  section: SettingsSection;
  researchId?: string;
}) {
  if (isResearchSection(section))
    return <ResearchSectionBody section={section} researchId={researchId} />;
  switch (section) {
    case "profile":
      return <ProfileSection />;
    case "display":
      return <DisplaySection />;
    case "notifications":
      return <NotificationSection />;
    case "assistant":
      return <AssistantSection />;
    case "usage":
      return <UsageSection />;
    case "shortcuts":
      return <ShortcutSection />;
  }
}

function ResearchSectionBody({
  section,
  researchId,
}: {
  section: ResearchSectionId;
  researchId?: string;
}) {
  const { data } = useWorkspace();
  const research = data.researches.find((r) => r.id === researchId);
  if (!research) return <InlineEmpty>{t("이 연구를 열 수 없어요.")}</InlineEmpty>;
  switch (section) {
    case "research":
      return <ResearchSection research={research} />;
    case "people":
      return <PeopleSection research={research} />;
    case "schedule":
      return <MeetingCadenceSection researchId={research.id} />;
    case "danger":
      return <LifecycleSection research={research} />;
  }
}
