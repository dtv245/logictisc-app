/** The backend answers a stale edit with 409 VERSION_CONFLICT; Refine then refetches the record behind the form. */
import type { BaseRecord, DataProvider } from "@refinedev/core";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResourceEditModal } from "@/components/crud/ResourceEditModal";
import { ApiHttpError } from "@/lib/httpError";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";

const original = { id: "trip-1", version: 1, number: 5001, name: "Morning run", totalDistance: 100, status: "PLANNED", truckId: null };

function backend() {
  let server: Record<string, unknown> & { version: number } = { ...original };
  const sent: Record<string, unknown>[] = [];
  const reads = vi.fn(async () => ({ data: { ...server } as BaseRecord }));
  const provider = {
    getList: async () => ({ data: [], total: 0 }),
    getMany: async () => ({ data: [] }),
    getOne: reads,
    update: async ({ variables }: { variables: Record<string, unknown> }) => {
      sent.push(variables);
      if (variables.expectedVersion !== server.version) {
        throw new ApiHttpError({ statusCode: 409, code: "VERSION_CONFLICT", message: "The record changed since it was read.", requestId: null });
      }
      const { expectedVersion, ...values } = variables;
      server = { ...server, ...values, version: Number(expectedVersion) + 1 };
      return { data: server as BaseRecord };
    },
    getApiUrl: () => "",
  } as unknown as DataProvider;
  return { provider, sent, reads, current: () => server, otherUserSaves: (change: object) => { server = { ...server, ...change, version: server.version + 1 }; } };
}

const nameInput = () => screen.getByLabelText<HTMLInputElement>("Name");
const type = (value: string) => fireEvent.change(nameInput(), { target: { value } });
const save = async () => {
  const button = document.querySelector<HTMLButtonElement>(".resource-edit-modal button.ant-btn-primary")!;
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

describe("editing a record someone else just changed", () => {
  it("keeps the draft, never resends it with a newer version, and resets to the adopted values", async () => {
    const api = backend();
    await renderFinance(<ResourceEditModal resource="trips" id="trip-1" visible onClose={vi.fn()} />, vi.fn(), { providerOverride: api.provider });
    await waitFor(() => expect(nameInput()).toHaveValue("Morning run"));

    api.otherUserSaves({ totalDistance: 777 });
    type("My draft");
    await save();
    const compare = await screen.findByText("Compare current values");
    await waitFor(() => expect(api.reads.mock.calls.length).toBeGreaterThan(1)); // Refine's refetch after the failure
    expect(nameInput()).toHaveValue("My draft");

    await save();
    await waitFor(() => expect(api.sent).toHaveLength(2));
    expect(api.sent.map((body) => body.expectedVersion)).toEqual([1, 1]);
    expect(api.current().totalDistance).toBe(777);

    fireEvent.click(await screen.findByText("Compare current values").catch(() => compare));
    fireEvent.click(await screen.findByText("Discard draft and use current server values"));
    expect(nameInput()).toHaveValue("Morning run");

    type("Second try");
    fireEvent.click(document.querySelector(".resource-edit-modal .ant-modal-footer button, .resource-edit-modal button.ant-btn-default")!);
    await waitFor(() => expect(screen.getByLabelText(/distance/i)).toHaveValue("777"));

    type("Final");
    await save();
    await waitFor(() => expect(api.current()).toMatchObject({ name: "Final", totalDistance: 777, version: 3 }));
  });

  it("C-13: choosing Keep my changes adopts the new server version while keeping the draft so the user can review and save", async () => {
    const api = backend();
    await renderFinance(<ResourceEditModal resource="trips" id="trip-1" visible onClose={vi.fn()} />, vi.fn(), { providerOverride: api.provider });
    await waitFor(() => expect(nameInput()).toHaveValue("Morning run"));

    api.otherUserSaves({ totalDistance: 888 });
    type("My kept draft");
    await save();

    fireEvent.click(await screen.findByText("Compare current values"));
    fireEvent.click(await screen.findByText("Keep my changes"));
    expect(nameInput()).toHaveValue("My kept draft");

    await save();
    await waitFor(() => expect(api.current()).toMatchObject({ name: "My kept draft", version: 3 }));
  });
});
