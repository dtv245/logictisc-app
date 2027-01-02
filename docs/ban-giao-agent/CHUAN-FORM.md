# Chuẩn chung cho mọi Form (`logictics-app`)

Tài liệu này khóa chuẩn giao diện, hành vi, kiểm tra dữ liệu, báo lỗi và kiểm thử cho toàn bộ form tạo/sửa hiện có và mọi form mới xây dựng sau này. Form mẫu về bố cục là `src/components/customers/CustomerForm.tsx`.

## 1. Bảng quy định C-01 đến C-16

| Mã | Hạng mục | Quy định bắt buộc | Phần dùng chung |
|---|---|---|---|
| **C-01** | Khung trang & ngăn form | Trang tạo/sửa dùng `EntityFormFrame` (đường dẫn, nút quay lại, tên trang); không dùng `<Create>` và `<Edit>` của Refine. Kiểu `EntityResource` bao gồm cả `trips` và `loads`. Với **đơn hàng và chuyến xe**, khi mở từ trong app form hiển thị trong ngăn `FormDrawerFrame` rộng `680px` và dùng chung đúng một thân form với trang đầy đủ (khi mở trực tiếp qua đường dẫn hoặc tải lại trang). | `src/components/crud/EntityFormPage.tsx`, `src/components/crud/FormDrawerFrame.tsx` |
| **C-02** | Khung hộp thoại & ngăn 680 | Hộp thoại dùng `ResourceModalFrame`: rộng `520px` khi có tối đa 4 ô (`size="compact"`), `860px` khi nhiều hơn (`size="wide"`). Hộp chỉ hỏi xác nhận dùng `ConfirmActionModal`. Form từ 9 ô trở lên hoặc có bảng nhiều dòng làm trang riêng; riêng **đơn hàng và chuyến xe** mở trong ngăn `680px` từ mép phải khi đi từ trong app, và là trang riêng khi mở bằng đường dẫn. | `src/components/crud/ResourceModalFrame.tsx`, `src/components/crud/FormDrawerFrame.tsx`, `src/components/ui/ConfirmActionModal.tsx` |
| **C-03** | Nhóm ô và lưới | Chia nhóm bằng `FormSection` có tiêu đề rõ ràng. Khoảng cách lưới chuẩn `gutter={[16, 0]}`. Hai cột trên màn rộng (`md={12}` hoặc 3 cột hợp lý ở màn rộng), một cột ở màn `390px` (`xs={24}`). Ô dài như ghi chú, địa chỉ chiếm cả hàng (`span={24}`). | `src/components/forms/FormSection.tsx` |
| **C-04** | Nhãn và gợi ý | Nhãn nằm trên ô (`layout="vertical"`), dấu `*` cho ô bắt buộc. Đơn vị (`km`, `kg`, `m³`, `VND`, `phút`...) nằm trong ô (`NumberInput` `unit` / `MoneyInput`), không viết trong nhãn. `placeholder` là ví dụ cụ thể, không lặp lại nhãn. Giải thích thêm dùng `extra`. | `src/components/forms/NumberInput.tsx`, `src/components/forms/MoneyInput.tsx` |
| **C-05** | Nút hành động | Một nút chính ghi đúng động từ việc làm: "Thêm xe", "Lưu hóa đơn", "Phân công"... Không dùng "Đồng ý" hay "OK". Nút "Hủy" đứng bên trái nút chính. Trang dài dùng `FormFooterBar` dính đáy. Trang có cột tóm tắt (đơn, hóa đơn, phiếu thu, thêm tài xế) đặt nút trong cột đó, trên điện thoại dính đáy. | `src/components/forms/FormFooterBar.tsx` |
| **C-06** | Kiểm tra dữ liệu | Bật `validateTrigger="onBlur"` và `scrollToFirstError`. Lỗi từng ô từ backend gán đúng vào ô đó bằng `applyBackendFieldErrors`. Giới hạn độ dài (`max`, `maxLength`) khớp `src/tests/fixtures/handoff/openapi.json`. | `src/utils/forms/backendFieldErrors.ts` |
| **C-07** | Gửi dữ liệu | Mọi `onFinish` và handler gửi API đều đi qua `useSubmitGuard` (bấm đúp chỉ gửi 1 yêu cầu, lỗi vẫn mở lại để gửi tiếp). Mọi form tạo/sửa gắn `onKeyDown={preventEnterSubmit}` (không gắn vào tìm kiếm, bộ lọc, đăng nhập). Đang gửi chỉ khóa nút gửi/hủy (`loading`/`disabled` trên nút), không khóa mờ toàn bộ form. | `src/hooks/forms/useSubmitGuard.ts`, `src/utils/forms/preventEnterSubmit.ts` |
| **C-08** | Báo lỗi & thành công | Một lỗi chỉ hiện một chỗ: lỗi của ô hiện dưới ô; lỗi chung của hộp hiện `Alert` ở đầu hộp (giữ hộp mở và giữ dữ liệu); lỗi chung của trang hiện thông báo ở góc. Không hiện mã lỗi thô hoặc câu tiếng Anh thô. Thông báo thành công là một câu rõ việc và tên bản ghi (ví dụ "Đã thêm xe 51C-123.45"), không ghép lặp. | `src/utils/http/apiErrorText.ts`, `src/utils/forms/crudNotifications.ts` |
| **C-09** | Ô số và tiền | Dùng `NumberInput` có `unit` và `MoneyInput`. Giao diện hiển thị `km`, `kg`, `m³`, `VND` và đổi sang đơn vị backend ở lớp payload. Không tự đổi ngầm số người dùng gõ (kiểm tra biên bằng `rules` thay vì clamp `min`/`max` âm thầm). Ô số để trống lúc đầu, không điền sẵn `0`. | `src/components/forms/NumberInput.tsx`, `src/components/forms/MoneyInput.tsx` |
| **C-10** | Ô ngày giờ | Dùng `DatePicker` với `DATE_DISPLAY_FORMAT` (hoặc `DATE_TIME_DISPLAY_FORMAT`) và một trong ba bộ `isoDateFieldProps`, `localDateFieldProps`, `calendarDateFieldProps`. Ngày/giờ kết thúc không được trước ngày/giờ bắt đầu. | `src/utils/forms/dateField.ts` |
| **C-11** | Ô chọn bản ghi & mã | `EntityPicker` coi `null` và `""` như chưa có giá trị (không gọi `GET /api/*/null`), hỗ trợ dòng phụ phân biệt (`subLabelFormat`: mã, biển số, trạng thái) và làm mờ bản ghi không chọn được kèm lý do (`optionDisabled`). Ô chọn theo danh sách mã dùng `EnumSelect` + `allowedEnumRule`. | `src/components/forms/EntityPicker.tsx`, `src/components/forms/EnumSelect.tsx`, `src/utils/forms/enumRule.ts` |
| **C-12** | Cảnh báo bỏ dở | Form đã có thay đổi mà bấm Hủy, đóng hộp hoặc chuyển trang đều hỏi lại bằng modal AntD với bộ chữ `crud.discard*` (kèm `beforeunload` khi đóng tab). Chưa sửa gì thì đóng/chuyển ngay, không hỏi. Trang tạo đơn có cơ chế tự lưu nháp nên giữ nguyên, không hỏi thêm. | `src/hooks/ui/useDiscardConfirm.ts`, `src/hooks/forms/useFormDiscardConfirm.ts`, `src/components/forms/UnsavedChangesGuard.tsx` |
| **C-13** | Sửa trùng phiên bản | Resource có `version` dùng `useResourceEditContract`. Khi nhận `409 VERSION_CONFLICT`, khung so sánh cho chọn **"Dùng bản trên máy chủ"** hoặc **"Giữ bản của tôi"** (cập nhật sang `version` mới nhất để người dùng xem lại rồi bấm Lưu). Không hiện thêm toast trùng ở góc. | `src/hooks/crud/useResourceEditContract.tsx` |
| **C-14** | Khóa form | Không có quyền hoặc bản ghi đã chốt (`COMPLETED`, `CANCELLED`, `DELIVERED`, hóa đơn đã phát hành...) thì hiển thị lời giải thích rõ ràng thay cho form (`lockedOf` / `ForbiddenState`), ẩn nút Sửa trên trang chi tiết và danh sách. | `EntityEditPage` `lockedOf`, `ForbiddenState` |
| **C-15** | Đa ngôn ngữ | Mọi nhãn, gợi ý, lỗi, nút bấm đi qua i18n đủ cả 3 ngôn ngữ `vi`, `en`, `ja` và qua bộ kiểm tra `src/tests/locales`. | `src/locales/*` |
| **C-16** | Bàn phím & tiêu điểm | Mở hộp thoại thì tự đưa con trỏ vào ô nhập đầu tiên. Đóng hộp thì trả tiêu điểm về nút đã mở. Phím `Tab` đi đúng thứ tự nhìn thấy và không bị `AutoComplete` tự ghi đè gợi ý đầu tiên. Phím `Escape` đóng dropdown đang mở trước khi đóng hộp. | `ResourceModalFrame.tsx`, `AddressFields.tsx` |

## 2. Bộ kiểm thử hợp đồng form dùng chung

Mọi form mới hoặc form được chuẩn hóa phải chạy qua bộ kiểm thử hợp đồng dùng chung `runFormContractSuite` tại `src/tests/fixtures/formContractSuite.ts` (phủ 4 bài kiểm tra lặp lại ở mọi form):

1. **Bấm Lưu khi để trống** (Bài 2): hiện lỗi dưới từng ô bắt buộc, không gửi yêu cầu API nào.
2. **Bấm đúp nút Lưu** (Bài 3): chỉ gửi đúng 1 yêu cầu API khi yêu cầu đầu chưa xong; nếu lỗi thì gửi lại được.
3. **Nhấn Enter trong ô chữ / ô số / ô ngày** (Bài 4): chặn gửi ngầm form (`defaultPrevented`), không gọi API.
4. **Đang gõ dở mà bấm Hủy / đóng** (Bài 6): hiện hộp thoại xác nhận bỏ thay đổi của AntD (`crud.discardTitle`); chưa gõ gì thì đóng ngay không hỏi.

## 3. Quy tắc kiểm tra bổ sung

- Không thay đổi các cờ khóa hợp đồng (`BILLING_COMMANDS_RUNTIME_VERIFIED`, `DOCUMENT_UPLOAD_CONTRACT_CONFIRMED`, `DOCUMENT_DOWNLOAD_CONTRACT_CONFIRMED`), không nới quyền truy cập, không sửa tay `src/types/handoff.generated.ts`.
- Không gọi đường dẫn API không tồn tại trong `src/tests/fixtures/handoff/openapi.json`.
- Mọi form đổi hình thức phải kiểm tra hiển thị ở hai bề rộng `1440px` và `390px` (1 cột, không tràn ngang, nút Lưu luôn tiếp cận được).
