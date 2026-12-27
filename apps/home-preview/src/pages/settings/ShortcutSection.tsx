import { Fragment } from "react";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-parts";
import { Kbd } from "@/components/ui/patterns";
import { GO_SHORTCUTS } from "@/lib/go-shortcuts";
import { t } from "@/lib/i18n";
import { MOD_KEY, SHIFT_KEY } from "@/lib/mod-key";
import "./shortcut-section.css";

type Shortcut = { label: string; keys: string[] };

const EVERYWHERE: Shortcut[] = [
  { label: t("찾기와 빠른 실행"), keys: [MOD_KEY, "K"] },
  { label: t("옆 창 열고 닫기"), keys: ["]"] },
  { label: t("이 목록 보기"), keys: ["?"] },
];
const RECORDS: Shortcut[] = [
  { label: t("이전 또는 다음 줄로 이동"), keys: ["J", "K"] },
  { label: t("목록에서 고른 할 일 체크"), keys: ["X"] },
  { label: t("방금 완료한 할 일 되돌리기"), keys: [MOD_KEY, "Z"] },
  { label: t("받아쓴 글에서 고른 문장에 형광펜"), keys: ["H"] },
  { label: t("녹음 중 지금 표시"), keys: [MOD_KEY, SHIFT_KEY, "Enter"] },
];

/** 설정 › 단축키. 이동 단축키는 GO_SHORTCUTS 한 곳에서 읽어, 실제 동작과 어긋나지 않게 합니다. */
export function ShortcutSection() {
  return (
    <>
      <Keys title={t("어디서나")} rows={EVERYWHERE} />
      <Keys
        title={t("연구 안에서 이동")}
        note={t("G를 누른 뒤 1초 안에 글자를 누르면 돼요. 한글 자판에서도 같은 자리를 눌러요.")}
        rows={GO_SHORTCUTS.map(({ key, label }) => ({
          label,
          keys: ["G", key.toUpperCase()],
        }))}
      />
      <Keys title={t("목록과 기록")} rows={RECORDS} />
    </>
  );
}

function Keys({ title, note, rows }: { title: string; note?: string; rows: Shortcut[] }) {
  return (
    <div className="shortcut-group">
      <SettingsGroup title={title} note={note}>
        {rows.map(({ label, keys }) => (
          <SettingsRow key={label} label={label}>
            <span className="shortcut-keys">
              {keys.map((key, index) => (
                <Fragment key={key}>
                  {index > 0 && " "}
                  <Kbd>{key}</Kbd>
                </Fragment>
              ))}
            </span>
          </SettingsRow>
        ))}
      </SettingsGroup>
    </div>
  );
}
