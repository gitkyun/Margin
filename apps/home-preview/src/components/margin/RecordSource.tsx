import { Icon } from "@/components/icons";
import { t } from "@/lib/i18n";

export type SourceKind = "memo" | "recording" | "written" | "review";

/** 기록 목록에 쓰는 그림을 실제 출처 이름과 함께 읽습니다. */
export function RecordSource({ kind, label }: { kind: SourceKind; label?: string }) {
  const names = {
    memo: ["edit", t("미팅 메모")],
    recording: ["mic", t("받아쓴 글")],
    written: ["file", t("서면 피드백")],
    review: ["check-circle", t("검토")],
  } as const;
  const [icon, name] = names[kind];
  return (
    <span className="record-source">
      <Icon name={icon} size={16} />
      <span>{label ?? name}</span>
    </span>
  );
}
