import { useHotkeys } from "react-hotkeys-hook";
import { useLocation, useNavigate } from "react-router-dom";
import { withSettings, type SettingsSection } from "./settings-sections";

/** 틀 안에서 연 창이면 history state에 남겨, 닫을 때 뒤로 가기로 닫습니다. */
const OPENED_STATE = { settingsOpened: true } as const;

/** 지금 주소의 다른 값은 두고 `?settings=`만 붙여 창을 엽니다. */
export function useOpenSettings() {
  const location = useLocation();
  const navigate = useNavigate();
  return (section: SettingsSection) =>
    navigate(
      {
        pathname: location.pathname,
        search: withSettings(location.search, section),
      },
      { state: OPENED_STATE },
    );
}

/** 열려 있는 설정 창에서 다른 칸으로 옮깁니다. 뒤로 가기 한 번에 창이 닫히게 기록을 쌓지 않습니다. */
export function useSwitchSettings() {
  const location = useLocation();
  const navigate = useNavigate();
  return (section: SettingsSection) =>
    navigate(
      {
        pathname: location.pathname,
        search: withSettings(location.search, section),
      },
      { replace: true, state: location.state },
    );
}

/** ? 키는 설정 › 단축키를 엽니다. 입력 칸·편집기 안이나 한글 조합 중에는 열리지 않습니다. */
export function useShortcutHelpKey() {
  const { search } = useLocation();
  const open = useOpenSettings();
  const switchTo = useSwitchSettings();
  useHotkeys(
    "shift+slash",
    () => (new URLSearchParams(search).has("settings") ? switchTo : open)("shortcuts"),
    {
      preventDefault: true,
      ignoreEventWhen: (event) => event.isComposing,
      useKey: true,
    },
  );
}
