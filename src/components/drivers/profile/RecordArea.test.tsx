import type { UseQueryResult } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { ApiHttpError } from "@/lib/httpError";
import { setTestLocale } from "@/tests/testLocale";

const failed = (statusCode: number, refetch = vi.fn()) =>
  ({
    data: undefined,
    error: new ApiHttpError({ code: `HTTP_${statusCode}`, message: "Server exploded", requestId: null, statusCode }),
    isError: true,
    isFetching: false,
    refetch,
  }) as unknown as UseQueryResult;

const area = (query: UseQueryResult, empty?: string) =>
  render(<RecordArea empty={empty} queries={[query]}>Nội dung</RecordArea>);

describe("RecordArea", () => {
  beforeEach(() => setTestLocale("en"));

  it("máy chủ chưa có phần này (404) thì nói rõ, không thành trang 404", () => {
    area(failed(404));
    expect(screen.getByRole("alert")).toHaveTextContent("The server has no data for this section yet.");
    expect(screen.queryByText("Page not found")).not.toBeInTheDocument();
  });

  it("lỗi khác thì có nút thử lại", () => {
    const refetch = vi.fn();
    area(failed(500, refetch));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("không có quyền thì nói rõ và không mời thử lại", () => {
    area(failed(403));
    expect(screen.getByRole("alert")).toHaveTextContent("You cannot view this section.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("chưa có mục nào thì ghi câu báo trống", () => {
    area({ data: { items: [] }, isError: false } as unknown as UseQueryResult, "No records yet.");
    expect(screen.getByText("No records yet.")).toBeInTheDocument();
    expect(screen.queryByText("Nội dung")).not.toBeInTheDocument();
  });
});
