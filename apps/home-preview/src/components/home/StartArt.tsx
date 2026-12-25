import { PaperFan } from "@/components/margin-panel/PanelIntro";
import { Icon } from "@/components/icons";
import "./start-art.css";

export type StartKind = "record" | "written" | "review";

/** 목소리 파형 막대의 높이(%) */
const WAVE = [28, 52, 80, 56, 100, 68, 40, 76, 48, 88, 36, 60, 28];

/**
 * 첫 기록을 남기는 길 셋의 그림: 목소리 파형 · 받은 말풍선 · 보낼 원고.
 * 뜻은 옆 글자가 말하므로 읽기 도구에는 숨깁니다. 첫 연구의 홈과 연구 만들기 미리보기가 함께 씁니다.
 */
export function StartArt({ kind }: { kind: StartKind }) {
  return (
    <span className="start-art" aria-hidden="true">
      {kind === "record" ? (
        <span className="start-art-voice">
          <span>
            <Icon name="mic" variant="fill" size={18} />
          </span>
          {WAVE.map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </span>
      ) : kind === "written" ? (
        <span className="start-art-talk">
          <span>
            <i />
            <i />
          </span>
          <span>
            <i />
          </span>
        </span>
      ) : (
        <PaperFan icon="send" />
      )}
    </span>
  );
}
