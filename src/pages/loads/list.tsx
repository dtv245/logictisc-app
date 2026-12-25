/** Hiển thị danh sách load bằng Refine useTable kèm Popup tạo mới riêng theo hợp đồng Swagger. */
import { CreateButton } from "@refinedev/antd";
import { useNavigate } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { LoadCreateModal } from "@/components/loads/form/LoadCreateModal";
import { loadColumns } from "@/components/loads/columns";
import { routes } from "@/constants/routes";
import type { Load } from "@/types/loads/load.types";

export const LoadList = () => {
  const navigate = useNavigate();
  return (
    <ResourceListPage<Load>
      columns={loadColumns}
      onEdit={(id) => navigate(routes.resources.loads.edit.replace(":id", encodeURIComponent(id)))}
      resource="loads"
      headerButtons={() => (
        <LoadCreateModal
          trigger={(show) => (
            <CreateButton
              onClick={(e) => {
                e.preventDefault();
                show();
              }}
            />
          )}
        />
      )}
    />
  );
};
