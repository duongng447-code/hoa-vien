# ♟️ Chess Arena Online

Website cờ vua trực tuyến: tài khoản, chơi Bot 6 cấp độ (engine minimax), chơi online thật qua Firebase Realtime Database, Elo, bạn bè, chat, lịch sử, bảng xếp hạng, admin.

## 1. Yêu cầu
- Tài khoản Firebase (miễn phí – gói Spark đủ dùng).
- Trình duyệt mới (Chrome / Safari 16.4+).
- Tuỳ chọn: Node.js 18 + Firebase CLI nếu muốn deploy Cloud Functions (khuyến nghị để bảo mật Elo).

## 2. Tạo Firebase project (hoặc dùng project có sẵn)
1. Vào https://console.firebase.google.com → **Add project**.
2. **Authentication → Sign-in method → Email/Password**: BẬT.
3. **Realtime Database → Create Database**:
   - Region: Singapore (asia-southeast1)
   - Start in **locked mode**.
4. **Project settings → General → Your apps → Web app**: copy `apiKey`, `authDomain`, `projectId`, `appId`.
5. Copy `databaseURL` ở trang Realtime Database (dạng `https://<project>-default-rtdb.asia-southeast1.firebasedatabase.app`).
6. Dán toàn bộ vào `firebase-config.js`.

## 3. Áp dụng Rules
1. Vào **Realtime Database → Rules**.
2. Dán nội dung `database.rules.json` → **Publish**.

## 4. Tạo tài khoản ADMIN
1. Đăng ký 1 tài khoản bình thường trên web.
2. Vào **Realtime Database → Data → users/{uid}** (uid của bạn).
3. Sửa field `role` thành `"admin"`.
4. Đăng nhập lại → nút **Admin** xuất hiện.

## 5. Chạy local
- Cách đơn giản: mở `index.html` bằng trình duyệt (một số trình duyệt chặn module file:// → nên dùng server).
- Khuyến nghị:
```bash
npx serve .
# hoặc
python3 -m http.server 8080
