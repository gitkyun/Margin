import type { ReactNode } from "react";
import { FileGlyph } from "@/components/FileGlyph";
import { Icon } from "@/components/icons";

/**
 * 옆 창의 첫 화면: 그림 하나와 짧은 문장, 필요하면 단추 하나.
 * 목록이 잠시 빈 경우(남은 할 일 없음)에는 한 줄짜리 `.panel-empty`를 씁니다.
 */
export function PanelIntro({
  art,
  title,
  text,
  status,
  children,
}: {
  /** 화면이 하는 일을 보여 주는 그림. 읽기 도구에는 숨깁니다. */
  art: ReactNode;
  title?: string;
  text?: ReactNode;
  /** 진행 중인 일을 알리는 자리면 참 */
  status?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="panel-intro" role={status ? "status" : undefined}>
      <div className="panel-intro-art" aria-hidden="true">
        {art}
      </div>
      {title && <p className="panel-intro-title">{title}</p>}
      {text && <p className="panel-intro-text">{text}</p>}
      {children && <div className="panel-intro-action">{children}</div>}
    </div>
  );
}

/** 겹쳐 놓은 PDF 두 장. 여러 편을 한꺼번에 다루는 화면(비교표)의 그림에 씁니다. */
export function PaperPair() {
  return (
    <span className="paper-pair">
      <FileGlyph fileName="paper.pdf" size="lg" />
      <FileGlyph fileName="paper.pdf" size="lg" />
    </span>
  );
}

/** 부채처럼 펼친 종이 세 장. 맨 앞이 PDF이고, `icon`은 오른쪽 아래에 붙는 동작 그림입니다. */
export function PaperFan({ icon }: { icon?: string }) {
  return (
    <span className="paper-fan">
      <FileGlyph size="lg" />
      <FileGlyph size="lg" />
      <FileGlyph fileName="paper.pdf" size="lg" />
      {icon && (
        <span className="paper-fan-badge">
          <Icon name={icon} size={16} variant="thick" />
        </span>
      )}
    </span>
  );
}
