import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CompactCombobox, CompactSelect } from "@/components/ui/compact-select";
import { DateTimeField } from "@/components/ui/date-field";
import { DialogFooter } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { FileDropzone, FileUploadRow } from "@/components/ui/file-upload";
import { Hint } from "@/components/ui/hint";
import { SearchField } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Icon } from "@/components/icons";
import { useFileDrop } from "@/lib/use-file-drop";
import { t } from "@/lib/i18n";
import { CatalogExamplePage, type CatalogExample } from "./catalog-entry";
import { paddingDocs } from "./padding-docs";

function SheetExample() {
  const [side, setSide] = useState<"left" | "right">("right");
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="dsx-inline-row">
        <Button
          variant="outline"
          onClick={() => {
            setSide("right");
            setOpen(true);
          }}
        >
          {t("알림 열기")}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setSide("left");
            setOpen(true);
          }}
        >
          {t("연구 메뉴 열기")}
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={side}>
          <SheetHeader>
            <SheetTitle>
              {side === "right" ? t("알림") : t("연구 메뉴")}
            </SheetTitle>
            <SheetDescription>{t("문서용 예시예요.")}</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  );
}

function DateExample() {
  const [value, setValue] = useState("2026-12-03T14:00");
  return (
    <DateTimeField value={value} onChange={setValue} label={t("미팅 일정")} />
  );
}

function CompactExample() {
  const [value, setValue] = useState("draft");
  const options = [
    { value: "draft", label: t("초안") },
    { value: "review", label: t("검토 요청") },
  ];
  return (
    <div className="dsx-catalog-demo-stack">
      <CompactSelect
        label={t("문서 상태")}
        value={value}
        onChange={setValue}
        options={options}
        fullWidth
      />
      <CompactCombobox
        label={t("문서 상태 검색")}
        value={value}
        onChange={setValue}
        options={options}
        fullWidth
      />
    </div>
  );
}

function UploadExample() {
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const drop = useFileDrop({
    onSelect: setFile,
    onError: setError,
    noClick: true,
    noKeyboard: true,
  });
  return (
    <div className="dsx-catalog-demo-stack">
      <FileDropzone
        {...drop.getRootProps()}
        label={t("파일 올리기")}
        hint={t("고른 파일은 이 미리보기에만 표시돼요.")}
        onPick={drop.open}
        dragging={drop.isDragActive}
      >
        <input {...drop.getInputProps()} />
      </FileDropzone>
      {error ? <p role="alert">{error}</p> : null}
      {file ? (
        <FileUploadRow
          name={file.name}
          size={file.size}
          onRemove={() => setFile(undefined)}
        />
      ) : null}
      <FileUploadRow
        name="research-sample.pdf"
        state={{ kind: "progress", label: t("올리는 중"), percent: 60 }}
      />
    </div>
  );
}

const examples: CatalogExample[] = [
  {
    id: "sheet",
    title: "Sheet",
    keywords: ["서랍", "시트", "drawer", "알림"],
    description: "알림과 좁은 화면의 연구 메뉴를 여는 판이에요.",
    rule: "알림은 넓은 화면에서 팝업으로, 좁은 화면에서 아래 시트로 열어요. 연구 메뉴는 전체 화면으로 열어요.",
    usedIn: [
      { where: "연구 메뉴와 알림", file: "src/components/WorkspaceShell.tsx" },
    ],
    specimen: <SheetExample />,
  },
  {
    id: "spinner",
    title: "Spinner",
    keywords: ["스피너", "로딩", "loading"],
    description: "진행률을 알 수 없는 작업이 실행 중임을 알려요.",
    rule: "스피너는 장식으로 숨기고 옆의 상태 문구를 읽혀요. 진행률을 알 수 있으면 수치나 진행 막대를 보여 줘요.",
    usedIn: [
      { where: "밀어서 확인", file: "src/components/SlideToConfirm.tsx" },
    ],
    specimen: (
      <span className="dsx-catalog-choice" role="status">
        <Spinner />
        {t("불러오는 중")}
      </span>
    ),
  },
  {
    id: "search-field",
    title: "Search Field",
    keywords: ["검색", "찾기", "검색어 지우기"],
    description: "검색어 입력과 지우기를 한 칸에서 제공해요.",
    rule: "검색 대상이 드러나는 이름을 붙여요. 지우기 버튼은 키보드로 이동할 수 있어야 해요.",
    usedIn: [{ where: "글·자료 목록", file: "src/pages/docs/DocsPage.tsx" }],
    specimen: (
      <SearchField
        aria-label={t("원고 검색")}
        placeholder={t("원고 검색")}
        defaultValue={t("연구 방법")}
      />
    ),
  },
  {
    id: "disclosure",
    title: "Disclosure",
    keywords: ["접기", "펼치기", "collapsible"],
    description: "기록이나 보조 정보를 한 덩어리씩 접고 펴요.",
    rule: "접혀 있어도 내용이 짐작되는 제목을 붙여요. 페이지 내 검색으로 접힌 내용을 찾을 수 있어요.",
    specimen: (
      <Disclosure summary={t("지난 미팅 기록")}>
        <p>{t("문서용 예시예요.")}</p>
      </Disclosure>
    ),
  },
  {
    id: "hint",
    title: "Hint",
    keywords: ["힌트", "툴팁", "shortcut", "tooltip"],
    description: "아이콘에 이름, 한 줄 설명, 단축키를 붙여요.",
    rule: "툴팁을 읽을 수 없어도 아이콘 버튼의 동작을 알 수 있게 버튼 자체에 이름을 붙여요.",
    specimen: (
      <Hint label={t("원고 검색")} shortcut="⌘K">
        <Button size="icon-sm" variant="outline" aria-label={t("원고 검색")}>
          <Icon name="search" />
        </Button>
      </Hint>
    ),
  },
  {
    id: "date-field",
    title: "Date Field",
    keywords: ["날짜", "시각", "DateField", "TimeField", "DateTimeField"],
    description: "날짜와 시각을 달력과 시각 목록으로 입력해요.",
    rule: "날짜는 YYYY-MM-DD, 시각은 HH:mm 문자열로 저장해요. 날짜와 시각을 함께 받으면 날짜를 먼저 골라요.",
    specimen: <DateExample />,
  },
  {
    id: "compact-select",
    title: "Compact Select",
    keywords: ["선택", "combobox", "초성 검색", "CompactCombobox"],
    description: "사이드 창이나 도구 막대처럼 좁은 자리에서 값을 하나 골라요.",
    rule: "항목이 적으면 CompactSelect, 검색이 필요하면 CompactCombobox를 써요.",
    specimen: <CompactExample />,
  },
  {
    id: "file-upload",
    title: "File Upload",
    keywords: [
      "업로드",
      "파일 올리기",
      "dropzone",
      "FileUploadRow",
      "FileDropzone",
    ],
    description:
      "파일 고르기 영역과 이름·크기·진행 상태를 표시하는 파일 행이에요.",
    rule: "고르기와 끌어 놓기는 같은 검증을 거쳐요. 실패한 파일에는 이유와 다시 시도 동작을 붙여요.",
    specimen: <UploadExample />,
  },
  {
    id: "dialog-footer",
    title: "Dialog Footer",
    keywords: ["하단", "대화상자", "ActionArea"],
    description: "대화상자 맨 아래에 설명과 동작을 배치해요.",
    rule: "주 행동을 마지막에 배치하고, 저장 위치처럼 결정에 필요한 정보만 짧게 남겨요.",
    specimen: (
      <DialogFooter caption={t("문서용 예시예요.")}>
        <Button variant="outline">{t("취소")}</Button>
        <Button>{t("저장")}</Button>
      </DialogFooter>
    ),
  },
  {
    id: "textarea",
    title: "Textarea",
    keywords: ["여러 줄", "입력", "TextArea"],
    description: "검토 설명이나 의견처럼 여러 줄이 필요한 입력에 써요.",
    rule: "입력할 내용에 맞춰 최소 줄 수를 정하고, 오류가 나면 라벨 아래에 해결 방법을 안내해요.",
    specimen: (
      <Textarea
        aria-label={t("검토 요청")}
        rows={3}
        defaultValue={t("문서용 예시예요.")}
      />
    ),
  },
];

const sourceFile: Record<string, string> = {
  "search-field": "input",
  "dialog-footer": "dialog",
};

export const paddingComponentEntries = examples.map((base) => ({ ...base, doc: paddingDocs[base.id] })).map((example) => ({
  route: `components/${example.id}`,
  title: example.title,
  description: t(example.description),
  keywords: example.keywords,
  render: () => (
    <CatalogExamplePage
      eyebrow={t("컴포넌트 · 패딩")}
      example={example}
      source={
        <code>
          src/components/ui/{sourceFile[example.id] ?? example.id}.tsx
        </code>
      }
    />
  ),
}));
