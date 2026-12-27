import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Choice } from "@/components/experience";
import { Icon } from "@/components/icons";
import { PanelIntro, PaperFan } from "@/components/margin-panel/PanelIntro";
import { PanelModeContext } from "@/components/margin-panel/PanelModeActions";
import { Button } from "@/components/ui/button";
import { CompactButton, CompactSelect } from "@/components/ui/compact-select";
import { Input, SearchField } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { Material } from "@/lib/domain";
import { t } from "@/lib/i18n";
import { containsHangul } from "@/lib/scholar";
import { requestScholar, ScholarRequestError } from "@/lib/scholar/client";
import {
  findReference,
  isReferenceIdentifier,
  quotaMinutes,
} from "./reference-data";
import type { FetchOpenPdf } from "./OpenPdfAction";
import { asReferenceWork, sourceLabel, WorkCard, type ReferenceWork } from "./WorkCard";

type WorkType = "all" | "article" | "dissertation" | "preprint";

export function scholarMessage(error: unknown) {
  if (error instanceof ScholarRequestError) return error.message;
  return t("서지 서비스에 연결하지 못했어요. 다시 시도해 주세요.");
}

export function scholarUnavailable(mode: "preview" | "connected") {
  return mode === "preview" || !navigator.onLine;
}

function QuotaNotice() {
  const [minutes, setMinutes] = useState(() => quotaMinutes());
  useEffect(() => {
    const timer = window.setInterval(() => setMinutes(quotaMinutes()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="scholar-notice" role="alert">
      <Icon name="clock" size={20} />
      <p>
        <strong>{t("오늘의 논문 검색 30회를 모두 사용했어요.")}</strong>{" "}
        {t("한국 시간 자정에 다시 검색할 수 있어요. {minutes}분 남았어요.", {
          minutes,
        })}
      </p>
    </div>
  );
}

/** 찾는 동안 결과와 같은 모양의 빈 줄 세 개 */
function WorkSkeleton() {
  return (
    <div className="scholar-results" role="status" aria-label={t("논문을 찾는 중")}>
      {[0, 1, 2].map((row) => (
        <div key={row} className="reference-work">
          <Skeleton width={36} height={42} radius="var(--radius-6)" />
          <div className="reference-work-copy">
            <Skeleton width="100%" height={14} />
            <Skeleton width="72%" height={14} />
            <Skeleton width="48%" height={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScholarSearch({
  mode,
  materials,
  prefill,
  selected,
  onDetail,
  onSave,
  onFetchPdf,
  onViewSaved,
  canSave,
  onOpenAssistant,
  active,
}: {
  mode: "preview" | "connected";
  materials: Material[];
  prefill?: { query: string; at: number } | null;
  selected?: number;
  onDetail: (index: number) => void;
  onSave: (work: ReferenceWork) => Promise<void>;
  onFetchPdf?: (work: ReferenceWork) => FetchOpenPdf | undefined;
  onViewSaved: (id: string) => void;
  canSave: boolean;
  onOpenAssistant: () => void;
  active: boolean;
}) {
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState("scholar");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [oa, setOa] = useState(false);
  const [type, setType] = useState<WorkType>("all");
  const [results, setResults] = useState<ReferenceWork[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invalidLanguage, setInvalidLanguage] = useState(false);
  const [limited, setLimited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const oaId = useId();
  const filtersId = useId();
  const languageNoticeId = useId();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterCount =
    Number(!!from || !!to) + Number(oa) + Number(type !== "all");
  const detailTrigger = useRef<HTMLElement | null>(null);
  const panel = useContext(PanelModeContext);
  const panelRef = useRef(panel);
  panelRef.current = panel;

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      request.current?.abort();
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  useEffect(() => {
    if (!prefill) return;
    const text = prefill.query.trim();
    if (!text) return;
    setChannel("scholar");
    setQuery(text);
    setInvalidLanguage(!isReferenceIdentifier(text) && containsHangul(text));
    setError(null);
    setLimited(false);
  }, [prefill?.at]);

  useEffect(() => {
    if (!active) return;
    if (selected !== undefined) heading.current?.focus();
    else if (detailTrigger.current) {
      detailTrigger.current.focus();
      detailTrigger.current = null;
    }
  }, [active, selected]);

  async function search(event: FormEvent) {
    event.preventDefault();
    const input = query.trim();
    if (!input || request.current || scholarUnavailable(mode)) return;
    const resolve = isReferenceIdentifier(input);
    if (!resolve && containsHangul(input)) {
      setInvalidLanguage(true);
      setError(null);
      setLimited(false);
      return;
    }
    if (!resolve && input.replace(/\s+/g, " ").length > 250) {
      setError(t("검색어는 250자 이하로 입력해 주세요."));
      return;
    }
    if (
      !resolve &&
      [from, to].some(
        (year) =>
          year !== "" &&
          (!Number.isInteger(Number(year)) ||
            Number(year) < 1000 ||
            Number(year) > 2200),
      )
    ) {
      setFiltersOpen(true);
      setError(t("연도는 1000부터 2200까지 입력해 주세요."));
      return;
    }
    if (!resolve && from && to && Number(from) > Number(to)) {
      setFiltersOpen(true);
      setError(t("시작 연도는 끝 연도보다 늦을 수 없어요."));
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    setLimited(false);
    setResults(null);
    try {
      let works: ReferenceWork[];
      if (resolve) {
        const response = await requestScholar(
          mode,
          { action: "resolve", input },
          controller.signal,
        );
        works = [
          asReferenceWork(
            response.work.cslJson,
            response.work.source,
            response.work,
          ),
        ];
      } else {
        const response = await requestScholar(
          mode,
          {
            action: "search",
            query: input,
            confirmed: true,
            fromYear: from ? Number(from) : undefined,
            toYear: to ? Number(to) : undefined,
            openAccessOnly: oa,
            type: type === "all" ? undefined : type,
          },
          controller.signal,
        );
        works = response.works;
      }
      setResults(works);
      if (
        works.length &&
        channel === "scholar" &&
        !list.current?.closest("[hidden]")
      )
        panelRef.current?.widenForResults?.();
    } catch (cause) {
      if (controller.signal.aborted) return;
      if (
        cause instanceof ScholarRequestError &&
        cause.code === "limit_exceeded"
      )
        setLimited(true);
      else setError(scholarMessage(cause));
    } finally {
      request.current = null;
      setLoading(false);
    }
  }

  async function save(work: ReferenceWork) {
    if (saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    try {
      await onSave(work);
    } catch {
      toast.error(t("자료에 저장하지 못했어요. 다시 시도해 주세요."));
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  async function openWebSearch() {
    const text = query.trim();
    if (!text) return;
    // Reuse the materials panel's existing assistant opening action.
    // Its public request type does not accept a draft or a web-search command.
    try {
      await navigator.clipboard.writeText(text);
      toast.success(
        t(
          "검색어를 복사했어요. 연구 도우미에서 웹 검색을 선택하고 붙여 넣어 주세요.",
        ),
      );
    } catch {
      toast.info(
        t("연구 도우미에서 웹 검색을 선택하고 검색어를 입력해 주세요."),
      );
    }
    onOpenAssistant();
  }

  function card(work: ReferenceWork, index: number, detail = false) {
    return (
      <WorkCard
        key={work.openAlexId ?? `${work.doi ?? work.title}:${index}`}
        work={work}
        detail={detail}
        saved={findReference(materials, work)}
        busy={saving}
        onDetail={
          detail
            ? undefined
            : () => {
                detailTrigger.current =
                  document.activeElement instanceof HTMLElement
                    ? document.activeElement
                    : null;
                onDetail(index);
              }
        }
        onSave={canSave ? () => void save(work) : undefined}
        onFetchPdf={canSave ? onFetchPdf?.(work) : undefined}
        onViewSaved={onViewSaved}
      />
    );
  }

  const unavailable = mode === "preview" || !online;
  const detail = selected === undefined ? undefined : results?.[selected];
  const scholar = channel === "scholar";
  const idle =
    scholar && !unavailable && !error && !invalidLanguage && !limited && !loading && results === null;
  return (
    <>
      <div
        ref={list}
        className="scholar"
        hidden={selected !== undefined}
        aria-busy={loading}
      >
        <form
          className="scholar-form"
          noValidate
          onSubmit={
            scholar
              ? search
              : (event) => {
                  event.preventDefault();
                  void openWebSearch();
                }
          }
        >
          <div className="field-submit" data-submit={scholar || undefined}>
            <SearchField
              size="large"
              width="100%"
              aria-label={scholar ? t("논문 검색어") : t("웹 검색어")}
              aria-describedby={
                scholar && invalidLanguage ? languageNoticeId : undefined
              }
              placeholder={
                scholar ? t("영어 제목, 키워드, DOI") : t("웹에서 찾을 말")
              }
              value={query}
              maxLength={512}
              onChange={(event) => {
                setQuery(event.target.value);
                setInvalidLanguage(false);
              }}
            />
            {scholar && (
              <span className="field-submit-action">
                <Button
                  type="submit"
                  size="icon-xs"
                  aria-label={t("검색")}
                  disabled={unavailable || loading || !query.trim()}
                >
                  <Icon name="arrow-right" size={16} variant="thick" />
                </Button>
              </span>
            )}
          </div>
          <div className="scholar-tools">
            <CompactSelect
              label={t("검색 방식")}
              value={channel}
              onChange={setChannel}
              options={[
                { value: "scholar", label: t("학술") },
                { value: "web", label: t("웹") },
              ]}
            />
            {scholar && (
              <CompactButton
                aria-expanded={filtersOpen}
                aria-controls={filtersId}
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                {filterCount
                  ? t("필터 {count}개", { count: filterCount })
                  : t("필터")}
              </CompactButton>
            )}
            {scholar && !!results?.length && (
              <span className="scholar-count">
                {t("논문 {count}편", { count: results.length })}
              </span>
            )}
          </div>
          {scholar && (
            <div id={filtersId} className="scholar-filters" hidden={!filtersOpen}>
              <div className="scholar-filter">
                <span>{t("연도")}</span>
                <span className="scholar-years">
                  <Input
                    fieldSize="medium"
                    type="number"
                    min={1000}
                    max={2200}
                    aria-label={t("시작 연도")}
                    placeholder={t("처음")}
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                  <i aria-hidden="true">–</i>
                  <Input
                    fieldSize="medium"
                    type="number"
                    min={1000}
                    max={2200}
                    aria-label={t("끝 연도")}
                    placeholder={t("지금")}
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                  />
                </span>
              </div>
              <div className="scholar-filter">
                <span>{t("유형")}</span>
                <Choice
                  label={t("논문 유형")}
                  compact
                  value={type}
                  onChange={(value) => setType(value as WorkType)}
                  options={[
                    { value: "all", label: t("모든 유형") },
                    { value: "article", label: t("논문") },
                    { value: "dissertation", label: t("학위논문") },
                    { value: "preprint", label: t("프리프린트") },
                  ]}
                />
              </div>
              <label className="scholar-filter" htmlFor={oaId}>
                <span>{t("공개 원문만")}</span>
                <Switch id={oaId} size="small" checked={oa} onCheckedChange={setOa} />
              </label>
            </div>
          )}
          {!scholar && (
            <Button type="submit" variant="secondary" disabled={!query.trim()} fullWidth>
              <Icon name="sparkles" variant="fill" size={16} />
              {t("연구 도우미에게 웹 검색으로 묻기")}
            </Button>
          )}
        </form>
        {scholar && (
          <>
            {invalidLanguage && (
              <div className="scholar-notice" role="alert">
                <Icon name="info" size={20} />
                <p id={languageNoticeId}>
                  {t("논문은 영어 제목이나 키워드, DOI로 검색해 주세요.")}
                </p>
              </div>
            )}
            {unavailable && (
              <div className="scholar-notice" role="status">
                <Icon name="info" size={20} />
                <p>
                  {mode === "preview"
                    ? t("미리보기에서는 논문 검색을 지원하지 않아요.")
                    : t("인터넷에 연결한 후 다시 검색해 주세요.")}
                </p>
              </div>
            )}
            {limited && <QuotaNotice />}
            {error && (
              <div className="scholar-notice" role="alert">
                <Icon name="info" size={20} />
                <p>{error}</p>
              </div>
            )}
            {loading && <WorkSkeleton />}
            {idle && (
              <PanelIntro
                art={<PaperFan icon="search" />}
                title={t("읽을 논문을 찾아요")}
                text={t("찾은 논문은 자료에 바로 담을 수 있어요.")}
              />
            )}
            {results?.length === 0 && (
              <div className="panel-empty" role="status">
                <Icon name="search" size={20} />
                <p>{t("검색 결과가 없어요.")}</p>
              </div>
            )}
            {!!results?.length && (
              <>
                <div className="scholar-results">
                  {results.map((work, index) => card(work, index))}
                </div>
                <p className="scholar-source">{sourceLabel(results[0])}</p>
              </>
            )}
          </>
        )}
      </div>
      {detail && selected !== undefined && (
        <div ref={heading} tabIndex={-1} className="scholar-detail">
          {card(detail, selected, true)}
        </div>
      )}
    </>
  );
}
