import type { ReactNode } from "react";

/** Kokonut AI 부품 앞쪽 8개 문서. 부품 id → SEED 구성 문서 본문. 비어 있는 id는 공통 틀(catalog-entry.tsx)로 그려요. */
export const kokonutDocsA: Record<string, (() => ReactNode) | undefined> = {};
