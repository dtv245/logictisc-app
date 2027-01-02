/** Điểm lấy (chấm xanh) và điểm giao (chấm đỏ) nối nhau bằng một đường mảnh. */
interface RouteEndsProps {
  from: string;
  to: string;
}

export const RouteEnds = ({ from, to }: RouteEndsProps) => (
  <span className="route-ends">
    <span className="route-ends__end route-ends__end--from">{from}</span>
    <span className="route-ends__end route-ends__end--to">{to}</span>
  </span>
);
