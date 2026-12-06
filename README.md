# Thu chi

Ứng dụng thu/chi cá nhân cho hai người, chạy hoàn toàn tĩnh (HTML/CSS/JS) với Firebase Authentication và Firestore. Phù hợp host trên GitHub Pages.

Ứng dụng **chỉ giữ dữ liệu 60 ngày gần nhất**. Khoản thu thuộc tài khoản chung (không gắn người); khoản chi gắn Linh / Chem / Hai Đứa.

## 1. Chạy local

Không mở file bằng `file://` (trình duyệt sẽ chặn ES module). Dùng một trong hai cách:

- **Live Server** (VS Code / Cursor): mở thư mục dự án rồi “Go Live”.
- Hoặc trong thư mục dự án:

```bash
npx serve
```

Mở địa chỉ mà công cụ in ra (thường là `http://localhost:3000` hoặc `http://127.0.0.1:5500`).

## 2. Đăng rules Firestore

1. Mở [Firebase Console](https://console.firebase.google.com/) → dự án `linchem-ce1cc`.
2. **Firestore Database** → **Rules**.
3. Dán toàn bộ nội dung file `firestore.rules` trong repo này.
4. Bấm **Publish**.

Nếu rules chưa khớp, ứng dụng có thể đăng nhập được nhưng không đọc/ghi được giao dịch.

## 3. Authorized domains (đăng nhập)

Firebase Auth chỉ cho phép domain đã khai báo.

1. Firebase Console → **Authentication** → **Settings** → **Authorized domains**.
2. Thêm domain GitHub Pages: `<username>.github.io`  
   Ví dụ: `linhp.github.io` (không cần đường dẫn `/repo`).
3. `localhost` thường đã có sẵn cho lúc chạy máy bạn.

## 4. Deploy GitHub Pages

1. Đẩy code lên một **repo public** trên GitHub.
2. Vào repo → **Settings** → **Pages**.
3. **Deploy from a branch** → nhánh `main` → thư mục `/ (root)` → Save.
4. Đợi vài phút, mở `https://<username>.github.io/<ten-repo>/`.

Mọi đường dẫn trong code đều là **relative**, nên site chạy được cả ở thư mục gốc lẫn `https://<user>.github.io/<repo>/`.

## 5. Tăng cường bảo mật (tuỳ chọn)

Config Firebase trong `app.js` **cố ý công khai** (mọi web app đều vậy). Bảo vệ thật sự nằm ở Security Rules và cài đặt Auth. Nên làm thêm:

- **Tắt đăng ký tài khoản mới**: Authentication → Sign-in method → tắt “User actions” cho phép tự đăng ký (nếu có), hoặc chỉ dùng đúng 1 user đã tạo sẵn.
- **Giới hạn API key theo HTTP referrer** trong [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → API key của web app → Application restrictions → HTTP referrers. Thêm:
  - `https://<username>.github.io/<ten-repo>/*`
  - `http://localhost/*` (nếu vẫn cần chạy local)

Lưu ý: hạn chế API key **không thay** được Firestore Rules. Rules mới quyết định ai đọc/ghi dữ liệu.

## 6. Firebase config công khai là bình thường

`apiKey`, `projectId`, `appId` trong file JS **không phải mật khẩu**. Chúng chỉ định danh dự án. Kẻ lạ có thể thấy chúng vì đây là site tĩnh.

An toàn dựa vào:

- Đăng nhập Email/Password (không hiện email trên giao diện).
- **Firestore Security Rules**: chỉ UID chủ sở hữu mới đọc/ghi; mỗi document thu/chi được kiểm tra kiểu dữ liệu.
- Không lưu dữ liệu tài chính trong `localStorage` (chỉ lưu lựa chọn sáng/tối).

## Ghi chú sử dụng

- Đăng nhập chỉ cần mật khẩu (email được gắn sẵn trong code).
- Phiên được lưu trên trình duyệt (`browserLocalPersistence`).
- Tháng chỉ chuyển trong phạm vi 60 ngày và không vượt tháng hiện tại.
- Sau khi đăng nhập, app tự xóa bản ghi cũ hơn 60 ngày. Có thể bấm **Dọn dữ liệu cũ** để chạy tay.
