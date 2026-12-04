// @vitest-environment jsdom
import React, { useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { RowContextMenu, type RowAction } from "../src/components/row-actions/RowActions";

afterEach(cleanup);

const action: RowAction = {
  id: "archive",
  label: "보관",
  icon: "trash",
  onSelect: () => {},
};

describe("RowContextMenu", () => {
  // 저장 중에 동작 목록이 잠깐 비어도 안쪽 줄이 다시 마운트되면 안 된다.
  // 다시 마운트되면 목록에서 빠지는 줄의 퇴장 움직임이 시작되지 않아 줄이 남는다(TF-D04).
  it("동작 목록이 비었다 다시 채워져도 안쪽 줄을 다시 마운트하지 않는다", () => {
    let mounts = 0;
    function Row() {
      useEffect(() => {
        mounts += 1;
      }, []);
      return <div className="task-line">줄</div>;
    }
    const { rerender } = render(
      <RowContextMenu actions={[action]}>
        <div>
          <Row />
        </div>
      </RowContextMenu>,
    );
    rerender(
      <RowContextMenu actions={[]}>
        <div>
          <Row />
        </div>
      </RowContextMenu>,
    );
    rerender(
      <RowContextMenu actions={[action]}>
        <div>
          <Row />
        </div>
      </RowContextMenu>,
    );
    expect(mounts).toBe(1);
  });
});
