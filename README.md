# YumeChat

Ứng dụng nhắn tin thời gian thực, đồ án môn Lập trình Front-end.

## Chức năng chính

- Đăng ký, đăng nhập, tự đăng nhập lại khi tải lại trang
- Nhắn tin cá nhân và nhóm, gắn thẻ @ thành viên
- Gửi ảnh, video, tệp, sticker, emoji, tin nhắn thoại, vị trí, danh thiếp
- Chụp ảnh và chỉnh sửa ảnh trước khi gửi, nói thành chữ
- Định dạng tin nhắn, trả lời, chuyển tiếp, thả cảm xúc, ghim, ẩn tin
- Tạo bình chọn, hiệu ứng tin nhắn theo từ khóa, gõ tắt emoji
- Tìm kiếm tin nhắn trong cuộc trò chuyện
- Tạo nhóm, tham gia bằng tên, link mời hoặc mã QR, rời nhóm
- Gọi thoại, gọi video và lịch sử cuộc gọi
- Ghim, lưu, tắt chuông, phân loại và lọc hội thoại, trò chuyện ẩn có mã PIN
- Biệt danh, hình nền cuộc trò chuyện, chặn người dùng
- Đếm tin chưa đọc, thông báo tin mới, âm báo, giờ không làm phiền
- Thống kê nhóm và thống kê cá nhân
- Danh bạ, hồ sơ cá nhân, nhãn dán của tôi, câu trả lời nhanh
- Giao diện sáng/tối, cỡ chữ, hướng dẫn cho người mới
- Sao lưu và khôi phục cài đặt bằng file

## Công nghệ

- React, TypeScript, Vite
- Redux Toolkit, React Router
- Tailwind CSS
- WebSocket (API của giảng viên)
- Cloudinary (lưu ảnh, video, tệp)
- ZEGOCLOUD (gọi thoại, gọi video)

## Cài đặt

```bash
git clone <địa-chỉ-repo>
cd LTFE_AppChat
npm install
```

Tạo file `.env` ở thư mục gốc:

```env
VITE_WS_URL=wss://chat.longapp.io.vn/chat/chat
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
VITE_ZEGO_APP_ID=
VITE_ZEGO_SERVER_SECRET=
```

## Chạy dự án

```bash
npm run dev
npm run build
npm run lint
```

## Cấu trúc thư mục

```text
src/
├── components/   Các thành phần giao diện
├── pages/        Các trang
├── routes/       Điều hướng
├── services/     WebSocket, tải file
├── store/        Redux
├── hooks/        Custom hook
├── utils/        Hàm tiện ích
└── types/        Kiểu dữ liệu
```

## Quy tắc làm nhóm

1. **Nhánh làm việc**
   - Không commit trực tiếp lên nhánh `main`.
   - Mỗi chức năng tạo một nhánh riêng theo dạng `idissue-ten-chuc-nang`, ví dụ `211-xem-ca-nhan-thanh-vien`.
   - Làm xong thì tạo Pull Request để nhóm xem lại rồi mới gộp vào `main`.
2. **Đặt tên commit**
   - `feat:` thêm chức năng mới
   - `fix:` sửa lỗi
   - `style:` chỉnh giao diện, không đổi logic
   - `refactor:` sắp xếp lại code
   - `docs:` cập nhật tài liệu
3. **Kiểm tra trước khi tạo Pull Request**
   - Chạy `npm run lint` và `npm run build`, không để lỗi.
   - Kiểm tra lại giao diện ở cả chế độ sáng và tối.
