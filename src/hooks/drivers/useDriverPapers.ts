/** Mọi giấy tờ của tài xế mà người đang dùng được xem, gộp thành một bảng. */
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverRecords } from "@/hooks/drivers/useDriverRecords";
import { driverPaperRows, type PaperSection } from "@/utils/drivers/driverPaperRows";

export const DRIVING_PAPERS: readonly PaperSection[] = ["licenses", "health-checks", "certifications"];
export const HR_PAPERS: readonly PaperSection[] = ["contracts", "insurances"];

export const useDriverPapers = (driverId: string, sections: readonly PaperSection[]) => {
  const { canEditSection, canViewHr } = useDriverAccess();
  const needs = (section: PaperSection) => sections.includes(section) && (canViewHr || !HR_PAPERS.includes(section));
  const licenses = useDriverRecords(driverId, "licenses", needs("licenses"));
  const healthChecks = useDriverRecords(driverId, "health-checks", needs("health-checks"));
  const certifications = useDriverRecords(driverId, "certifications", needs("certifications"));
  const contracts = useDriverRecords(driverId, "contracts", needs("contracts"));
  const insurances = useDriverRecords(driverId, "insurances", needs("insurances"));

  const shown = sections.filter(needs);
  const all = { certifications, contracts, "health-checks": healthChecks, insurances, licenses };
  return {
    editable: shown.filter(canEditSection),
    insurance: insurances.data?.items.find(({ active }) => active),
    license: licenses.data?.items.find(({ active }) => active),
    queries: shown.map((section) => all[section]),
    rows: driverPaperRows({
      certifications: certifications.data?.items,
      contracts: contracts.data?.items,
      "health-checks": healthChecks.data?.items,
      insurances: insurances.data?.items,
      licenses: licenses.data?.items,
    }),
  };
};
