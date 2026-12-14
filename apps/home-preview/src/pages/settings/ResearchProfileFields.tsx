import { t, tc } from "@/lib/i18n";
import { FormField } from "@/components/ui/input";
import { TagChips } from "@/components/TagChips";
import { Choice } from "@/components/experience";
import {
  KEYWORD_MAX_LENGTH,
  MAX_KEYWORDS,
  addKeyword,
  citationStyleOptions,
  isKeyword,
} from "@/lib/research-profile";

interface ResearchProfileFieldsProps {
  keywords: string[];
  onKeywordsChange: (keywords: string[]) => void;
  keywordDraft: string;
  onKeywordDraftChange: (draft: string) => void;
  citation: string;
  onCitationChange: (citation: string) => void;
  disabled?: boolean;
}

/** 키워드는 쉼표·세미콜론·줄바꿈으로 나눠요(띄어쓰기는 '질적 연구'처럼 키워드 안에 들어갑니다). */
const KEYWORD_SEPARATOR = /[,;\n]+/;

/**
 * 연구 설정 › 기본 정보의 연구 키워드(칩)와 목표 학회 인용 양식.
 * 값은 연구 기본 정보 저장 버튼으로 함께 저장합니다(rms_researches.data).
 */
export function ResearchProfileFields({
  keywords,
  onKeywordsChange,
  keywordDraft,
  onKeywordDraftChange,
  citation,
  onCitationChange,
  disabled = false,
}: ResearchProfileFieldsProps) {
  return (
    <>
      <fieldset disabled={disabled} className="research-keyword-field">
        <FormField
          label={
            <>
              {t("연구 키워드")} <small>{tc("optional", "선택")}</small>
            </>
          }
          hint={t(
            "Enter나 쉼표로 구분하세요. 최대 {count}개까지, 각 {length}자 이내로 입력해 주세요.",
            { count: MAX_KEYWORDS, length: KEYWORD_MAX_LENGTH },
          )}
        >
          <TagChips
            values={keywords}
            onChange={onKeywordsChange}
            draft={keywordDraft}
            onDraftChange={onKeywordDraftChange}
            add={addKeyword}
            isValid={isKeyword}
            max={MAX_KEYWORDS}
            separator={KEYWORD_SEPARATOR}
            maxLength={KEYWORD_MAX_LENGTH}
            fullNote={t("키워드는 {count}개까지 적을 수 있어요.", {
              count: MAX_KEYWORDS,
            })}
            placeholder={t("예: 질적 연구, 지도 미팅")}
          />
        </FormField>
      </fieldset>
      <FormField
        label={
          <>
            {t("인용 양식")} <small>{tc("optional", "선택")}</small>
          </>
        }
        hint={t(
          "연구 정보에만 저장돼요. 원고는 바뀌지 않아요.",
        )}
      >
        <Choice
          value={citation}
          label={t("인용 양식")}
          options={citationStyleOptions()}
          onChange={onCitationChange}
          disabled={disabled}
        />
      </FormField>
    </>
  );
}
