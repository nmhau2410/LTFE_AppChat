# YumeChat – Quy định phát triển dự án

> Tài liệu hướng dẫn và quy định chung dành cho tất cả thành viên tham gia phát triển dự án YumeChat.

## 1. Giới thiệu dự án

**YumeChat** là ứng dụng trò chuyện trực tuyến, hướng đến việc cung cấp các chức năng giao tiếp và quản lý bạn bè thông qua nền tảng Web.

### 1.1. Công nghệ sử dụng

| Công nghệ | Vai trò |
|---|---|
| React + Vite | Xây dựng giao diện Frontend |
| TypeScript | Kiểm soát kiểu dữ liệu |
| Tailwind CSS | Xây dựng và định dạng giao diện |
| shadcn/ui | Component giao diện dùng chung |
| React Router DOM | Quản lý điều hướng trang |
| Axios | Gửi HTTP Request đến Backend |
| React Hot Toast | Hiển thị thông báo |
| Font Awesome | Cung cấp biểu tượng (Icon) |
| WebSocket| Giao tiếp thời gian thực |

## 2. Cấu trúc thư mục dự án

Các thành viên cần tổ chức mã nguồn theo cấu trúc thống nhất sau:

```text
src/
├── assets/                  # Hình ảnh, logo, tài nguyên tĩnh
├── components/              # Các component tái sử dụng
│   ├── auth/                # Component đăng nhập, đăng ký
│   ├── chat/                # Component trò chuyện
│   ├── common/              # Component dùng chung
│   └── layout/              # Thành phần bố cục giao diện
├── hooks/                   # Custom React Hooks
├── pages/                   # Các trang chính
│   ├── Home/
│   ├── Login/
│   ├── Register/
│   ├── Chat/
│   ├── Contacts/
│   ├── Settings/
│   └── NotFound/
├── routes/                  # Cấu hình định tuyến
├── services/                # Xử lý dịch vụ
│   └── api/                 # Axios Instance và các API
├── types/                   # Type và Interface dùng chung
├── App.tsx                  # Component gốc
└── main.tsx                 # Điểm khởi chạy ứng dụng
```

## 3. Quy định cài đặt và cấu hình dự án

### 3.1. Cài đặt thư viện

Sau khi clone dự án về máy, thành viên chạy:

```bash
npm install
```

Khi cần cài thêm thư viện mới, phải thông báo hoặc thống nhất với nhóm trước khi bổ sung dependency.

### 3.2. Cấu hình biến môi trường

Mỗi thành viên phải tự tạo file `.env` tại thư mục gốc dự án dựa trên `.env.example`.

```env
VITE_API_URL=http:api
VITE_WS_URL=ws:api
```

Quy định:

- Không commit file `.env` lên GitHub.
- File `.env.example` phải được cập nhật khi thêm biến môi trường mới.
- Không ghi cứng địa chỉ Backend trong mã nguồn.
- Không lưu mật khẩu, secret key hoặc thông tin nhạy cảm trong biến `VITE_`.

### 3.3. Khởi chạy dự án

```bash
npm run dev
```

Địa chỉ mặc định:

```text
http://localhost:5173
```

## 4. Quy chuẩn xây dựng giao diện

### 4.1. Sử dụng Tailwind CSS

- Ưu tiên sử dụng Tailwind CSS để định dạng giao diện.
- Hạn chế viết CSS riêng nếu Tailwind đã đáp ứng được yêu cầu.
- Không tùy tiện sử dụng các màu sắc, kích thước và kiểu bo góc khác với thiết kế chung.
- CSS riêng phải được đặt tên rõ ràng và tránh ảnh hưởng đến component khác.

### 4.2. Sử dụng shadcn/ui

Ưu tiên sử dụng các component có sẵn thay vì tự xây dựng lại những thành phần phổ biến.

Ví dụ:

- Button: Nút bấm.
- Input: Ô nhập liệu.
- Dialog: Hộp thoại.
- Select: Danh sách lựa chọn.
- Dropdown Menu: Menu thả xuống.

Nếu cần thay đổi giao diện component, cần đảm bảo không làm ảnh hưởng đến những nơi khác đang sử dụng.

### 4.3. Quy chuẩn màu sắc

Các màu sắc chính của dự án được khai báo tập trung trong CSS Variables tại `src/index.css`.

Thành viên sử dụng biến màu chung thay vì tự ý khai báo mã màu mới rải rác trong từng component.

### 4.4. Sử dụng Icon

Sử dụng Font Awesome làm bộ icon thống nhất cho dự án.

Không tự ý kết hợp nhiều bộ icon khác nhau nếu chưa thống nhất với nhóm.

## 5. Quy chuẩn tổ chức mã nguồn

- Mỗi component nên đảm nhận một nhiệm vụ cụ thể.
- Ưu tiên tái sử dụng component thay vì viết lại cùng một giao diện ở nhiều nơi.
- Tên component sử dụng PascalCase.
- Tên biến và hàm sử dụng camelCase.
- Tên file nên thể hiện rõ chức năng.
- Các kiểu dữ liệu dùng chung được khai báo trong thư mục `types/`.
- Các API được tổ chức trong thư mục `services/api/`.
- Không viết toàn bộ logic và giao diện của một trang trong một file nếu có thể tách thành các component nhỏ hơn.

## 6. Quy chuẩn sử dụng các dịch vụ chung

### 6.1. Axios – Gọi API

Tất cả yêu cầu HTTP đến Backend phải sử dụng Axios Instance chung tại:

```text
src/services/api/axiosInstance.ts
```

Ví dụ:

```tsx
import { api } from '@/services/api/axiosInstance'

export const getUserProfile = async () => {
    const response = await api.get('/users/profile')
    return response.data
}
```

Không tạo Axios Instance riêng trong từng trang hoặc ghi trực tiếp URL Backend vào các file xử lý API.

### 6.2. React Hot Toast – Thông báo

Sử dụng `react-hot-toast` để hiển thị thông báo thống nhất.

```tsx
import toast from 'react-hot-toast'

// Thành công
toast.success('Thao tác thành công!')

// Thất bại
toast.error('Có lỗi xảy ra!')

// Thông báo thông thường
toast('Vui lòng kiểm tra lại thông tin!')
```

### 6.3. WebSocket – Giao tiếp thời gian thực

WebSocket được sử dụng cho các chức năng cần cập nhật dữ liệu tức thời như:

- Gửi và nhận tin nhắn.
- Cập nhật trạng thái online/offline.
- Thông báo tin nhắn mới.
- Cập nhật trạng thái đang nhập (Typing).

Địa chỉ kết nối được lấy từ biến môi trường `VITE_WS_URL`.

Không tự tạo nhiều kết nối WebSocket không cần thiết trong các component.

## 7. Quy trình quản lý mã nguồn bằng Git

Tất cả thành viên phải tuân thủ quy trình Git chung để hạn chế xung đột và tránh ghi đè mã nguồn.

### 7.1. Cập nhật nhánh main

Trước khi bắt đầu công việc:

```bash
git checkout main
git pull origin main
```

### 7.2. Tạo branch riêng

Mỗi thành viên tạo branch tương ứng với chức năng được giao theo issue.

Cấu trúc tên branch:

```text
idissue-ten-tinh-nang
```

Ví dụ:

```bash
git checkout -b 1-chat-page
```

### 7.3. Quy chuẩn Commit

Thống nhất sử dụng các tiền tố sau:

| Prefix | Ý nghĩa |
|---|---|
| feat | Thêm tính năng |
| fix | Sửa lỗi |
| style | Điều chỉnh giao diện |
| refactor | Tái cấu trúc mã nguồn |
| docs | Cập nhật tài liệu |
| config | Công việc cấu hình, bảo trì |

Ví dụ:

```bash
git add .
git commit -m "feat: build chat page"
```

### 7.4. Push branch lên GitHub

```bash
git push origin idssue-ten-tinh-nang
```

### 7.5. Tạo Pull Request (PR)

Sau khi push branch:

1. Truy cập repository trên GitHub.
2. Tạo Pull Request từ branch cá nhân vào `main`.
3. Mô tả rõ chức năng đã thực hiện và những file đã thay đổi.
4. Thông báo trưởng nhóm hoặc người phụ trách kiểm tra code.
5. Chỉ merge vào `main` sau khi được review và chấp thuận.

**Lưu ý:** Không commit trực tiếp lên `main` và không tự ý merge khi chưa được thống nhất.

## 8. Quy định làm việc nhóm

1. Mỗi thành viên phải làm đúng chức năng được phân công.
2. Cập nhật mã nguồn từ `main` trước khi bắt đầu nhiệm vụ.
3. Không tự ý thay đổi cấu trúc thư mục hoặc cấu hình chung.
4. Không tự ý cài thêm thư viện làm ảnh hưởng đến dependency của dự án.
5. Khi cần thay đổi component dùng chung, phải trao đổi với các thành viên liên quan.
6. Code phải được kiểm tra trước khi tạo Pull Request.
7. Không đưa file cấu hình cá nhân, file môi trường hoặc thông tin nhạy cảm lên GitHub.
8. Khi phát sinh lỗi hoặc xung đột mã nguồn, cần thông báo để cùng xử lý.

---

**Tài liệu này là quy chuẩn chung trong quá trình phát triển YumeChat. Tất cả thành viên cần đọc và tuân thủ để đảm bảo mã nguồn thống nhất, dễ bảo trì và thuận tiện cho việc tích hợp các chức năng.**
