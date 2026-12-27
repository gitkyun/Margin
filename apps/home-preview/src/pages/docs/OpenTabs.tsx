import { t } from "@/lib/i18n";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/lib/workspace";
import {
  closeTab,
  docsListHref,
  moveTab,
  neighborTab,
  openTab,
  readTabs,
  updateTabPosition,
  writeTabs,
  type OpenTab,
} from "@/lib/open-tabs";
import { flushEditor } from "@/lib/editor-flush";
import { Button } from "@/components/ui/button";
import { HeaderSlot, TitleSlot, ToolbarSlot, usePaper } from "@/components/margin/Paper";
import { part } from "@/parts/store";
import "./docs.css";

const DRAG_TYPE = "application/x-margin-doc-tab";

function tabScrollArea(tabBar: HTMLElement | null) {
  const content = tabBar?.closest<HTMLElement>("#main-content");
  return content && /auto|scroll/.test(getComputedStyle(content).overflowY)
    ? content
    : document.scrollingElement;
}

/**
 * 글 편집(W2)·자료 보기(W3) 위의 열어 둔 탭 줄(IA v2 05 §3.2).
 * 지금 연 글·자료를 탭으로 더하고, 보관했거나 볼 수 없는 것은 조용히 뺍니다.
 */
export function DocTabsFrame({
  kind,
  children,
}: {
  kind: "w" | "m";
  children: ReactNode;
}) {
  const { researchId = "", documentId, materialId } = useParams();
  const id = (kind === "w" ? documentId : materialId) ?? "";
  const { data, user } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const headingAnchor = new URLSearchParams(location.search).get("at");
  const tabBar = useRef<HTMLElement>(null);
  const paper = usePaper();
  const [titleSlot, setTitleSlot] = useState<HTMLDivElement | null>(null);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLDivElement | null>(null);
  const [tabs, setTabs] = useState<OpenTab[]>(() => readTabs(researchId));
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const titleOf = (tab: Pick<OpenTab, "kind" | "id">) =>
    tab.kind === "w"
      ? data.documents.find(
          (d) =>
            d.id === tab.id && d.researchId === researchId && !d.archivedAt,
        )?.title
      : data.materials.find(
          (m) =>
            m.id === tab.id && m.researchId === researchId && !m.archivedAt,
        )?.title;
  const exists = (tab: OpenTab) => titleOf(tab) !== undefined;

  // 닫는 중인 탭. 저장으로 기록이 바뀌어 아래 효과가 다시 돌아도 되살리지 않습니다.
  const closing = useRef<string | null>(null);
  // 연 글·자료를 탭에 더합니다(있을 때만). 다른 창에서 바뀐 탭도 함께 읽습니다.
  useEffect(() => {
    if (!id) return;
    if (closing.current === `${kind}:${id}`) return;
    closing.current = null;
    const current = { kind, id };
    if (!exists({ ...current, seen: 0 })) return;
    const next = openTab(readTabs(researchId), current, Date.now()).filter(
      exists,
    );
    writeTabs(researchId, next);
    setTabs(next);
  }, [researchId, kind, id, data.documents, data.materials]);

  // PDF 쪽 번호가 바뀌면 현재 탭에 기억해 전환 뒤 다시 돌아와도 같은 쪽으로 복원합니다(DOC-07).
  useEffect(() => {
    if (kind !== "m" || !id) return;
    const search = new URLSearchParams(location.search);
    const rawPage = Number(search.get("page"));
    const versionId = search.get("ver") ?? search.get("version");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.round(rawPage) : 1;
    const stored = readTabs(researchId);
    const existing = stored.find((tab) => tab.kind === "m" && tab.id === id);
    if (!existing || ((existing.page ?? 1) === page && (existing.versionId ?? null) === versionId)) return;
    const next = updateTabPosition(stored, { kind: "m", id }, { page, versionId });
    writeTabs(researchId, next);
    setTabs(next);
  }, [researchId, kind, id, location.search]);

  // 원고 탭을 다시 열었을 때 본문을 이전 위치로 돌립니다(DOC-07).
  useEffect(() => {
    if (!id || (kind === "w" && headingAnchor)) return;
    const savedScroll =
      kind === "w"
        ? readTabs(researchId).find((tab) => tab.kind === "w" && tab.id === id)
            ?.scrollY
        : 0;
    const frame = requestAnimationFrame(() => {
      const area = tabScrollArea(tabBar.current);
      if (savedScroll || area !== document.scrollingElement)
        area?.scrollTo({ top: savedScroll ?? 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [researchId, kind, id, headingAnchor]);

  const visible = tabs.filter(exists);
  const listHref = docsListHref(researchId, user.id);
  function hrefOf(tab: Pick<OpenTab, "kind" | "id" | "page" | "versionId">) {
    const href = `/r/${researchId}/docs/${tab.kind}/${tab.id}`;
    if (tab.kind !== "m") return href;
    const search = new URLSearchParams();
    if (tab.versionId) search.set("ver", tab.versionId);
    if (tab.page && tab.page > 1) search.set("page", String(tab.page));
    return search.size ? `${href}?${search}` : href;
  }
  function update(next: OpenTab[]) {
    writeTabs(researchId, next);
    setTabs(next);
  }
  /** 지금 보는 글을 떠나기 전에 작업 위치와 저장 안 한 내용을 먼저 저장합니다(05 §3.2, DOC-07). */
  async function leave(href: string) {
    if (kind === "w" && id) {
      const next = updateTabPosition(
        readTabs(researchId),
        { kind: "w", id },
        { scrollY: tabScrollArea(tabBar.current)?.scrollTop ?? 0 },
      );
      update(next);
      await flushEditor(id);
    }
    // 저장에 실패했으면 화면의 이동 보호가 '저장하지 않고 이동할까요?'를 띄웁니다.
    navigate(href);
  }
  async function close(tab: OpenTab) {
    const current = tab.kind === kind && tab.id === id;
    const neighbor = neighborTab(visible, tab);
    if (!current) {
      update(closeTab(tabs, tab));
      return;
    }
    // 지금 보던 탭을 닫으면 먼저 저장하고 옆 탭으로, 없으면 목록으로 갑니다.
    const target = neighbor ? hrefOf(neighbor) : listHref;
    if (kind === "w" && id && !(await flushEditor(id))) {
      // 저장하지 못했으면 탭은 그대로 두고 이동만 시도합니다(이동 보호가 확인을 띄움).
      navigate(target);
      return;
    }
    closing.current = `${tab.kind}:${tab.id}`;
    // 저장하는 사이 탭 목록이 다시 쓰였을 수 있어 저장된 목록에서 닫습니다.
    update(closeTab(readTabs(researchId), tab));
    navigate(target);
  }
  function move(from: number, to: number) {
    const a = visible[from],
      b = visible[to];
    if (!a || !b) return;
    update(moveTab(tabs, tabs.indexOf(a), tabs.indexOf(b)));
  }

  // 부분 시안 doc-tabs 1: 탭 대신 위 경로. 열어 둔 다른 글·자료는 지금 이름을 누르면 나오는 메뉴로 옮겨 다닙니다.
  if (part("doc-tabs") === 1) {
    const current = visible.find((tab) => tab.kind === kind && tab.id === id);
    const others = visible.filter((tab) => tab !== current);
    const title = titleOf({ kind, id }) ?? "";
    return (
      <>
        <nav ref={tabBar} className="doc-tabs doc-crumbs" aria-label={t("현재 위치")}>
          <Link
            className="doc-crumb-root"
            to={listHref}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
              event.preventDefault();
              void leave(listHref);
            }}
          >
            {t("원고")}
          </Link>
          <Icon name="chevron-right" size={14} />
          {current && others.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button
                  className="doc-crumb-current"
                  variant="ghost"
                  size="sm"
                  aria-label={t("{title}, 열어 둔 글과 자료", { title })}
                >
                  {title}
                  <Icon name="chevron-down" size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {others.map((tab) => (
                  <DropdownMenuItem
                    key={`${tab.kind}:${tab.id}`}
                    onSelect={() => void leave(hrefOf(tab))}
                  >
                    <Icon name={tab.kind === "w" ? "edit" : "file"} size={16} />
                    {titleOf(tab)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void close(current)}>
                  {t("이 문서 닫기")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="doc-crumb-current" aria-current="page">
              {title}
            </span>
          )}
        </nav>
        {children}
      </>
    );
  }

  return (
    <>
      <nav ref={tabBar} className="doc-tabs" aria-label={t("열어 둔 글과 자료")}>
        <Link
          className="doc-tabs-list"
          to={listHref}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
            event.preventDefault();
            void leave(listHref);
          }}
        >
          <Icon name="list" size={16} />
          {t("목록")}
        </Link>
        <ul className="doc-tabs-row">
          {visible.map((tab, index) => {
            const title = titleOf(tab) ?? "";
            const active = tab.kind === kind && tab.id === id;
            return (
              <li
                key={`${tab.kind}:${tab.id}`}
                className="doc-tab"
                data-active={active ? "" : undefined}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(DRAG_TYPE, String(index));
                  event.dataTransfer.effectAllowed = "move";
                  setDragFrom(index);
                }}
                onDragOver={(event) => {
                  if (event.dataTransfer.types.includes(DRAG_TYPE))
                    event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragFrom !== null) move(dragFrom, index);
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                onAuxClick={(event) => {
                  // 가운데 버튼으로 누르면 닫힙니다.
                  if (event.button === 1) {
                    event.preventDefault();
                    void close(tab);
                  }
                }}
              >
                <Link
                  className="doc-tab-link"
                  to={hrefOf(tab)}
                  aria-current={active ? "page" : undefined}
                  title={title}
                  onClick={(event) => {
                    // 다른 탭으로 옮길 때도 먼저 저장합니다. 새 탭으로 여는 누르기는 그대로 둡니다.
                    if (
                      active ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    void leave(hrefOf(tab));
                  }}
                >
                  <Icon name={tab.kind === "w" ? "edit" : "file"} size={14} />
                  <span>{title}</span>
                </Link>
                {active && kind === "w" && paper !== "off" && (
                  <div ref={setTitleSlot} className="manuscript-title" />
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <button
                      type="button"
                      className="doc-tab-button"
                      aria-label={t("{title} 탭 메뉴", { title })}
                    >
                      <Icon name="chevron-down" size={12} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {index > 0 && (
                      <DropdownMenuItem onSelect={() => move(index, index - 1)}>
                        {t("왼쪽으로")}
                      </DropdownMenuItem>
                    )}
                    {index < visible.length - 1 && (
                      <DropdownMenuItem onSelect={() => move(index, index + 1)}>
                        {t("오른쪽으로")}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => void close(tab)}>
                      {t("탭 닫기")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <button
                  type="button"
                  className="doc-tab-button"
                  aria-label={t("{title} 탭 닫기", { title })}
                  onClick={() => void close(tab)}
                >
                  <Icon name="close" size={12} />
                </button>
              </li>
            );
          })}
        </ul>
        <Link
          className="doc-tabs-new"
          to={`/r/${researchId}/docs?new=1`}
          aria-label={t("새 글")}
        >
          <Icon name="plus" size={16} />
        </Link>
        {kind === "w" && paper === "open" && <div className="manuscript-toolbar" ref={setToolbarSlot} />}
        {kind === "w" && paper === "open" && <div className="manuscript-controls" ref={setHeaderSlot} />}
      </nav>
      <ToolbarSlot.Provider value={toolbarSlot}>
        <HeaderSlot.Provider value={headerSlot}>
          <TitleSlot.Provider value={titleSlot}>{children}</TitleSlot.Provider>
        </HeaderSlot.Provider>
      </ToolbarSlot.Provider>
    </>
  );
}
