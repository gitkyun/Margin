import { t } from "@/lib/i18n";
import { Link } from "react-router-dom";
import { useWorkspace } from "@/lib/workspace";
import { clockText } from "@/lib/recording-timeline";
import { Icon } from "../icons";
import { Button } from "../ui/button";
import { Hint } from "../ui/hint";
import { useOptionalRecorder, type CaptureState } from "./RecordingProvider";
import "./recording.css";

/** 녹음 상태 이름. 아래 녹음 막대와 휴대폰 홈의 녹음 카드가 같은 말을 씁니다. */
export function recorderStateLabel(state: CaptureState): string {
  switch (state) {
    case "recording":
      return t("녹음 중");
    case "paused":
      return t("일시정지");
    case "starting":
      return t("마이크 연결 중");
    case "finishing":
      return t("마무리 중");
    case "uploading":
      return t("저장 중");
    default:
      return t("저장 전 녹음");
  }
}

/**
 * 녹음 막대(D8). 넓은 화면은 상단 막대 가운데(placement="top"), 휴대폰은 화면 아래(placement="bottom")에
 * 두고, 녹음 중이거나 저장 전인 녹음이 있으며 그 녹음 패널이 화면에 보이지 않을 때만 나타나요.
 * 녹음 중 표시는 빨간 점 하나와 '녹음 중', 경과 시간이에요(D7). 색을 못 봐도 글자로 상태를 알 수 있어요.
 * RecordingProvider(scope="app") 밖이면 아무것도 그리지 않아요.
 */
export function MiniRecorder({
  placement,
}: {
  placement: "top" | "bottom";
}) {
  const recorder = useOptionalRecorder();
  const { data } = useWorkspace();
  // 지난번에 저장하지 못한 녹음이 남아 있으면 어느 화면에서든 다시 올릴 수 있게 알려요.
  if (recorder?.recovery && recorder.state === "idle" && !recorder.panelVisible) {
    const left = recorder.recovery;
    const meeting = data.meetings.find((m) => m.id === left.meetingId);
    return (
      <div
        className="mini-recorder"
        data-placement={placement}
        data-state="recovery"
        role="group"
        aria-label={t("저장되지 않은 녹음")}
      >
        <span className="mini-recorder-dot" aria-hidden />
        <span className="mini-recorder-copy">
          <strong>{t("저장되지 않은 녹음")}</strong>
          <span className="mini-recorder-time">
            {clockText(left.seconds * 1000)}
          </span>
          {meeting && (
            <span className="mini-recorder-title" title={meeting.title}>
              {meeting.title}
            </span>
          )}
        </span>
        <Button size="xs" onClick={() => void recorder.recover()}>
          {t("다시 올리기")}
        </Button>
        <Hint label={t("미팅으로")} position="bottom-center">
          <Link
            className="mini-recorder-button"
            to={`/r/${left.researchId}/meetings/${left.meetingId}?tab=record`}
            aria-label={t("미팅으로")}
          >
            <Icon name="arrow-right" size={16} />
          </Link>
        </Hint>
      </div>
    );
  }
  if (!recorder?.session || recorder.state === "idle" || recorder.panelVisible)
    return null;
  const { session, state, seconds } = recorder;
  const meeting = data.meetings.find((m) => m.id === session.meetingId);
  const capturing =
    state === "recording" || state === "paused" || state === "starting";
  const label = recorderStateLabel(state);
  const href = `/r/${session.researchId}/meetings/${session.meetingId}?tab=record#meeting-recording`;
  return (
    <div
      className="mini-recorder"
      data-placement={placement}
      data-state={state}
      data-alert={recorder.alert ?? undefined}
      role="group"
      aria-label={t("녹음 막대")}
    >
      <span className="mini-recorder-dot" aria-hidden />
      <span className="mini-recorder-copy">
        <strong>{label}</strong>
        <span className="mini-recorder-time">{clockText(seconds * 1000)}</span>
        {meeting && (
          <span className="mini-recorder-title" title={meeting.title}>
            {meeting.title}
          </span>
        )}
      </span>
      {recorder.alert && (
        <span className="sr-only" role="status">
          {t("미팅으로 돌아가 녹음 상태를 확인해 주세요.")}
        </span>
      )}
      {capturing && (
        <>
          <button
            type="button"
            className="mini-recorder-button"
            disabled={state === "starting"}
            aria-label={state === "paused" ? t("계속 녹음") : t("일시정지")}
            onClick={recorder.togglePause}
          >
            <Icon name={state === "paused" ? "play" : "pause"} size={16} />
          </button>
          <Hint label={t("지금 표시 (⌘/Ctrl+Shift+Enter)")}>
            <button
              type="button"
              className="mini-recorder-button"
              disabled={state !== "recording"}
              aria-label={
                recorder.moments
                  ? t("지금 표시 · 표시 {count}개", { count: recorder.moments })
                  : t("지금 표시")
              }
              onClick={recorder.markNow}
            >
              <Icon name="mark" variant="fill" size={16} />
              {recorder.moments > 0 && (
                <span className="mini-recorder-count" aria-hidden>
                  {recorder.moments}
                </span>
              )}
            </button>
          </Hint>
          <button
            type="button"
            className="mini-recorder-button mini-recorder-stop"
            disabled={state === "starting"}
            aria-label={t("녹음 마치기")}
            onClick={recorder.stop}
          >
            <Icon name="stop" variant="fill" size={14} />
          </button>
        </>
      )}
      <Hint
        label={state === "review" ? t("저장하러 가기") : t("미팅으로")}
        position="bottom-center"
      >
        <Link
          className="mini-recorder-button"
          to={href}
          aria-label={state === "review" ? t("저장하러 가기") : t("미팅으로")}
        >
          <Icon name="arrow-right" size={16} />
        </Link>
      </Hint>
    </div>
  );
}
