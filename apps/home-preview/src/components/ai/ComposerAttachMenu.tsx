import { Icon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Press } from "@/components/ui/press";
import { t } from "@/lib/i18n";
import "./composer.css";

/**
 * 연구 도우미 입력창의 `+`. 붙일 수 있는 것을 그림과 이름이 있는 목록으로 엽니다.
 * 사진은 서버가 이미지 첨부를 받지 않아 두지 않습니다(QA-27).
 */
export function ComposerAttachMenu({
  disabled = false,
  voiceActive = false,
  onAttachFile,
  onToggleVoice,
  onPickSource,
}: {
  disabled?: boolean;
  voiceActive?: boolean;
  onAttachFile: () => void;
  onToggleVoice: () => void;
  onPickSource: () => void;
}) {
  const label = t("첨부와 입력 도구 열기");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Press className="composer-plus" disabled={disabled} aria-label={label} title={label}>
          <Icon name="plus" size={18} />
        </Press>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" label={label} contentSx={{
          width: "calc(200px * var(--ui-scale, 1))",
          "& [role='menu']": { gap: 0, paddingBlock: "var(--spacing-4)" },
          "& [role='menuitem']": { paddingBlock: "var(--spacing-8)" },
        }}>
        <DropdownMenuItem onSelect={onAttachFile}>
          <Icon name="file" size={18} variant="fill" />
          {t("파일 첨부")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onPickSource}>
          <Icon name="folder" size={18} variant="fill" />
          {t("연구 자료 첨부")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onToggleVoice}>
          <Icon name={voiceActive ? "mic-off" : "mic"} size={18} variant="fill" />
          {voiceActive ? t("음성 입력 끄기") : t("음성으로 질문 입력")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
