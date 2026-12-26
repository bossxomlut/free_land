# World Land

Land chung có tọa độ nguyên mở rộng theo mọi hướng, không còn biên 16 × 16. Land khởi đầu là hình vuông 9 × 9, gồm 80 ô cỏ và ô Cây Thế Giới tại tâm (7, 7). Mỗi ô mới rộng 1 × 1 và phải nối cạnh một ô có sẵn.

## Tiến hóa Cây Thế Giới

Cấp cây tăng theo tổng số ô của toàn bộ land chung.

| Tổng số ô | Cấp |
|---:|---|
| 81 | Mầm Khởi Nguyên |
| 324 | Cổ Thụ Ánh Vàng |
| 1.296 | Thần Thụ Linh Quang |
| 5.184 | Thánh Thụ Thiên Hà |
| 20.736 | Trụ Thụ Vĩnh Hằng |

Các mốc tiếp theo tăng gấp 4. Kích thước tăng theo logarit để cây không che toàn bộ land. Tầng tán, vòng vàng và tinh thể được mở theo cấp.

## Chạy

```sh
npm install
npm run dev -- --port 8765
```

Chọn loại đất, chạm ô viền trống để đặt. Kéo xoay, cuộn zoom và dùng nút góc phải để căn toàn cảnh.

## Lưu trữ

Máy chủ đồng bộ các ô qua Server-Sent Events. Bản ghi mới được nối vào `data/shared-land.json.journal`, sau đó định kỳ gộp vào `data/shared-land.json`. Dữ liệu cũ được giữ nguyên tọa độ. Có thể đổi đường dẫn bằng `LAND_DATA_FILE`.

Client chia hình học thành chunk 16 × 16 để dựng hình. Bản đầu tiên khi kết nối vẫn tải snapshot toàn land. Với quy mô rất lớn cần thêm API tải theo vùng và cơ sở dữ liệu có chỉ mục. Mỗi land hiện chạy trên một máy chủ ghi duy nhất.

## Kéo để xây

- **Cọ** kéo qua các ô để vẽ đường đất liên tục.
- **Vùng** kéo từ một ô hợp lệ tới góc đối diện để lấp hình chữ nhật.
- Thả để xác nhận. Nhấn Escape để hủy khi dùng bàn phím.
- Mỗi lượt tối đa 4.096 ô. Ô đã có đất được giữ nguyên.
- Kéo từ ngoài vùng đặt để xoay camera. Các lượt xây được lưu và đồng bộ cùng nhau.

## Địa hình chuyển tiếp và tiến hóa

Bề mặt nội suy màu và độ cao tại các góc chung, tạo sườn chuyển tiếp giữa các ô và giữa các loại đất. Độ cao có biến thiên liên tục theo vị trí để tạo đồi và núi.

Mỗi ô xét 8 ô xung quanh, kể cả đường chéo. Với 0–2 hàng xóm cùng loại, ô giữ cấp cơ bản. Từ 3, 5 và 8 hàng xóm, ô lần lượt đạt cấp 1, 2 và 3. Ví dụ đá núi phát triển thành đồi đá, dãy núi và đỉnh tinh thể. Cỏ, cát, nước và rêu có chuỗi riêng. Cây Thế Giới giữ loại riêng.

Cấp địa hình được tính từ loại đất đã lưu, nên mọi người cùng thấy một kết quả và dữ liệu gốc vẫn nguyên vẹn. Khi thêm đất, các vùng lân cận được dựng lại tự động. Nút thông tin ở góc phải hiển thị các chuỗi tiến hóa.

## Cư dân tự di chuyển

Pom-Pom, Mallow và Bobo được thả mặc định vào land chung khi khởi tạo. Trang admin có thể thả thêm nhân vật từ thư viện spec hoặc đưa cư dân ra khỏi land.

Máy chủ chọn đường đi trên các ô đất liền nhau, tránh nước và ô Cây Thế Giới. Cư dân nghỉ giữa các chuyến đi. Vị trí được gửi qua luồng sự kiện chung và hiển thị mượt trên từng trình duyệt. Nút cư dân góc phải lần lượt theo dõi từng nhân vật. Kéo camera để ngừng theo dõi.

Danh sách cư dân và spec được lưu ở `data/residents.json`. Có thể đổi đường dẫn bằng `RESIDENT_DATA_FILE`. Vị trí khi khởi động lại là vị trí được lưu ở lần thay đổi danh sách gần nhất.
