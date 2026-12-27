/** Tên và địa chỉ của hồ sơ mà một tài liệu thuộc về. Danh sách của backend chỉ có id nên phải đọc hồ sơ đó. */
import { useCan, useOne } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { loadShowPath, recordPath, routes } from "@/constants/routes";
import type { ApiError } from "@/types/api.types";
import type { Document } from "@/types/documents/document.types";
import { documentOwner, type DocumentOwner } from "@/utils/documents/documentDisplay";
import { driverName } from "@/utils/drivers/driverDisplay";
import { truckPlate } from "@/utils/trucks/truckDisplay";

const FIVE_MINUTES = 5 * 60_000;

/** Phần tên của đơn hàng, xe hoặc tài xế. */
interface OwnerRecord {
  email?: string;
  firstName?: string;
  id: string;
  lastName?: string;
  licensePlate?: string | null;
  /** Số đơn là số, số hiệu xe là chữ. */
  number?: number | string;
}

const NAMES: Readonly<Record<DocumentOwner["resource"], (record: OwnerRecord) => string>> = {
  drivers: ({ email = "", firstName = "", lastName = "" }) => driverName({ email, firstName, lastName }),
  loads: ({ number = "" }) => String(number),
  trucks: ({ licensePlate, number }) => truckPlate({ licensePlate, number: String(number ?? "") }),
};

const PATHS: Readonly<Record<DocumentOwner["resource"], (id: string) => string>> = {
  drivers: (id) => `${recordPath(routes.resources.drivers.show, id)}?tab=papers`,
  loads: (id) => loadShowPath(id),
  trucks: (id) => recordPath(routes.resources.trucks.show, id),
};

/** `null` khi tệp không gắn với hồ sơ nào. Không có `to` nghĩa là người dùng không được mở hồ sơ đó. */
export const useDocumentOwner = (document: Document) => {
  const { t } = useTranslation();
  const owner = documentOwner(document);
  const canShow = useCan({
    action: "show",
    queryOptions: { enabled: owner !== null },
    resource: owner?.resource,
  }).data?.can === true;
  const { data } = useOne<OwnerRecord, ApiError>({
    errorNotification: false,
    id: owner?.id,
    queryOptions: { enabled: owner !== null && canShow, retry: false, staleTime: FIVE_MINUTES },
    resource: owner?.resource,
  });
  if (!owner) return null;

  const name = data && NAMES[owner.resource](data.data);
  return {
    name: name || t(`documents.owners.${owner.resource}`),
    openLabel: t(`documents.openOwner.${owner.resource}`),
    to: canShow ? PATHS[owner.resource](owner.id) : undefined,
  };
};
