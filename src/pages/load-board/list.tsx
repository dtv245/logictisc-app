/** Hiển thị danh sách Load Board bằng Refine useTable. */
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import type { LoadBoardListing } from "@/types/load-board/load-board.types";
import { loadBoardColumns } from "@/components/load-board/columns";
export const LoadBoardList = () => <ResourceListPage<LoadBoardListing> columns={loadBoardColumns} resource="load-board" />;
