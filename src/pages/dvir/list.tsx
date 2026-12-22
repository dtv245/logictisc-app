/** Hiển thị danh sách DVIR bằng Refine useTable. */
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import type { DvirReport } from "@/types/dvir/dvir.types";
import { dvirColumns } from "@/components/dvir/columns";
export const DvirList = () => <ResourceListPage<DvirReport> columns={dvirColumns} resource="dvir" />;
