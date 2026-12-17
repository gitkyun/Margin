import { useNavigate } from "react-router-dom";
import { t } from "@/lib/i18n";
import type { WorkspaceData } from "@/lib/domain";
import { Icon } from "@/components/icons";
import { Press } from "@/components/ui/press";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** 연구 이름을 누르면 다른 연구로 바꾸는 메뉴. 세 시안이 같이 씁니다. */
export function ResearchMenu({
  data,
  researchId,
  researchName,
  className,
}: {
  data: WorkspaceData;
  researchId: string;
  researchName: string;
  className: string;
}) {
  const navigate = useNavigate();
  return (
    <DropdownMenu value={researchId}>
      <DropdownMenuTrigger>
        <Press className={className} title={researchName} aria-label={t("연구 전환: {name}", { name: researchName })}>
          <strong>{researchName}</strong>
          <Icon name="chevron-down" size={14} />
        </Press>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="workspace-menu" align="start">
        <div className="research-switch-list" role="presentation">
          {data.researches
            .filter((item) => !item.deletedAt && (!item.archivedAt || item.id === researchId))
            .map((item) => (
              <DropdownMenuItem key={item.id} value={item.id} onSelect={() => navigate(`/r/${item.id}`)}>
                <span className="research-switch-name" title={item.name}>
                  {item.name}
                </span>
              </DropdownMenuItem>
            ))}
        </div>
        <div className="research-switch-footer" role="presentation">
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate("/r/new")}>{t("새 연구 만들기")}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate("/r")}>{t("모든 연구 보기")}</DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
