// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Badge } from "../src/components/ui/badge";
import { Callout } from "../src/components/ui/callout";
import { researchStatusBadge } from "../src/lib/research-card-actions";
import { Chip, TagGroup } from "../src/components/ui/chip";
import { NotificationBadge } from "../src/components/ui/notification-badge";
import { Meter } from "../src/components/ui/patterns";
import { Spinner } from "../src/components/ui/spinner";
import { ProgressCircle } from "../src/components/ui/progress-circle";
import { SkeletonText } from "../src/components/ui/skeleton";

afterEach(cleanup);

describe("Padding component accessibility", () => {
  it("exposes a named chip group and the current toggle state", () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(
      <TagGroup label="자료 필터">
        <Chip onSelectedChange={onSelectedChange}>PDF</Chip>
      </TagGroup>,
    );
    const group = screen.getByRole("group", { name: "자료 필터" });
    fireEvent.click(
      within(group).getByRole("button", { name: "PDF", pressed: false }),
    );
    expect(onSelectedChange).toHaveBeenCalledWith(true);

    rerender(
      <TagGroup label="자료 필터">
        <Chip selected onSelectedChange={onSelectedChange}>
          PDF
        </Chip>
      </TagGroup>,
    );
    const selected = screen.getByRole("button", { name: "PDF", pressed: true });
    fireEvent.click(selected);
    expect(onSelectedChange).toHaveBeenLastCalledWith(false);
  });

  it("keeps the removal control separate and describes which chip it removes", () => {
    const onSelectedChange = vi.fn();
    const onRemove = vi.fn();
    render(
      <Chip onSelectedChange={onSelectedChange} onRemove={onRemove}>
        질적 연구
      </Chip>,
    );

    const remove = screen.getByRole("button", {
      name: "태그 삭제",
      description: "질적 연구",
    });
    const toggle = screen.getByRole("button", { name: "질적 연구" });
    expect(toggle.contains(remove)).toBe(false);
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it("reports a determinate progress value and clamps it to the range", () => {
    render(<ProgressCircle label="자료 업로드" value={150} size={32} />);
    const progress = screen.getByRole("progressbar", {
      name: "자료 업로드",
      value: { min: 0, max: 100, now: 100 },
    });
    expect(progress.getAttribute("data-size")).toBe("32");
  });

  it("omits a current value for indeterminate progress and exposes zero for determinate progress", () => {
    const { rerender } = render(<ProgressCircle label="자료 업로드" />);
    expect(
      screen
        .getByRole("progressbar", { name: "자료 업로드" })
        .hasAttribute("aria-valuenow"),
    ).toBe(false);

    rerender(<ProgressCircle label="자료 업로드" value={0} />);
    expect(
      screen.getByRole("progressbar", {
        name: "자료 업로드",
        value: { now: 0 },
      }),
    ).toBeTruthy();
  });

  it("hides the displayed cap from assistive technology and reads the actual count", () => {
    render(
      <>
        <p id="inbox">받은 피드백</p>
        <NotificationBadge count={104}>
          <button aria-describedby="inbox">알림</button>
        </NotificationBadge>
      </>,
    );
    expect(screen.getByText("99+").getAttribute("aria-hidden")).toBe("true");
    expect(
      screen.getByRole("button", {
        name: "알림",
        description: "받은 피드백 새 알림 104개",
      }),
    ).toBeTruthy();
  });

  it("uses the supplied dot description and removes the badge at zero", () => {
    const { rerender } = render(
      <NotificationBadge dot label="새 피드백이 있어요">
        <button>알림</button>
      </NotificationBadge>,
    );
    expect(
      screen.getByRole("button", {
        name: "알림",
        description: "새 피드백이 있어요",
      }),
    ).toBeTruthy();

    const anchor = screen.getByRole("button", { name: "알림" });
    anchor.focus();

    rerender(
      <NotificationBadge count={0}>
        <button>알림</button>
      </NotificationBadge>,
    );
    expect(
      screen
        .getByRole("button", { name: "알림" })
        .hasAttribute("aria-describedby"),
    ).toBe(false);
    expect(document.activeElement).toBe(anchor);
    expect(screen.queryByText("새 피드백이 있어요")).toBeNull();
  });

  it("keeps static warnings out of alert announcements and names the close button", () => {
    const onClose = vi.fn();
    render(
      <Callout tone="danger" onClose={onClose}>
        파일을 열 수 없어요.
      </Callout>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "안내 닫기" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("preserves the meter scale while rendering the Montage percentage", () => {
    render(<Meter value={2} max={3} label="준비" />);
    const meter = screen.getByRole("meter", {
      name: "준비",
      value: { min: 0, max: 3, now: 2 },
    });
    expect(meter.dataset.component).toBe("progress-indicator");
    expect(meter.hasAttribute("aria-valuetext")).toBe(false);
  });

  it("keeps the decorative circular loading indicator inline in a button", () => {
    render(
      <button>
        <Spinner size={14} />
        저장 중
      </button>,
    );
    const indicator = screen.getByRole("button", {
      name: "저장 중",
    }).firstElementChild;
    expect(indicator?.tagName).toBe("SPAN");
    expect(indicator?.getAttribute("aria-hidden")).toBe("true");
    expect(indicator?.querySelector("svg circle")).toBeTruthy();
  });

  it("hides skeleton shapes from screen readers under a busy region", () => {
    const { container } = render(
      <section aria-busy="true" aria-label="자료 목록">
        <SkeletonText lines={2} />
      </section>,
    );
    expect(
      screen.getByRole("region", { name: "자료 목록", busy: true }),
    ).toBeTruthy();
    expect(
      container.querySelectorAll('.ds-skeleton[aria-hidden="true"]'),
    ).toHaveLength(2);
  });

  it("keeps research status badges neutral so blue stays for actions (QA-23, D-DS-20)", () => {
    const done = researchStatusBadge("completed");
    render(<Badge tone={done.tone}>{done.label}</Badge>);
    const badge = screen.getByText("완료").closest(".ds-badge");
    expect(badge?.getAttribute("data-tone")).toBe("neutral");
    expect(researchStatusBadge("active").tone).toBe("neutral");
    expect(researchStatusBadge("trash").tone).toBe("negative");
  });
});
