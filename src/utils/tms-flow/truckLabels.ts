import type { TruckResponse } from "@/types/trucks/truck.dto";

export const truckStatusLabel = (status: TruckResponse["status"]): string => {
  switch (status) {
    case "in_use": return "Đang vận hành";
    case "available": return "Sẵn sàng";
    case "maintenance": return "Đang bảo trì";
    case "out_of_service": return "Ngừng hoạt động";
  }
};

export const equipmentLabel = (type: TruckResponse["type"]): string => {
  switch (type) {
    case "SEMI_TRUCK": return "Xe đầu kéo";
    case "FLATBED": return "Sơ mi rơ moóc sàn";
    case "BOX_TRUCK": return "Xe thùng";
    case "TANKER": return "Xe bồn";
    case "REEFER": return "Xe lạnh";
  }
};
