import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TerminalCreateModal } from "@/components/terminals/TerminalCreateModal";
import { openButton, openPopup, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

describe("TerminalCreateModal", () => {
  it("mở popup với form cảng và bến bãi", async () => {
    await renderWithRefine(<TerminalCreateModal trigger={openButton} />);

    await openPopup();
    await waitFor(() => expect(screen.getByLabelText("Tên cảng / bến bãi")).toBeInTheDocument());
  });
});
