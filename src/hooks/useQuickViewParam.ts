/** Giữ bản ghi đang xem nhanh trên địa chỉ trang (`?view=<id>`) để gửi link được. */
import { useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

const VIEW_PARAM = "view";

export const useQuickViewParam = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { openedQuickView?: boolean } | null };
  const viewId = searchParams.get(VIEW_PARAM) || undefined;
  const openedHere = state?.openedQuickView === true;

  const openView = useCallback(
    (id: string | number) =>
      setSearchParams(
        (current) => {
          current.set(VIEW_PARAM, String(id));
          return current;
        },
        { state: { openedQuickView: true } },
      ),
    [setSearchParams],
  );

  const closeView = useCallback(() => {
    // Mở từ danh sách thì lùi lại đúng địa chỉ trước đó; mở từ link thì chỉ bỏ tham số.
    if (openedHere) {
      navigate(-1);
      return;
    }
    setSearchParams(
      (current) => {
        current.delete(VIEW_PARAM);
        return current;
      },
      { replace: true },
    );
  }, [navigate, openedHere, setSearchParams]);

  /** Cho `<Link>`: giữ bộ lọc và trang đang xem, mở được ở tab mới. */
  const viewLink = (id: string | number) => {
    const params = new URLSearchParams(searchParams);
    params.set(VIEW_PARAM, String(id));
    return { state: { openedQuickView: true }, to: `?${params}` };
  };

  return { closeView, openView, viewId, viewLink };
};
