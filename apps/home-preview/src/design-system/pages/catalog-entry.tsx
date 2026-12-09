import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { DocPage, DocSection, Preview, UsedIn } from "../doc";
import "./component-catalog.css";

export type CatalogExample = {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  rule: string;
  usedIn?: { where: string; file: string }[];
  specimen: ReactNode;
  /** 있으면 공통 틀(미리보기·사용 기준) 대신 이 내용을 SEED 구성 본문으로 그리고, 출처 절만 아래에 붙여요. */
  doc?: () => ReactNode;
};

export function CatalogPreview({ children }: { children: ReactNode }) {
  const [narrow, setNarrow] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div className="dsx-catalog-preview">
      <div className="dsx-inline-row">
        <Button
          variant={resolvedTheme === "light" ? "secondary" : "outline"}
          size="sm"
          aria-pressed={resolvedTheme === "light"}
          onClick={() => setTheme("light")}
        >
          {t("라이트")}
        </Button>
        <Button
          variant={resolvedTheme === "dark" ? "secondary" : "outline"}
          size="sm"
          aria-pressed={resolvedTheme === "dark"}
          onClick={() => setTheme("dark")}
        >
          {t("다크")}
        </Button>
        <Button
          variant={narrow ? "secondary" : "outline"}
          size="sm"
          aria-pressed={narrow}
          onClick={() => setNarrow((value) => !value)}
        >
          {t("좁은 폭")} · 360px
        </Button>
      </div>
      <div className="dsx-catalog-specimen" data-narrow={narrow || undefined}>
        {children}
      </div>
    </div>
  );
}

export function CatalogExamplePage({
  example,
  eyebrow,
  source,
}: {
  example: CatalogExample;
  eyebrow: string;
  source: ReactNode;
}) {
  if (example.doc) {
    return (
      <DocPage
        eyebrow={eyebrow}
        title={example.title}
        description={t(example.description)}
      >
        {example.doc()}
        <DocSection id="source" title={t("출처")}>
          {source}
        </DocSection>
      </DocPage>
    );
  }
  return (
    <DocPage
      eyebrow={eyebrow}
      title={example.title}
      description={t(example.description)}
    >
      <DocSection id="preview" title={t("미리보기")}>
        <CatalogPreview>
          <Preview minHeight={0} stack>
            {example.specimen}
          </Preview>
        </CatalogPreview>
      </DocSection>
      <DocSection
        id="usage"
        title={t("사용 기준")}
        description={t(example.rule)}
      >
        {example.usedIn ? (
          <div className="dsx-catalog-usedin">
            <UsedIn
              items={example.usedIn.map(({ where, file }) => ({
                where: t(where),
                file,
              }))}
            />
          </div>
        ) : null}
      </DocSection>
      <DocSection id="source" title={t("출처")}>
        {source}
      </DocSection>
    </DocPage>
  );
}
