/**
 * Chuyến của một link và hàng chờ gửi.
 * Bấm gì thì màn đổi ngay và giữ giờ bấm; việc được gửi lần lượt, mất sóng thì chờ có mạng rồi gửi tiếp.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";

import { DriverTripSourceContext } from "@/hooks/driver-trip/driverTripSource";
import type { ProofPhoto } from "@/hooks/driver-trip/useProofPhoto";
import type { DriverAction, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import { hasPhotos, readOutbox, writeOutbox } from "@/utils/driver-trip/driverOutbox";
import { applyDriverAction } from "@/utils/driver-trip/driverTrip";
import { isClientError } from "@/utils/http/isClientError";

/** Văn phòng đổi lộ trình hoặc cập nhật sự cố thì trang tự thấy trong chừng này. */
const REFRESH_MS = 30_000;
const RETRY_MS = 15_000;

export const useDriverTrip = (token: string) => {
  const source = useContext(DriverTripSourceContext);
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["driver-trip", token], [token]);
  const [pending, setPending] = useState<readonly DriverAction[]>(() => readOutbox(token));
  /** Lỗi của lần gửi gần nhất; việc đứng đầu hàng chờ vẫn còn nguyên. */
  const [failure, setFailure] = useState<unknown>(null);

  const trip = useQuery({
    enabled: source !== null,
    // Mất sóng thì báo lỗi ngay để có nút thử lại, không quay chờ mãi.
    networkMode: "always",
    queryFn: async () => source?.load(token) ?? null,
    queryKey,
    refetchInterval: REFRESH_MS,
    retry: false,
  });

  const record = useCallback((action: DriverAction) => setPending((current) => [...current, action]), []);
  const retry = useCallback(() => setFailure(null), []);
  /** Bỏ việc văn phòng đã từ chối, để các việc sau không kẹt lại phía sau nó. */
  const skip = useCallback(() => {
    setPending((current) => current.slice(1));
    setFailure(null);
  }, []);

  useEffect(() => writeOutbox(token, pending), [pending, token]);

  const first = pending.at(0);
  useEffect(() => {
    if (!source || !first || failure) return undefined;
    let isCurrent = true;
    const send = async () => {
      try {
        await source.send(token, first);
        // Đọc lại trước khi bỏ khỏi hàng chờ, để màn không nháy về trạng thái cũ, kể cả khi đọc lại bị lỗi.
        queryClient.setQueryData<DriverTrip | null>(queryKey, (current) => current && applyDriverAction(current, first));
        await queryClient.invalidateQueries({ queryKey });
        if (isCurrent) setPending((current) => current.filter((action) => action !== first));
      } catch (error) {
        if (isCurrent) setFailure(error ?? new Error("send failed"));
      }
    };
    void send();
    return () => {
      isCurrent = false;
    };
  }, [failure, first, queryClient, queryKey, source, token]);

  const isRefused = isClientError(failure);
  useEffect(() => {
    // Văn phòng đã từ chối thì gửi lại cũng vậy, chỉ người dùng mới bấm gửi lại.
    if (!failure || isRefused) return undefined;
    const timer = window.setTimeout(retry, RETRY_MS);
    window.addEventListener("online", retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", retry);
    };
  }, [failure, isRefused, retry]);

  const mustStayOpen = pending.some(hasPhotos);
  useEffect(() => {
    if (!mustStayOpen) return undefined;
    // Ảnh chỉ nằm trong trang đang mở, nên trình duyệt phải hỏi lại trước khi đóng.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mustStayOpen]);

  const data = useMemo(() => (trip.data ? pending.reduce(applyDriverAction, trip.data) : null), [pending, trip.data]);

  return {
    data,
    error: trip.error,
    isConnected: source !== null,
    /** Lúc tải gần nhất, dùng làm "bây giờ" khi so giờ; tự mới lại theo `REFRESH_MS`. */
    loadedAt: trip.dataUpdatedAt,
    outbox: {
      count: failure ? pending.length : 0,
      error: isRefused ? failure : null,
      mustStayOpen,
      retry,
      skip,
    },
    record,
    refetch: trip.refetch,
  };
};

/** Phần các màn con dùng, khi chuyến đã tải xong. */
export interface DriverTripView {
  loadedAt: number;
  outbox: ReturnType<typeof useDriverTrip>["outbox"];
  /** Ảnh biên bản vừa chụp, chưa gửi. */
  photo: ProofPhoto | null;
  record: (action: DriverAction) => void;
  takePhoto: (stopId: string, file: File) => void;
  token: string;
  trip: DriverTrip;
}

export const useDriverTripView = () => useOutletContext<DriverTripView>();
