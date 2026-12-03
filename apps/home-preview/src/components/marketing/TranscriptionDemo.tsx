import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { RecordingAudioPlayer } from "@/components/recording/RecordingAudioPlayer";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { KoreanLiveSpeech, recognitionConstructor, type SpeechSnapshot } from "@/lib/live-speech";
import "./transcription-demo.css";

const voiceSample = [
  { start: 0, time: "00:00", text: t("다음 미팅 전까지 선행연구 다섯 편을 같은 기준으로 비교해 봐요.") },
  { start: 5.9, time: "00:05", text: t("연구 목적, 자료 수집 방법, 분석 관점을 표에 적어 주세요.") },
  { start: 12.4, time: "00:12", text: t("그리고 그 기준을 고른 이유도 함께 적어 주세요.") },
];

export function TranscriptionDemo() {
  const audioId = useId();
  const [mode, setMode] = useState<"sample" | "live" | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [speech, setSpeech] = useState<SpeechSnapshot | null>(null);
  const engine = useRef<KoreanLiveSpeech | null>(null);
  const Recognition = recognitionConstructor();
  const listening = speech?.state === "starting" || speech?.state === "listening";
  const failed = speech?.state === "error" || speech?.state === "unsupported";

  useEffect(() => () => engine.current?.dispose(), []);

  function startLive() {
    if (!Recognition || listening) return;
    const audio = document.getElementById(audioId);
    if (audio instanceof HTMLAudioElement) audio.pause();
    engine.current?.dispose();
    setMode("live");
    const next = new KoreanLiveSpeech(Recognition, setSpeech);
    engine.current = next;
    next.start();
  }

  function startSample() {
    engine.current?.dispose();
    engine.current = null;
    setSpeech(null);
    setMode("sample");
  }

  return (
    <section className="lp-section lp-voice" id="ai-work" aria-labelledby="voice-demo-title">
      <div className="lp-voice-stage">
        <div className="lp-voice-copy">
          <h2 id="voice-demo-title">{t("미팅에서 한 말이 글로 남아요")}</h2>
          <p>{t("예시 음성을 틀면, 듣고 있는 부분이 글로 따라 나와요.")}</p>
        </div>
        <div className="lp-voice-glass" data-open={mode !== null || undefined}>
          <div className="lp-voice-meta">
            <Icon name="mic" size={18} />
            <span>{t("논문 지도 미팅")}</span>
            <small>{t("예시 음성")}</small>
          </div>
          <RecordingAudioPlayer
            audioId={audioId}
            src="/demo/meeting-ko.mp3"
            preload="none"
            initialDuration={17.16}
            label={t("논문 지도 미팅 예시 음성")}
            fileName="margin-demo-ko.mp3"
            onPlaybackStart={startSample}
            onPlaybackTime={setSeconds}
          />
          {mode !== null && (
            <div className="lp-voice-transcript" aria-labelledby="voice-transcript-title">
              <h3 id="voice-transcript-title">
                {mode === "sample" ? t("예시에서 받아쓴 글") : t("받아쓴 글")}
              </h3>
              {mode === "sample" ? (
                <ol>
                  {voiceSample.filter(({ start }) => start <= seconds).map(({ time, text }) => (
                    <li key={time}><time>{time}</time><span>{text}</span></li>
                  ))}
                </ol>
              ) : (
                <>
                  <p className="lp-voice-status" role="status">
                    {failed
                      ? t("받아쓰기를 시작하거나 이어가지 못했어요. 마이크 권한과 인터넷 연결을 확인해 주세요.")
                      : listening
                        ? t("한국어로 말해 보세요.")
                        : t("받아쓰기를 마쳤어요.")}
                  </p>
                  {speech?.text && <p className="lp-voice-live-text">{speech.text}</p>}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <details className="lp-voice-try" onToggle={(event) => {
        if (!event.currentTarget.open && listening) void engine.current?.finish();
      }}>
        <summary>{t("내 목소리로 해보기")}</summary>
        <p>{Recognition
          ? t("브라우저의 음성 인식 서비스가 마이크 음성을 처리할 수 있어요. 마진에는 음성이나 글을 저장하지 않아요.")
          : t("이 브라우저에서는 실시간 받아쓰기를 지원하지 않아요. 위의 예시를 재생해 보세요.")}</p>
        {Recognition && (
          <Button size="sm" onClick={listening ? () => void engine.current?.finish() : startLive}>
            {listening ? t("받아쓰기 멈추기") : t("마이크 켜기")}
          </Button>
        )}
      </details>
    </section>
  );
}
