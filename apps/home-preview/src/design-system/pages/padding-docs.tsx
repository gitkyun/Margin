import type { ReactNode } from "react";

/** 패딩 부품(padding-components.tsx) 문서. 부품 id → SEED 구성 문서 본문. 비어 있는 id는 공통 틀(catalog-entry.tsx)로 그려요. */
export const paddingDocs: Record<string, (() => ReactNode) | undefined> = {};
