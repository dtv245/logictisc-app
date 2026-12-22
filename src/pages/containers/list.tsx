/** Hiển thị danh sách container bằng Refine useTable. */
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import type { Container } from "@/types/containers/container.types";
import { containerColumns } from "@/components/containers/columns";
export const ContainerList = () => <ResourceListPage<Container> columns={containerColumns} resource="containers" />;
