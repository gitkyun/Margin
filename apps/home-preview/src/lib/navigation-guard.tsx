import { t } from "@/lib/i18n";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useBlocker } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "@/components/ui/dialog";

/** 로그아웃 전에 내려받을 초안 한 개(사람이 읽는 글). */
export interface DraftExport {
  /** 같은 문서의 브라우저 작성본과 겹치지 않게 하는 열쇠(예: "document:<id>") */
  key?: string;
  title: string;
  text: string;
}
export interface NavigationGuardState {
  dirty: boolean;
  busy?: boolean;
  label?: string;
  onDiscard?(): void;
  /** 로그아웃 전에 저장을 시도합니다(O9). 저장을 마쳐 남은 변경이 없으면 true. */
  saveForLogout?(): Promise<boolean>;
  /** 로그아웃 전에 내려받을 내용. 없으면 이 초안은 파일에 담기지 않는다고 알립니다. */
  exportDraft?(): DraftExport | null;
}
interface GuardEntry {
  current: NavigationGuardState;
}
export interface LeaveState {
  busy: boolean;
  active: boolean;
  /** 저장하지 않은 화면의 보호 상태(로그아웃 전 저장·내보내기용) */
  drafts: NavigationGuardState[];
  discard(): void;
}
interface GuardContextValue {
  register(id: string, entry: GuardEntry): () => void;
  changed(): void;
  prepareLeave(): LeaveState;
}
const GuardContext = createContext<GuardContextValue | null>(null);

export function navigationGuardSummary(guards: NavigationGuardState[]) {
  const active = guards.filter((guard) => guard.dirty || guard.busy);
  return {
    active: active.length > 0,
    busy: active.some((guard) => guard.busy),
    labels: [...new Set(active.map((guard) => guard.label).filter(Boolean))],
  };
}

export function NavigationGuardProvider({ children }: { children: ReactNode }) {
  const entries = useRef(new Map<string, GuardEntry>());
  const [revision, setRevision] = useState(0);
  const [discardError, setDiscardError] = useState("");
  const changed = useCallback(() => setRevision((value) => value + 1), []);
  const register = useCallback(
    (id: string, entry: GuardEntry) => {
      entries.current.set(id, entry);
      changed();
      return () => {
        entries.current.delete(id);
        changed();
      };
    },
    [changed],
  );
  const currentGuards = () =>
    [...entries.current.values()].map((entry) => entry.current);
  function prepareLeave(): LeaveState {
    const captured = [...entries.current.values()];
    return {
      ...navigationGuardSummary(captured.map((entry) => entry.current)),
      drafts: captured
        .map((entry) => entry.current)
        .filter((entry) => entry.dirty),
      discard() {
        for (const entry of captured) {
          if (entry.current.dirty) entry.current.onDiscard?.();
          entry.current = { ...entry.current, dirty: false, busy: false };
        }
        changed();
      },
    };
  }
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    const targetChanges =
      currentLocation.pathname !== nextLocation.pathname ||
      currentLocation.search !== nextLocation.search ||
      currentLocation.hash !== nextLocation.hash;
    return targetChanges && navigationGuardSummary(currentGuards()).active;
  });
  const summary = navigationGuardSummary(currentGuards());

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!navigationGuardSummary(currentGuards()).active) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    // A successful save may close a dialog and navigate in the same event.
    // Once the latest registrations are clear, continue that blocked transition.
    if (
      blocker.state === "blocked" &&
      !navigationGuardSummary(currentGuards()).active
    )
      blocker.proceed();
    if (blocker.state === "unblocked") setDiscardError("");
  }, [blocker, revision]);

  function discardAndLeave() {
    if (
      blocker.state !== "blocked" ||
      navigationGuardSummary(currentGuards()).busy
    )
      return;
    try {
      prepareLeave().discard();
      blocker.proceed();
    } catch {
      setDiscardError(
        t(
          "작성한 내용이 남아 있어요. 다시 시도해 주세요.",
        ),
      );
    }
  }

  return (
    <GuardContext.Provider value={{ register, changed, prepareLeave }}>
      {children}
      <Dialog
        open={blocker.state === "blocked"}
        onOpenChange={(open: boolean) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
      >
        <DialogContent className="rms-dialog">
          <DialogHeader>
            <DialogTitle>
              {summary.busy
                ? t("아직 저장하는 중이에요")
                : t("저장하지 않고 이동할까요?")}
            </DialogTitle>
            <DialogDescription>
              {summary.busy
                ? t("저장이 끝난 뒤에 이동할 수 있어요.")
                : t("저장하지 않은 내용은 사라져요.")}
            </DialogDescription>
          </DialogHeader>
          {(summary.labels.length > 0 || discardError) && (
            <DialogBody>
              {summary.labels.length > 0 && <p>{summary.labels.join(" · ")}</p>}
              {discardError && (
                <p role="alert" className="form-error">
                  {discardError}
                </p>
              )}
            </DialogBody>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (blocker.state === "blocked") blocker.reset();
              }}
            >
              {t("계속 편집")}
            </Button>
            {!summary.busy && (
              <Button
                type="button"
                variant="destructive"
                onClick={discardAndLeave}
              >
                {t("버리고 이동")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GuardContext.Provider>
  );
}

export function usePrepareLeave() {
  return useContext(GuardContext)?.prepareLeave;
}

export function useNavigationGuard(options: NavigationGuardState) {
  const context = useContext(GuardContext);
  if (!context) throw new Error("NavigationGuardProvider 안에서 사용하세요."); // i18n-ignore
  const id = useId();
  const entry = useRef<NavigationGuardState>(options);
  entry.current = options;
  const { register, changed } = context;
  useEffect(() => register(id, entry), [id, register]);
  useEffect(
    () => changed(),
    [changed, options.dirty, options.busy, options.label],
  );
  const clear = useCallback(() => {
    entry.current = { ...entry.current, dirty: false, busy: false };
    changed();
  }, [changed]);
  return { clear };
}
