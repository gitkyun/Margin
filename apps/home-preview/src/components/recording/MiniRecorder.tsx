import { t } from "@/lib/i18n";
import { Link } from "react-router-dom";
import { useWorkspace } from "@/lib/workspace";
import { clockText } from "@/lib/recording-timeline";
import { Icon } from "../icons";
import { LiveWaveform } from "./LiveWaveform";
import { Hint } from "../ui/hint";
import { useOptionalRecorder } from "./RecordingProvider";
import "./recording.css";

/**
 * 화면 아래의 녹음 막대. 녹음 중이거나 저장 전인 녹음이 있고,
 * 그 녹음 패널이 화면에 보이지 않을 때만 나타나요(파형·경과 시간·일시정지·마치기·미팅으로).
 * RecordingProvider(scope="app") 밖이면 아무것도 그리지 않아요.
 */
export function MiniRecorder() {
  const recorder = useOptionalRecorder();
  const { data } = useWorkspace();
  if (!recorder?.session || recorder.state === "idle" || recorder.panelVisible)
    return null;
  const { session, state, seconds } = recorder;
  const meeting = data.meetings.find((m) => m.id === session.meetingId);
  const capturing =
    state === "recording" || state === "paused" || state === "starting";
  const label =
    state === "recording"
      ? t("녹음 중")
      : state === "paused"
        ? t("일시정지")
        : state === "starting"
          ? t("마이크 연결 중")
          : state === "finishing"
            ? t("마무리 중")
            : state === "uploading"
              ? t("저장 중")
              : t("저장 전 녹음");
  const href = `/r/${session.researchId}/meetings/${session.meetingId}?tab=record#meeting-recording`;
  const recording = state === "recording";
  return (
    <div
      className="mini-recorder"
      data-state={state}
      data-alert={recorder.alert ?? undefined}
      role="group"
      aria-label={t("녹음 막대")}
    >
      {/* 녹음 중에는 파형이, 그 밖에는 상태 글자가 지금 상태를 알려요. */}
      {capturing && state !== "starting" ? (
        <LiveWaveform
          className="mini-recorder-wave"
          analyser={recorder.analyser}
          active={recording}
          bars={14}
          label={label}
        />
      ) : (
        <span className="mini-recorder-dot" aria-hidden />
      )}
      <span className="mini-recorder-copy">
        <span className="mini-recorder-time">{clockText(seconds * 1000)}</span>
        <strong className={recording ? "sr-only" : undefined}>{label}</strong>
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
              disabled={state === "starting"}
              aria-label={
                recorder.moments
                  ? t("지금 표시 · 표시 {count}개", { count: recorder.moments })
                  : t("지금 표시")
              }
              onClick={recorder.markNow}
            >
              <Icon name="flag" variant="fill" size={16} />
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
