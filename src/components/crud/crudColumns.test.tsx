import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { createCrudColumns } from "@/components/crud/crudColumns";

describe("createCrudColumns — cột thao tác", () => {
  it("màn có nội dung riêng thì vẽ nội dung đó thay cho bộ nút Xem / Sửa / Xóa", () => {
    const columns = createCrudColumns<{ id: string }>("loads", [], {
      renderActions: (record) => <a href={`/next/${record.id}`}>Điều phối</a>,
    });
    const actions = columns.at(-1);

    expect(actions).toMatchObject({ key: "actions", align: "left" });
    render(<>{actions?.render?.(undefined, { id: "7" }, 0) as ReactNode}</>);
    expect(screen.getByRole("link", { name: "Điều phối" })).toHaveAttribute("href", "/next/7");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("không có nội dung riêng thì giữ cột căn giữa như cũ", () => {
    expect(createCrudColumns<{ id: string }>("loads", []).at(-1)).toMatchObject({ key: "actions", align: "center" });
  });
});
