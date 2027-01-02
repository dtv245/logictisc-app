import { ArrowRight, ArrowUpRight, Box, ChevronDown, MapPin, Package, ShieldCheck, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import "./customer-landing.scss";

const routes = ["Hồ Chí Minh → Hà Nội", "Hà Nội → Đà Nẵng", "Hồ Chí Minh → Cần Thơ"];
const plans = ["Personal Flex", "Personal Plus", "Business Flex", "Business Enterprise"];

function CustomerHeader() { return <header className="cx-header"><a href="/customer" className="cx-brand"><img src="/images/customer/logo-horizontal.svg" /></a><nav><a href="#services">Dịch vụ</a><a href="#plans">Gói vận chuyển</a><a href="#tracking">Theo dõi</a></nav><a className="cx-login" href="/login">Đăng nhập <ArrowUpRight size={16}/></a></header>; }
const CONTACT = "mailto:hello@logisticsx.vn";
const MODES = [{ icon: <Package />, name: "Hàng hóa" }, { icon: <Truck />, name: "Xe tải" }, { icon: <Box />, name: "Container" }];

/** Trang công khai chưa có API nhận yêu cầu, nên nút gửi mở thư đã điền sẵn tuyến cho đội tư vấn. */
function ShipmentQuoteForm() {
  const [mode, setMode] = useState(MODES[0].name);
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");
  const send = (event: FormEvent) => {
    event.preventDefault();
    const subject = encodeURIComponent(`Yêu cầu tư vấn vận chuyển: ${mode}`);
    const body = encodeURIComponent(`Loại: ${mode}\nĐiểm lấy hàng: ${pickup}\nĐiểm giao hàng: ${delivery}`);
    window.open(`${CONTACT}?subject=${subject}&body=${body}`, "_self");
  };
  return (
    <div className="cx-quote">
      <div className="cx-modes">
        {MODES.map(({ icon, name }) => (
          <button aria-pressed={mode === name} className={mode === name ? "active" : ""} key={name} onClick={() => setMode(name)} type="button">
            {icon}<span>{name}</span>
          </button>
        ))}
      </div>
      <form onSubmit={send}>
        <label><MapPin /><input aria-label="Điểm lấy hàng" onChange={({ target }) => setPickup(target.value)} placeholder="Điểm lấy hàng" required value={pickup} /></label>
        <span className="cx-arrow">→</span>
        <label><MapPin /><input aria-label="Điểm giao hàng" onChange={({ target }) => setDelivery(target.value)} placeholder="Điểm giao hàng" required value={delivery} /></label>
        <button className="cx-submit" type="submit">Gửi yêu cầu <ArrowRight /></button>
      </form>
      <small>Gửi yêu cầu để đội ngũ LogisticsX tư vấn phương án phù hợp.</small>
    </div>
  );
}
function ServicePlanCard({name}:{name:string}) { return <article className="cx-plan"><span className="cx-plan-icon"><Truck/></span><h3>{name}</h3><p>Gói dịch vụ đề xuất. Phạm vi và cước phí được xác nhận theo hợp đồng.</p><a href="#contact">Yêu cầu tư vấn <ArrowUpRight size={16}/></a></article>; }
export function CustomerLandingPage() { return <main className="cx-page"><section className="cx-hero"><CustomerHeader/><div className="cx-hero-copy"><span className="cx-kicker">VẬN TẢI HÀNG HÓA · LOGISTICSX</span><h1>Vận chuyển<br/>hàng hóa <em>thông minh.</em></h1><p>Kết nối hành trình. Đồng hành cùng doanh nghiệp trên mọi cung đường.</p><a className="cx-button" href="#quote">Khám phá giải pháp <ArrowRight/></a></div><div className="cx-hero-art" role="img" aria-label="Container vận tải xếp tầng"/><div id="quote"><ShipmentQuoteForm/></div><div className="cx-hero-count">01 <i/> 04</div></section>
<section className="cx-section"><div className="cx-section-head"><div><span className="cx-kicker">KẾT NỐI HÀNH TRÌNH</span><h2>Tuyến đường nổi bật</h2></div><span className="cx-muted">Gửi yêu cầu để nhận tư vấn theo nhu cầu thực tế</span></div><div className="cx-routes">{routes.map((r,i)=><article key={r}><span className="cx-route-no">0{i+1} / TUYẾN ĐƯỜNG</span><h3>{r}</h3><p>Thông tin cước được xác nhận theo hợp đồng và chính sách áp dụng.</p><ArrowUpRight/></article>)}</div></section>
<section className="cx-service" id="services"><div className="cx-banner personal"><img src="/assets/vehicles/box-truck.webp"/><div><span className="cx-kicker">DÀNH CHO CÁ NHÂN</span><h2>Gửi hàng theo cách<br/>của bạn.</h2><p>Chọn Personal Flex hoặc Personal Plus để đội ngũ tư vấn dịch vụ phù hợp.</p><a href="#plans">Khám phá dịch vụ <ArrowRight/></a></div></div><div className="cx-banner business"><div><span className="cx-kicker">DÀNH CHO DOANH NGHIỆP</span><h2>Vận hành chuỗi<br/>cung ứng vững vàng.</h2><p>Giải pháp vận tải theo nhu cầu doanh nghiệp, áp dụng sau khi thống nhất hợp đồng.</p><a href="#plans">Kết nối đội ngũ <ArrowRight/></a></div><img src="/assets/vehicles/tractor-head.webp"/></div></section>
<section className="cx-section" id="plans"><div className="cx-section-head"><div><span className="cx-kicker">GIẢI PHÁP ĐỀ XUẤT</span><h2>Chọn hành trình phù hợp</h2></div><p className="cx-muted">Gửi yêu cầu đăng ký. Nhân viên sẽ kiểm tra và xác nhận điều khoản trước khi áp dụng.</p></div><div className="cx-plans">{plans.map(name=><ServicePlanCard key={name} name={name}/>)}</div><div className="cx-policy"><ShieldCheck/><span>Không niêm yết giá hoặc cam kết thương mại trước khi có hợp đồng và chính sách cước được phê duyệt.</span></div></section>
<section className="cx-track" id="tracking"><div><span className="cx-kicker">THEO DÕI ĐƠN HÀNG</span><h2>Hành trình của bạn,<br/>trong tầm mắt.</h2><p>Cổng theo dõi khách hàng đang được hoàn thiện. Liên hệ đội ngũ để được cập nhật lô hàng.</p><a href="mailto:hello@logisticsx.vn">Liên hệ hỗ trợ <ArrowRight/></a></div><img src="/images/customer/tracking-map.svg" alt="Minh họa bản đồ hành trình"/></section>
<section className="cx-section cx-faq"><span className="cx-kicker">CÂU HỎI THƯỜNG GẶP</span><h2>Bắt đầu thật đơn giản.</h2>{["Làm sao để nhận báo giá?","Các gói dịch vụ đã có giá cố định chưa?","Khi nào hợp đồng được áp dụng?"].map(q=><details key={q}><summary>{q}<ChevronDown/></summary><p>Gửi yêu cầu tư vấn; nhân viên sẽ xác nhận thông tin, hợp đồng và chính sách áp dụng trước khi cung cấp dịch vụ.</p></details>)}</section>
<section className="cx-cta" id="contact"><div><span className="cx-kicker">LOGISTICSX · CUSTOMER</span><h2>Sẵn sàng cho<br/>hành trình tiếp theo?</h2></div><a className="cx-button" href="mailto:hello@logisticsx.vn">Kết nối với chúng tôi <ArrowRight/></a></section><footer className="cx-footer"><img src="/images/customer/logo-horizontal.svg"/><span>Giải pháp vận tải đồng hành cùng hành trình của bạn.</span><a href="/login">Đăng nhập TMS</a></footer></main>; }
