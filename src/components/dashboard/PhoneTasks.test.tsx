import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PhoneTasks } from "@/components/dashboard/PhoneTasks";
import { useOperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/hooks/dashboard/useOperationsToday");

const READY = { error: null, isLoading: false, refetch: vi.fn() };
const today = (rest: object) =>
  ({
    can: { trips: true }, isStale: false, loadedAt: 0, now: Date.now(), tasks: [], tasksIncomplete: false, tasksState: READY,
    trips: { items: [], state: READY }, waiting: { items: [], state: READY, total: 0 }, ...rest,
  }) as unknown as ReturnType<typeof useOperationsToday>;

describe("việc cần làm trên điện thoại trong Lark", () => {
  beforeEach(() => vi.mocked(useOperationsToday).mockReturnValue(today({})));

  it("không còn việc thì nói rõ", async () => {
    await renderWithRefine(<PhoneTasks />);
    expect(await screen.findByText(/hôm nay chưa có việc gấp/)).toBeVisible();
  });

  it("nguồn việc tải thiếu thì không được nói là hết việc", async () => {
    vi.mocked(useOperationsToday).mockReturnValue(today({ tasksIncomplete: true }));
    await renderWithRefine(<PhoneTasks />);
    expect(await screen.findByText("Việc của tôi")).toBeVisible();
    expect(screen.queryByText(/chưa có việc gấp/)).toBeNull();
  });

  it("đơn thiếu POD chưa có số liệu; không được xem chuyến thì không có hai ô chuyến", async () => {
    vi.mocked(useOperationsToday).mockReturnValue(today({ can: { trips: false } }));
    await renderWithRefine(<PhoneTasks />);
    expect(await screen.findByText("Chưa có số liệu")).toBeVisible();
    expect(screen.queryByText("Chuyến trễ")).toBeNull();
  });
});
