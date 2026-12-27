/** Các dòng tên, số và thanh ngang một màu, dài ngắn theo dòng lớn nhất. */
import { Typography } from "antd";

interface BarListProps {
  color: string;
  rows: readonly { id: string; label: string; percent: number; text: string; value: number }[];
}

export const BarList = ({ color, rows }: BarListProps) => {
  const max = Math.max(...rows.map(({ value }) => value));
  return (
    <ul className="overview-bars">
      {rows.map(({ id, label, percent, text, value }) => (
        <li key={id}>
          <div>
            <span>{label}</span>
            <span><strong>{text}</strong> <Typography.Text type="secondary">{percent}%</Typography.Text></span>
          </div>
          <div aria-hidden="true" className="overview-bars__track">
            <span style={{ background: color, width: `${(value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};
