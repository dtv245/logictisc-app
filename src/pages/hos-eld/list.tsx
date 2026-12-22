/** Hiển thị danh sách HOS/ELD bằng Refine useTable. */
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import type { HosLog } from "@/types/hos-eld/hos-eld.types";
import { hosEldColumns } from "@/components/hos-eld/columns";
export const HosEldList = () => <ResourceListPage<HosLog> columns={hosEldColumns} resource="hos-eld" />;
