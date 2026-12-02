import { Badge } from "@/components/ui/badge";
import { Asset } from "@/components/ui/asset";
import { Icon } from "@/components/icons";
import { PaddingMark, PaddingWordmark } from "./PaddingMark";
import "./home.css";

/**
 * 패딩 첫 화면. 당근 SEED 첫 화면의 구성(큰 도형 그래픽 → 바둑판 진열)을 따르고,
 * 색은 마진 파랑 계열, 떠 있는 층은 마진 유리 재질로 바꿨습니다.
 */
export function PaddingHome({ go }: { go: (route: string) => void }) {
  return (
    <div className="pd-home">
      <Hero />
      <div className="pd-intro">
        <h1>
          본문은 종이처럼 조용하게,
          <br />
          돕는 층은 떠서 가볍게.
        </h1>
        <p>패딩은 마진의 디자인 시스템이에요. Montage 토큰 위에 마진의 부품과 규칙을 쌓았어요.</p>
        <div className="pd-intro-actions">
          <button type="button" className="pd-cta is-primary" onClick={() => go("foundations/color")}>
            시작하기
            <Icon name="arrow-right" size={16} />
          </button>
          <button type="button" className="pd-cta" onClick={() => go("components/button")}>
            컴포넌트 보기
          </button>
        </div>
      </div>
      <Bento go={go} />
    </div>
  );
}

function Hero() {
  return (
    <div className="pd-hero" aria-hidden="true">
      <span className="pd-hero-dot" />
      <div className="pd-hero-stack">
        <span className="is-1" />
        <span className="is-2" />
        <span className="is-3" />
      </div>
      <div className="pd-hero-band">
        <span className="is-pale" />
        <span className="is-brand" />
        <span className="is-deep" />
        <span className="is-ink" />
      </div>
    </div>
  );
}

function Bento({ go }: { go: (route: string) => void }) {
  return (
    <div className="pd-bento">
      <button type="button" className="pd-tile is-chips" onClick={() => go("components/badge")} aria-label="Badge 보기">
        <span className="pd-chip is-a">D-2</span>
        <span className="pd-chip is-b">반영</span>
        <span className="pd-chip is-c">7-1</span>
        <span className="pd-chip is-d">교수님께 보내기</span>
        <span className="pd-chip-round">
          <Icon name="plus" size={28} />
        </span>
      </button>

      <button type="button" className="pd-tile is-paper" onClick={() => go("components/button-group")} aria-label="Button Group 보기">
        <span className="pd-paper">
          <span className="pd-paper-line">2.3 선행연구 비교 기준</span>
          <span className="pd-paper-text">
            서로 다른 연구가 참여자의 경험을 어떻게 기록했는지 <mark>비교하기 위해 세 가지 기준</mark>을 세웠다.
          </span>
          <span className="pd-paper-bar" aria-hidden="true">
            <span className="ds-button-group ds-glass" data-material="regular">
              <span className="ds-button-group-item">
                <Icon name="edit" size={16} />
                형광펜
              </span>
              <span className="ds-button-group-item">
                <Icon name="chat" size={16} />
                고칠 것
              </span>
              <span className="ds-button-group-separator" />
              <span className="ds-button-group-item" data-icon-only="">
                <Icon name="sparkles" size={16} />
              </span>
            </span>
          </span>
        </span>
        <span className="pd-float-badge">
          <Badge tone="neutral" variant="glass" dot>
            방금 전
          </Badge>
        </span>
      </button>

      <button type="button" className="pd-tile is-icons" onClick={() => go("components/asset")} aria-label="Asset 보기">
        {(
          [
            ["mic", "brand"],
            ["calendar", "violet"],
            ["check-circle", "green"],
            ["file", "neutral"],
            ["send", "brand"],
            ["bell", "amber"],
            ["folder", "neutral"],
            ["chat", "violet"],
            ["tasks", "green"],
            ["search", "neutral"],
            ["link", "brand"],
            ["sparkles", "violet"],
          ] as const
        ).map(([icon, tone]) => (
          <Asset key={icon} icon={icon} tone={tone} shape="square" size="lg" />
        ))}
      </button>

      <div className="pd-tile is-mark" aria-hidden="true">
        <span className="pd-mark-dot" />
        <PaddingMark size={112} />
      </div>

      <button type="button" className="pd-tile is-menu" onClick={() => go("components/menu")} aria-label="Menu 보기">
        <span className="pd-menu-art" aria-hidden="true">
          <span className="is-a" />
          <span className="is-b" />
          <span className="is-c" />
        </span>
        <span className="pd-menu ds-glass" data-material="regular">
          <span><Icon name="mic" size={18} />미팅 기록</span>
          <span><Icon name="file" size={18} />원고</span>
          <span><Icon name="tasks" size={18} />고칠 것</span>
        </span>
        <span className="pd-menu ds-glass" data-material="regular">
          <span><Icon name="send" size={18} />교수님께 보내기</span>
        </span>
        <span className="pd-menu-close ds-glass" data-material="regular">
          <Icon name="close" size={20} />
        </span>
      </button>

      <div className="pd-tile is-brand" aria-hidden="true">
        <PaddingMark size={168} className="pd-brand-glyph" accent="#fff" />
        <PaddingWordmark height={72} />
      </div>
    </div>
  );
}
