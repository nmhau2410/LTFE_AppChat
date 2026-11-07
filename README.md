# YumeChat – Real-Time Web Chat Application

> **YumeChat** là ứng dụng nhắn tin trực tuyến thời gian thực được xây dựng trên nền tảng **React 19**, **TypeScript**, **Redux Toolkit** và **WebSocket**, mang lại trải nghiệm trò chuyện mượt mà, bảo mật và tức thời.

## 1. Giới thiệu Dự án

Ứng dụng hướng tới việc xây dựng một không gian giao tiếp hiện đại, cho phép người dùng kết nối nhanh chóng với bạn bè và đồng nghiệp qua các cuộc trò chuyện cá nhân cũng như hội nhóm. Hệ thống sử dụng kiến trúc giao tiếp hai chiều (Full-Duplex) qua WebSocket giúp dữ liệu được truyền tải tức thời với độ trễ thấp nhất.

### Tính năng Nổi bật

* **Xác thực & Quản lý Phiên (Authentication & Session):**
    * Đăng ký tài khoản và mã hóa bảo mật.
    * Đăng nhập với cơ chế cấp mã phiên Re-Login Code thông minh.
    * Tự động khôi phục phiên kết nối khi tải lại trang (F5) hoặc khi mất mạng tạm thời.
    * Đăng xuất an toàn và giải phóng phiên làm việc.
* **Hội thoại Thời gian thực (Real-time Messaging):**
    * Nhắn tin cá nhân (1-1) chuyển tiếp tức thời.
    * Nhắn tin phòng chat nhóm (Group Chat) với cơ chế broadcast tự động đến các thành viên online.
    * Tự động đồng bộ lịch sử hội thoại gần nhất và phân trang tải tin nhắn cũ.
* **Quản lý Phòng & Nhóm (Room Management):**
    * Tạo phòng chat mới và tự động thiết lập quyền quản trị phòng.
    * Tìm kiếm và tham gia vào các phòng chat cộng đồng.
    * Quản lý danh sách thành viên và rời phòng linh hoạt.
* **Đa phương tiện & Trải nghiệm Người dùng (Rich Media & UX):**
    * Hỗ trợ gửi tin nhắn đính kèm hình ảnh và tệp phương tiện.
    * Giao diện tối ưu chuẩn Responsive, hỗ trợ chế độ Sáng / Tối (Dark Mode).
    * Bộ icon và biểu cảm sinh động, thiết kế hiện đại lấy cảm hứng từ các nền tảng chat hàng đầu.

## 2. Công nghệ Sử dụng (Tech Stack)

| Lớp kiến trúc | Công nghệ | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Giao diện (Frontend)** | **React 19**, **Vite** | Nền tảng xây dựng Single Page Application hiệu năng cao |
| **Ngôn ngữ** | **TypeScript** | Định kiểu tĩnh nghiêm ngặt, đảm bảo độ ổn định và giảm lỗi runtime |
| **Quản lý State** | **Redux Toolkit** | Quản lý tập trung trạng thái người dùng, hội thoại và kết nối |
| **Thời gian thực** | **Native WebSocket** | Giao tiếp hai chiều hướng sự kiện (Event-driven communication) |
| **Định dạng (Styling)** | **Tailwind CSS v4** | Hệ thống utility class hiện đại, đồng bộ CSS Variables |
| **Định tuyến (Routing)** | **React Router DOM v7** | Điều hướng trang và bảo vệ các tuyến đường riêng tư (Route Guard) |
| **Thông báo & Icon** | **React Hot Toast**, **Font Awesome**, **Lucide** | Nâng cao phản hồi tương tác và thẩm mỹ giao diện |

## 3. Kiến trúc Luồng Hoạt động (System Architecture)

### 3.1. Luồng Xác thực & Khôi phục Phiên (Session Management)

Ứng dụng triển khai cơ chế phiên không trạng thái ở giao diện nhưng duy trì mã định danh phiên an toàn:

```
flowchart TD
    AppLaunch([Người dùng khởi động ứng dụng]) --> SessionCheck{Kiểm tra phiên đã lưu?}
    
    SessionCheck -- "Đã có Session" --> WSAutoConnect[Mở kết nối WebSocket]
    WSAutoConnect --> SendReLogin[Gửi yêu cầu Re-Login tự động]
    SendReLogin --> ValidateSession{Phiên hợp lệ?}
    ValidateSession -- "Hợp lệ" --> UpdateCode[Cập nhật mã phiên mới] --> AccessChat[Vào thẳng màn hình Chat]
    ValidateSession -- "Hết hạn" --> ClearLocal[Xóa phiên cũ] --> ToLogin[Chuyển đến màn hình Đăng nhập]

    SessionCheck -- "Chưa có Session" --> ToLogin
    ToLogin --> UserChoice{Hành động}
    UserChoice -- "Đăng ký" --> RegisterFlow[Đăng ký tài khoản mới] --> RegSuccess[Đăng ký thành công] --> ToLogin
    UserChoice -- "Đăng nhập" --> LoginFlow[Xác thực thông tin tài khoản] --> AuthSuccess[Cấp mã phiên & Lưu trữ an toàn] --> AccessChat
```

### 3.2. Luồng Xử lý Dữ liệu Chat Thời gian thực (Real-time Flow)

```
flowchart LR
    subgraph Client [Client UI & Redux]
        UI[Người dùng gửi tin nhắn] --> Action[Redux Thunk Action]
        Action --> WSInstance[WebSocket Instance]
    end

    subgraph Server [Backend Gateway]
        WSInstance -->|Gói tin sự kiện| Gateway((WebSocket Server))
        Gateway --> Router{Phân loại đích đến}
        Router -->|Hội thoại 1-1| Direct[Chuyển tiếp đến User đích]
        Router -->|Phòng nhóm| Broadcast[Broadcast các thành viên online]
    end

    subgraph Receiver [Client Nhận]
        Direct & Broadcast --> Listener[Lắng nghe sự kiện socket]
        Listener --> UpdateStore[Cập nhật Redux Store]
        UpdateStore --> Render[Tự động cập nhật Khung chat]
    end
```

## 4. Cấu trúc Mã nguồn Dự án

Dự án được tổ chức khoa học theo mô hình phân tách mối quan tâm (Separation of Concerns):

```text
src/
├── assets/                  # Tài nguyên hình ảnh, minh họa tĩnh
├── components/              # Các thành phần giao diện tái sử dụng
│   ├── chat/                # Khung chat (ChatArea), Sidebar hội thoại, Thông tin nhóm
│   ├── common/              # Nút bấm, Ô nhập, Modal hộp thoại, Loading spinner
│   ├── layout/              # Sidebar điều hướng chính, thanh công cụ
│   ├── settings/            # Giao diện cài đặt tài khoản, bảo mật, giao diện
│   └── ui/                  # Component nền tảng dùng chung
├── pages/                   # Các trang màn hình chính
│   ├── Home/                # Trang giới thiệu (Landing Page)
│   ├── Login/               # Màn hình đăng nhập
│   ├── Register/            # Màn hình đăng ký tài khoản
│   ├── Chat/                # Không gian làm việc và trò chuyện chính
│   └── Settings/            # Trang tùy chỉnh cá nhân
├── routes/                  # Cấu hình định tuyến và bộ lọc bảo vệ (ProtectedRoute)
├── services/                # Các dịch vụ kết nối ngoại vi
│   ├── api/                 # Cấu hình gọi API bổ trợ (Axios)
│   └── websocket/           # Bộ điều khiển WebSocket Singleton & Pub/Sub
├── store/                   # Quản lý trạng thái toàn cục Redux Toolkit
│   ├── slices/              # userSlice (phiên, tài khoản), chatSlice (hội thoại, tin nhắn)
│   └── index.ts             # Khởi tạo Store và RootReducer
├── types/                   # Định nghĩa Interface, Type dùng chung
├── utils/                   # Hàm tiện ích (Session storage, Validation, Formatters)
├── App.tsx                  # Component gốc tích hợp Router & Toast Container
└── main.tsx                 # Điểm khởi chạy ứng dụng
```

## 5. Hướng dẫn Cài đặt & Triển khai

### 5.1. Yêu cầu Môi trường
* **Node.js:** Phiên bản `>= 18.x`.
* **Trình quản lý gói:** `npm`, `yarn` hoặc `pnpm`.

### 5.2. Cài đặt Thư viện
Clone mã nguồn về máy cục bộ và cài đặt các phụ thuộc:
```bash
git clone <repository-url>
cd LTFE_AppChat
npm install
```

### 5.3. Cấu hình Biến Môi trường
Tạo file `.env` tại thư mục gốc dựa theo `.env.example`:
```env
# Địa chỉ máy chủ WebSocket thời gian thực
VITE_WS_URL=wss://chat.longapp.io.vn/chat/chat

# Địa chỉ máy chủ API dịch vụ bổ trợ
VITE_API_URL=http://localhost:8080/api
```

### 5.4. Khởi chạy Ứng dụng
Khởi động máy chủ phát triển cục bộ:
```bash
npm run dev
```
Truy cập ứng dụng tại địa chỉ: `http://localhost:5173`

Kiểm tra cú pháp và tối ưu đóng gói sản phẩm:
```bash
npm run lint
npm run build
```

## 6. Quy chuẩn Đóng góp & Phát triển Mã nguồn

1. **Nhánh làm việc (Branching):**
    * Không commit trực tiếp lên nhánh `main`.
    * Tạo nhánh tính năng riêng biệt theo định dạng: `idissue-ten-chuc-nang` hoặc `feature/ten-tinh-nang`.
2. **Quy chuẩn Thông điệp Commit (Conventional Commits):**
    * `feat:` Bổ sung tính năng mới.
    * `fix:` Khắc phục sự cố hoặc lỗi logic.
    * `style:` Điều chỉnh giao diện, định dạng CSS/Tailwind mà không thay đổi logic.
    * `refactor:` Tái cấu trúc mã nguồn nhằm tối ưu hiệu năng và tính module.
    * `docs:` Cập nhật tài liệu hướng dẫn.
3. **Đảm bảo Chất lượng Code:**
    * Luôn chạy `npm run lint` để đảm bảo không còn lỗi cú pháp trước khi tạo Pull Request.
    * Kiểm tra giao diện trên nhiều độ phân giải màn hình khác nhau trước khi bàn giao.
