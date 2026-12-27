import { t } from "@/lib/i18n";
import type { ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import { Icon } from "@/components/icons";
import { Choice } from "@/components/experience";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";

const ICON = 18;

/** 문단 형식: 본문과 제목 세 단계. 값은 제목 단계 숫자이고 본문은 0입니다. */
const BLOCK_OPTIONS = [
  { value: "0", label: t("본문") },
  { value: "1", label: t("제목 1") },
  { value: "2", label: t("제목 2") },
  { value: "3", label: t("제목 3") },
];
type HeadingLevel = 1 | 2 | 3;

function currentBlock(editor: Editor | null) {
  if (!editor) return "0";
  const level = ([1, 2, 3] as const).find((l) =>
    editor.isActive("heading", { level: l }),
  );
  return String(level ?? 0);
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Hint label={label} position="bottom-center">
      <button
        type="button"
        className="editor-tool"
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        // 누를 때 본문의 선택 영역이 풀리지 않게 합니다.
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
      >
        {children}
      </button>
    </Hint>
  );
}

/**
 * 글쓰기 서식 도구 줄(IA v2 05 §3.4 도구 줄 1). 문서 위에 붙어 따라오고, 왼쪽부터
 * 되돌리기 → 문단 형식 → 글자 서식 → 목록·인용 → 표 순서로 묶습니다.
 * 문장을 다루는 일(피드백 확인, 문장 점검)은 오른쪽 끝에 두어 글을 내려도 손이 닿습니다.
 */
export function EditorToolbar({
  editor,
  feedback,
  review,
}: {
  editor: Editor | null;
  feedback?: ReactNode;
  review: {
    disabled: boolean;
    hint: string;
    selection: boolean;
    onStart: () => void;
  };
}) {
  const chain = () => editor?.chain().focus();
  const marks = [
    {
      type: "bold",
      label: t("굵게"),
      icon: "bold",
      run: () => chain()?.toggleBold().run(),
    },
    {
      type: "italic",
      label: t("기울임"),
      icon: "italic",
      run: () => chain()?.toggleItalic().run(),
    },
    {
      type: "strike",
      label: t("취소선"),
      icon: "strikethrough",
      run: () => chain()?.toggleStrike().run(),
    },
  ];
  const blocks = [
    {
      type: "bulletList",
      label: t("글머리 목록"),
      icon: "list",
      run: () => chain()?.toggleBulletList().run(),
    },
    {
      type: "orderedList",
      label: t("번호 목록"),
      icon: "ordered-list",
      run: () => chain()?.toggleOrderedList().run(),
    },
    {
      type: "blockquote",
      label: t("인용문"),
      icon: "quote",
      run: () => chain()?.toggleBlockquote().run(),
    },
  ];
  return (
    <div className="editor-bar">
      <div className="editor-toolbar" role="toolbar" aria-label={t("문서 서식")}>
        <Tool
          label={t("실행 취소")}
          disabled={!editor?.can().undo()}
          onClick={() => chain()?.undo().run()}
        >
          <Icon name="undo" size={ICON} />
        </Tool>
        <Tool
          label={t("다시 실행")}
          disabled={!editor?.can().redo()}
          onClick={() => chain()?.redo().run()}
        >
          <Icon name="undo" size={ICON} className="-scale-x-100" />
        </Tool>
        <i aria-hidden="true" />
        <Choice
          compact
          label={t("문단 형식")}
          value={currentBlock(editor)}
          options={BLOCK_OPTIONS}
          onChange={(value) => {
            const level = Number(value);
            if (level)
              chain()
                ?.setHeading({ level: level as HeadingLevel })
                .run();
            else chain()?.setParagraph().run();
          }}
        />
        <i aria-hidden="true" />
        {marks.map(({ type, label, icon, run }) => (
          <Tool
            key={type}
            label={label}
            active={editor?.isActive(type)}
            onClick={run}
          >
            <Icon name={icon} size={ICON} active={editor?.isActive(type)} />
          </Tool>
        ))}
        <i aria-hidden="true" />
        {blocks.map(({ type, label, icon, run }) => (
          <Tool
            key={type}
            label={label}
            active={editor?.isActive(type)}
            onClick={run}
          >
            <Icon name={icon} size={ICON} active={editor?.isActive(type)} />
          </Tool>
        ))}
        <i aria-hidden="true" />
        <Tool
          label={t("표 추가")}
          onClick={() =>
            chain()?.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <Icon name="table" size={ICON} />
        </Tool>
        {editor?.isActive("table") && (
          <Tool label={t("행 추가")} onClick={() => chain()?.addRowAfter().run()}>
            <Icon name="plus" size={ICON} />
          </Tool>
        )}
        <Tool
          label={t("서식 지우기")}
          onClick={() => chain()?.unsetAllMarks().clearNodes().run()}
        >
          <Icon name="clear-format" size={ICON} />
        </Tool>
      </div>
      <div className="editor-bar-aside">
        {feedback}
        <Hint label={review.hint} position="bottom-center">
          <span>
            <Button
              variant="ghost"
              size="sm"
              disabled={review.disabled}
              // 누를 때 본문의 선택 영역이 풀리지 않게 합니다(고른 부분만 점검).
              onMouseDown={(e) => e.preventDefault()}
              onClick={review.onStart}
            >
              <Icon name="sparkles" size={16} />
              {review.selection ? t("선택 문장 점검") : t("문장 점검")}
            </Button>
          </span>
        </Hint>
      </div>
    </div>
  );
}
