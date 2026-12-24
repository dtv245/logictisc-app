/** Real Ant Design form and transport prove stale reads cannot silently replace a draft's concurrency token. */
import { useDataProvider } from "@refinedev/core";
import { AxiosError, AxiosHeaders, type AxiosAdapter } from "axios";
import { Button, Form, Input } from "antd";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "@/providers/data-provider/apiClient";
import { createLogisticsDataProvider } from "@/providers/data-provider";
import { foundationApiResources } from "@/resources/apiResources";
import { useResourceEditContract } from "@/hooks/resources/useResourceEditContract";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import { ApiHttpError, normalizeHttpError } from "@/lib/httpError";
import { handoffExamples } from "@/tests/fixtures/handoffExamples";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";

const record: Record<string, unknown> = { ...handoffExamples.find((row) => row.name === "Update Load")!.body, id: "load", version: 2 };
function Editor() {
  const [form] = Form.useForm<Record<string, unknown>>(); const [read, setRead] = useState(record); const provider = useDataProvider();
  const contract = useResourceEditContract("loads", form, read);
  return <>{contract.feedback}<Form form={form} initialValues={record} onValuesChange={contract.onValuesChange} onFinish={async (values) => {
    try { await provider().update({ resource: "loads", id: "load", variables: contract.prepare(values) }); }
    catch (error) { contract.reportError(normalizeHttpError(error)); }
  }}><Form.Item name="name" label="Name"><Input /></Form.Item><Button htmlType="submit">Save</Button></Form>
    <Button onClick={() => { form.setFieldValue("name", "Server update"); setRead({ ...record, version: 4, name: "Server update" }); }}>Background refetch</Button></>;
}

describe("CORE read snapshot and request DTOs", () => {
  it("retains draft and version on 409 and an intervening server read until explicit resolution", async () => {
    const payloads: Record<string, unknown>[] = [];
    const adapter: AxiosAdapter = async (config) => {
      const server = { ...record, version: 4, name: "Server update" };
      if (config.method === "put") {
        payloads.push(JSON.parse(config.data));
        const data = { success: false, code: "CONCURRENT_MODIFICATION_CONFLICT", message: "stale", data: null, errors: [], meta: { timestamp: "2026-10-07T00:00:00Z", path: config.url, requestId: "conflict" } };
        throw new AxiosError("stale", "ERR_BAD_REQUEST", config, undefined, { config, data, headers: new AxiosHeaders(), status: 409, statusText: "409" });
      }
      return { config, data: { success: true, code: "OK", message: "OK", data: server, errors: [], meta: { timestamp: "2026-10-07T00:00:00Z", path: config.url, requestId: "read" } }, headers: new AxiosHeaders(), status: 200, statusText: "200" };
    };
    const apiClient = createApiClient({ runtimeConfig: { apiBaseUrl: "http://localhost:8080", healthPath: "/api/health", requestTimeoutMs: 5000 }, tokenProvider: { getAccessToken: () => "fixture", refreshAccessToken: async () => null }, adapter });
    await renderFinance(<Editor />, vi.fn(), { providerOverride: createLogisticsDataProvider({ apiClient, resources: foundationApiResources }) });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "My draft" } }); fireEvent.click(screen.getByText("Save"));
    await screen.findByText("stale");
    expect(payloads[0]?.expectedVersion).toBe(2); expect(screen.getByLabelText("Name")).toHaveValue("My draft");
    fireEvent.click(screen.getByText("Background refetch")); await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("My draft"));
    fireEvent.click(screen.getByText("Save")); await waitFor(() => expect(payloads).toHaveLength(2)); expect(payloads[1]?.expectedVersion).toBe(2);
    fireEvent.click(screen.getByText("Compare current values")); await screen.findByText("Discard draft and use current server values");
    expect(screen.getByLabelText("Name")).toHaveValue("My draft");
    fireEvent.click(screen.getByText("Discard draft and use current server values")); expect(screen.getByLabelText("Name")).toHaveValue("Server update");
    fireEvent.click(screen.getByText("Save")); await waitFor(() => expect(payloads).toHaveLength(3)); expect(payloads[2]?.expectedVersion).toBe(4);
  });

  it("saves against the newer read when nothing was typed before it arrived", async () => {
    const update = vi.fn(async ({ variables }: { variables: Record<string, unknown> }) => ({ data: variables }));
    await renderFinance(<Editor />, vi.fn(), { providerOverride: { update, create: vi.fn(), deleteOne: vi.fn(), getApiUrl: () => "", getList: vi.fn(), getOne: vi.fn() } as never });
    fireEvent.click(screen.getByText("Background refetch"));
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("Server update"));
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0]?.[0].variables).toMatchObject({ expectedVersion: 4, name: "Server update" });
  });

  it.each(["loads", "trips", "trucks"])("fails closed when %s has no server version", (resource) => {
    expect(() => buildResourceMutation(resource, {}, { id: "legacy-runtime" })).toThrow("CONTRACT_VERSION_UNAVAILABLE");
  });

  it("never invents absent Load selectors or sends nested stops/payroll invoice fields", () => {
    expect(buildResourceMutation("loads", { ...record, name: "draft" }, record)).not.toHaveProperty("containerId");
    expect(buildResourceMutation("trips", { name: "trip", status: "draft", totalDistance: 1, stops: [{ loadId: "load" }] }, { version: 2 })).toEqual({ name: "trip", status: "draft", totalDistance: 1, expectedVersion: 2 });
    expect(buildResourceMutation("invoices", { status: "DRAFT", type: "CUSTOMER", employeeId: "driver", periodStart: "2026-10-07", totalDistanceDriven: 100 })).toEqual({ status: "DRAFT", type: "CUSTOMER" });
  });
});

function ConflictFeedback({ failure }: { failure: ApiHttpError }) {
  const [form] = Form.useForm<Record<string, unknown>>();
  const contract = useResourceEditContract("loads", form, record);
  return <>{contract.feedback}<Form form={form} initialValues={record}><Form.Item name="name" label="Name"><Input /></Form.Item></Form>
    <Button onClick={() => contract.reportError(failure)}>Report error</Button></>;
}

describe("edit conflict feedback", () => {
  it.each(["PAYMENT_IDEMPOTENCY_CONFLICT", "LOAD_PICKUP_DATE_CONFLICT"])("does not offer version comparison for business conflict %s", async (code) => {
    const message = "Backend details: invoice 401, amount 1500, remaining 1000.";
    await renderFinance(<ConflictFeedback failure={new ApiHttpError({ statusCode: 409, code, message, requestId: null })} />, vi.fn());
    fireEvent.click(screen.getByText("Report error"));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Compare current values" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue(String(record.name));
  });

  it.each(["VERSION_CONFLICT", "CONCURRENT_MODIFICATION_CONFLICT"])("offers version comparison for %s while keeping backend details", async (code) => {
    const message = "Load load changed from version 2 to 4.";
    await renderFinance(<ConflictFeedback failure={new ApiHttpError({ statusCode: 409, code, message, requestId: null })} />, vi.fn());
    fireEvent.click(screen.getByText("Report error"));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compare current values" })).toBeInTheDocument();
  });
});
