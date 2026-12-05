# YumeChat

Ứng dụng nhắn tin thời gian thực, đồ án môn Lập trình Front-end.

## Chức năng chính

- Đăng ký, đăng nhập, tự đăng nhập lại khi tải lại trang
- Nhắn tin cá nhân và nhóm
- Gửi ảnh, video, tệp, sticker, emoji
- Định dạng tin nhắn, trả lời, thả cảm xúc, sao chép, ẩn tin
- Tìm kiếm tin nhắn trong cuộc trò chuyện
- Tạo nhóm, tham gia nhóm bằng tên hoặc link mời, rời nhóm
- Gọi thoại và gọi video
- Ghim, tắt chuông hội thoại, đếm tin chưa đọc, thông báo tin mới
- Danh bạ, hồ sơ cá nhân, giao diện sáng/tối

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
