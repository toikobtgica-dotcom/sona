# SONA Campus MVP

SONA Campus là không gian tổ chức và tham gia hoạt động dành cho sinh viên, thuộc hệ sinh thái SONA. Bản này dùng dữ liệu mẫu để trình diễn một vòng đầy đủ, từ người tổ chức tạo hoạt động đến lúc người rà soát xuất danh sách bàn giao.

## Mở và trình diễn

**[Mở SONA Campus Demo trực tuyến](https://sona-campus-demo.frosty-comet-2056.chatgpt.site/)**. Chọn một trong năm tài khoản mẫu. Mỗi trình duyệt có một phiên dữ liệu riêng. Bản trực tuyến nhận tệp minh họa PDF, PNG hoặc JPG tối đa 300 KB.

Nhấp đúp **Mo-SONA-Campus.cmd** trong File Explorer, hoặc chạy `node server.cjs` ở thư mục nguồn. Sau đó mở [SONA Campus cục bộ](http://127.0.0.1:4173/). Tệp HTML trong gói là trang mở ứng dụng. Cửa sổ SONA hiển thị thông tin tài khoản mới ở lần cấp mật khẩu. Máy cần Node.js 20 trở lên.

Để trình diễn trên máy chấm, nhấp đúp **Mo-SONA-Demo.cmd** hoặc chạy `node server.cjs --showcase`. Mở [bản trình diễn cục bộ](http://127.0.0.1:4174/), chọn một tài khoản ở cột **Đăng nhập nhanh**. Trong ứng dụng, dùng **Đổi vai mẫu** ở thanh bên hoặc **Đổi vai** trên điện thoại. Bản này chạy tại cổng riêng, dùng phiên và dữ liệu minh họa riêng. Các thay đổi mẫu được giữ khi đổi vai và trở về dữ liệu ban đầu khi khởi động lại máy chủ trình diễn. Sau buổi chấm, đóng cửa sổ **SONA Campus Demo** hoặc chạy `Mo-SONA-Demo.cmd --stop` trong thư mục ứng dụng để tắt lối đăng nhập nhanh.

Khi lấy mã từ GitHub, mở thư mục chứa `server.cjs` và chạy lệnh trên để thử cục bộ. Bản HTTPS dùng cùng quy tắc nghiệp vụ và lưu phiên mẫu trong D1. Lệnh `node site-build.cjs` tạo Worker tại `dist/server/index.js`. Khi triển khai lại, dùng binding `DB` và áp dụng migration trong thư mục `drizzle`.

### Triển khai trên tài khoản Cloudflare của dự án

`wrangler.jsonc` có cấu hình cho bản demo và binding D1 `DB`. Đăng nhập bằng `npx wrangler@4.169.1 login`. Khi thiết lập lần đầu, tạo cơ sở dữ liệu bằng `npx wrangler@4.169.1 d1 create sona-campus-demo` và điền `database_id` được Cloudflare cấp vào binding `DB`. Nếu cơ sở dữ liệu đã tồn tại, dùng ID của cơ sở dữ liệu dành cho bản demo.

Chạy `npx wrangler@4.169.1 d1 migrations apply DB --remote` rồi `npx wrangler@4.169.1 deploy`. Lệnh deploy tự dựng Worker. Mở URL HTTPS do Cloudflare trả về để kiểm tra đăng nhập mẫu, chuyển vai và xuất Excel. [Hướng dẫn D1 của Cloudflare](https://developers.cloudflare.com/d1/get-started/)

| Mã | Vai trò trong MVP |
|---|---|
| `SV04`, `SV13` | Sinh viên, xem hồ sơ cá nhân và điểm rèn luyện của mình |
| `HOST01` | Ban tổ chức hoạt động Campus |
| `RS01` | Rà soát hồ sơ Campus và duyệt ĐRL của Viện |
| `IS01` | Giám sát Viện, trực tiếp điểm danh lớp và lập phiếu |

Chế độ mặc định giữ tối đa một tài khoản hoạt động trên IP mà máy chủ quan sát. Lần đầu nhập thêm mã kích hoạt được cấp trong cửa sổ máy chủ, tại mục Mã kích hoạt thiết bị. Mỗi tài khoản gắn với một hồ sơ trình duyệt. Dùng Đổi tài khoản để giữ phiên cũ trong lúc xác thực tài khoản tiếp theo và dùng Khóa màn hình để tạm ẩn dữ liệu. Người vận hành có thể chạy `node server.cjs --reset-device IS01` khi máy chủ đã dừng để cấp lại mã đăng ký, hoặc dùng `--reset-password` riêng cho mật khẩu. Chế độ thử `SONA_AUTH_MODE=demo` dùng dữ liệu giả trong môi trường tách riêng để chạy các vai song song.

## Viện, điểm rèn luyện và kho Excel

- **Giám sát** vào **Viện → Điểm danh lớp**, chọn lớp, ngày và ca. Ghi có mặt, đi trễ kèm số phút, vắng hoặc vắng có phép kèm ghi chú. Lưu nháp nếu còn đối chiếu. Khi chốt, toàn bộ danh sách phải có trạng thái. Người duyệt của Viện có thể mở lại buổi và ghi lý do.
- **Điểm rèn luyện** dùng học kỳ và điểm nền minh họa. Giám sát lập phiếu có lớp, sinh viên, ngày, mô tả và căn cứ. Mức trừ mẫu là 2 điểm cho sai quy định đồng phục, 3 điểm cho ứng xử thiếu tôn trọng giảng viên, 1 điểm cho đi trễ. Phiếu đi trễ có thể gắn với buổi đã chốt. Người duyệt quyết định; phiếu đi trễ hoặc ghi nhận điểm danh tự thân chưa làm thay đổi điểm.
- **Sinh viên** vào **Tiến độ → Xem điểm rèn luyện** để xem điểm đang theo dõi, phiếu điều chỉnh, lịch sử và các buổi đã chốt của mình. Khi phiếu có hiệu lực, sinh viên có thể gửi yêu cầu đối chiếu. Người duyệt lưu phản hồi và có thể hoàn điểm.
- **Kho Excel** tạo, lưu và tìm tệp theo tên, loại dữ liệu, phạm vi và ngày xuất. Tên dạng `DiemDanhLop_DD-MM-YYYY.xlsx`, `DiemRenLuyen_DD-MM-YYYY.xlsx` hoặc `HoSoHoatDong_DD-MM-YYYY.xlsx`. Lần xuất tiếp theo cùng loại trong ngày thêm số thứ tự. Hồ sơ Campus xuất thông tin và tên tệp minh chứng để đối chiếu. Kho giữ phiên bản đã xuất để tải lại. Dữ liệu và ảnh chụp Excel nằm trong `data/institute.json`.

Các mức trừ và hồ sơ trong bản này dùng để giới thiệu quy trình, chờ thang điểm và quy trình được Viện áp dụng khi triển khai. Tài liệu tham chiếu chung cho quy chế đại học chính quy nằm ở mục **Trích yếu** và **Tài liệu đính kèm** trên cổng văn bản Chính phủ. Cấu trúc tệp Excel theo mục **Minimum Workbook Scenario** của tài liệu SpreadsheetML. [Thông tư 16/2015/TT-BGDĐT](https://vanban.chinhphu.vn/default.aspx?docid=181255&pageid=27160) · [Microsoft Learn](https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/structure-of-a-spreadsheetml-document?tabs=cs#minimum-workbook-scenario).

Hồ sơ chưa có mã có thể được tạo từ **Viện → Điểm rèn luyện → Cấp mã sinh viên**. Viện nhập họ tên, mã hồ sơ tiếp nhận, lớp và điểm nền mẫu nếu có. Hệ thống sinh mã nội bộ, chặn mã tiếp nhận trùng và đưa hồ sơ vào danh sách ca mới. Cấp tài khoản đăng nhập là một bước quản lý riêng.

## SONA Learning

Mở **SONA Learning** từ thanh điều hướng tài khoản đang dùng.

- **Kệ thương mại.** Một sách bài tập mẫu Luyện IELTS Reading. Có đoạn đọc, câu hỏi, đáp án và giỏ mẫu có thể chỉnh số lượng.
- **Khóa học và học liệu.** Một khóa tiếng Trung HSK 3, một giáo trình đi kèm và bài Mượn và trả sách. Trả lời đúng câu kiểm tra để ghi nhận hoàn thành bài thử.
- Giỏ sách và tiến độ được lưu theo tài khoản trên trình duyệt này. Giá hiển thị là giá minh họa.

## Cấu trúc sản phẩm

| Giai đoạn | Sinh viên | Ban tổ chức và người rà soát |
|---|---|---|
| Chuẩn bị và khám phá | Tìm hoạt động, xem cách điểm danh, lưu và theo dõi lịch | Tạo bản nháp, cấu hình form và điểm danh, xem trước, công bố |
| Đăng ký | Điền form, thấy số chỗ và xác nhận nếu trùng lịch | Quản lý sức chứa, mở hoặc đóng đăng ký, xem câu trả lời |
| Tổ chức | Vào thẳng ca điểm danh, biết mốc nào còn thiếu, có hướng xử lý khi gặp lỗi | Xem tiến độ của từng mốc, chiếu QR theo lịch, ghi ngoại lệ kèm lý do |
| Sau hoạt động | Xem kết quả từng mốc, gửi và bổ sung minh chứng | Rà soát minh chứng, bàn giao danh sách đã duyệt, tải CSV vận hành khi cần đối chiếu |

### Quy tắc điểm danh

- **QR cuối buổi.** Ban tổ chức đặt phút mở so với giờ kết thúc và thời lượng. Đến mốc đó, SONA tự hiện QR và mã chữ. QR là mã tiêu chuẩn với nội dung gắn hoạt động SONA. Việc quét điền mã vào form để sinh viên tự xác nhận. Có thể dùng ảnh QR hoặc nhập tay khi camera gặp sự cố.
- **GPS đầu và cuối buổi.** Ban tổ chức chọn tâm, bán kính, khung giờ và dung sai. Sinh viên chủ động gửi vị trí ở từng mốc. Xác nhận đầu sau dung sai được ghi là đến trễ. Xác nhận cuối trước dung sai được ghi là rời sớm. Thiếu mốc cuối thì hồ sơ vẫn chờ xác nhận. Kết quả lưu nhãn và thời điểm, không lưu tọa độ của sinh viên.
- **Điểm danh thủ công.** Phù hợp với hoạt động không cần QR/GPS. Khi một hoạt động dùng QR/GPS, trường hợp thiếu quyền thiết bị, ở rìa vùng hoặc cần đối chiếu có thể được ban tổ chức xử lý bằng ngoại lệ có lý do.
- **Phạm vi áp dụng.** Thử GPS ở hoạt động có địa điểm giới hạn, tập trung ở một vùng rõ ràng. Một ca có thể ghi nhận tham gia và vẫn có cờ đến trễ hoặc rời sớm để đơn vị phụ trách xét theo quy chế của hoạt động. Lượt diễn tập được đánh dấu trong CSV vận hành và nằm ngoài danh sách bàn giao. Bảng tiến độ trong sản phẩm là mục tiêu tham gia cá nhân.

## Mở rộng sau MVP

| Giai đoạn | Giá trị sử dụng | Công nghệ và cách triển khai |
|---|---|---|
| Thí điểm một đơn vị | Mẫu hoạt động lưu dùng lại, danh sách chờ, nhắc mốc và yêu cầu đối chiếu trong ứng dụng | Lưu mẫu form có phiên bản. Dùng tác vụ theo lịch cho nhắc giờ và tự giải phóng suất. Thí điểm với một workshop indoor và một hoạt động outdoor có khu vực rõ. Đo tỷ lệ hoàn thành form, điểm danh thành công và lượt xin ngoại lệ. |
| Mở rộng theo trường | Lịch chung của các câu lạc bộ, quy tắc ghi nhận theo loại hoạt động, báo cáo theo học kỳ | Tách dữ liệu theo đơn vị, bổ sung cấu hình tiêu chí, bước duyệt và mẫu xuất theo trường. Thử xuất lô đối chiếu trước khi kết nối hệ thống trường. |
| Kết nối hệ sinh thái SONA | Học liệu gắn với workshop, chuỗi kỹ năng và hồ sơ thành tích qua nhiều chương trình | Gắn học liệu và các mốc năng lực vào mã hoạt động. Mở rộng qua API và danh mục nội dung khi đã quan sát được nhu cầu. Điều khoản đối tác, hợp đồng và lựa chọn bảo mật chi tiết sẽ được thiết kế ở giai đoạn triển khai tương ứng. |

## Phạm vi chạy và dữ liệu

Máy chủ chỉ lắng nghe trên `127.0.0.1`. Dữ liệu hoạt động hiện có trên máy chủ tiếp tục dùng `data/activity.json`. Tài khoản mẫu và bản băm mật khẩu nằm trong `data/accounts.json`. Dữ liệu từng lưu riêng trong trình duyệt của bản HTML cũ thuộc một kho khác. Gói mã nguồn không kèm dữ liệu chạy hay mật khẩu.

Quyền được xác định từ phiên trên máy chủ. Phiên hết hiệu lực sau 8 giờ hoặc khi dừng máy chủ. Mỗi lần đăng nhập mới tạo một phiên dùng cookie `HttpOnly` và `SameSite=Strict`. Mật khẩu được băm với salt riêng theo cấu hình scrypt ghi tại mục **scrypt**. Bản này phục vụ trình diễn cục bộ với tài khoản được cấp sẵn. [OWASP Password Storage · scrypt](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt) · [OWASP Session Management · Cookies](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#cookies).

Camera và định vị phụ thuộc quyền thiết bị và ngữ cảnh an toàn của trình duyệt. Dùng vị trí mẫu trong chế độ diễn tập để minh họa ngoài vùng đã cấu hình. [MDN Camera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) · [MDN Định vị](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition).

## Kiểm tra và đóng gói

```sh
node --test model.test.cjs campus.test.cjs operations.test.cjs auth.test.cjs institute.test.cjs
node build.cjs
```

`model.js` xử lý vòng đời hồ sơ. `campus.js` quản lý nhiều hoạt động và lịch. `operations.js` xử lý form, khung giờ và mốc điểm danh. `operations-ui.js` và `operations-controller.js` hiển thị và điều phối đăng ký, quét mã và vị trí. `portal.js` là các màn hình sinh viên và ban tổ chức. `server.cjs` chạy trải nghiệm nhiều phiên trên máy cục bộ. `auth.cjs` cấp và xác minh tài khoản, giữ phiên và xử lý đổi mật khẩu.

## Thư viện QR

- `qrcode-generator` 1.4.4 theo MIT, mã và giấy phép nằm trong `vendor/qrcode.js` và `vendor/qrcode.LICENSE`. [Kho mã nguồn chính thức](https://github.com/kazuhikoarase/qrcode-generator).
- `jsQR` 1.4.0 theo Apache 2.0, mã và giấy phép nằm trong `vendor/jsQR.js` và `vendor/jsQR.LICENSE`. [Kho mã nguồn chính thức](https://github.com/cozmo/jsQR).

## Ảnh

Các ảnh trong assets được tạo bằng ImageGen cho diễn tập. WebP tối ưu kích thước và khung hiển thị tùy màn hình. Những người và địa điểm trong ảnh là minh họa.

### campus.webp

> Use case: photorealistic-natural. One landscape 3:2 authentic editorial photo for the Vietnamese student portal SONA Campus. At a contemporary Vietnamese university outdoor walkway with layered trees and concrete architecture, young adult Vietnamese students in small groups exchange ideas around an outdoor campus event registration table with unbranded materials and soft banners in the distant background. Natural warm afternoon sun, rich forest-green trees, muted cream and tasteful terracotta accents, no recognizable branding, no readable text or logos. Candid, premium campus magazine look. Compose people and interesting detail on the right two thirds so the image can be cropped wide on desktop and center-right on mobile. Natural facial anatomy, natural diversity in hairstyles and dress, no text or watermark.

### community.webp

> Use case: photorealistic-natural. One landscape 3:2 editorial photo for a Vietnamese university Green Campus student volunteering activity. University-aged Vietnamese students in casual neutral shirts work together to plant small leafy plants in a clean campus courtyard garden, one or two people in close midshot, visible green foliage and terracotta planters, rich afternoon daylight, subtle warm green palette, realistic candid photojournalism. Composition reads at a small crop, important subject near center, avoid busy crowd. No text, no university signs or logos, no watermarks.

### career.webp

> Use case photorealistic-natural. A distinct wide 3:2 editorial cover photo for a Vietnamese student campus event about reviewing a CV and preparing an internship application. In a warm quiet university career lab, a young adult Vietnamese woman in an ink-blue cardigan and a fellow Vietnamese student in cream compare one paper resume and make notes together near a bright tall window. Medium candid framing from the side, natural hands at table, a closed or defocused laptop, calm thoughtful expressions. Warm tan desk, soft off-white and charcoal muted blue, clean warm afternoon natural light. The paper contains only defocused lines, no visible text, no logos, no branding or watermark. Place subjects near the middle for crop to banner and card. Authentic campus documentary, not an advertisement.

### workshop.webp

> Use case: photorealistic-natural. Create one authentic editorial campus photo for a Vietnamese university workshop event cover in a polished student portal. Wide landscape editorial photo 3:2, composed to crop to a very wide banner and also a centered 4:3 crop. Three Vietnamese university-age students naturally collaborating around a light wooden seminar table with notebooks and a simple laptop, two women and one man, candid conversation and close together near center/right, naturally proportioned. Daylight from tall studio classroom windows, real warm skin and matte textures, understated contrasting deep green and muted navy clothing. Contemporary Vietnamese campus learning space, slightly dark teal-green atmospheric shadows framing composition, warmer light on faces, premium independent magazine documentary photography, natural rather than model poses. Center interesting action vertically so a central band of the photo works. No text, no watermark, no logos, no lettering, no campus branding. This is sample photography, not an image of a real named school.

### learning-ielts.webp và learning-hsk3.webp

Hai bìa được tạo bằng công cụ Imagegen tích hợp. Ảnh được tối ưu sang WebP và nhúng vào phần cuối `portal.js` để hiển thị trên máy chủ cục bộ đang chạy.

**Bìa IELTS**

> Use case product-mockup for an existing Vietnamese university learning marketplace. Editorial still life, landscape 4:3. One single realistic premium trade paperback workbook standing on a warm pale ochre tabletop against a warm ivory studio wall, seen at a very slight three-quarter angle with the ENTIRE book visible and ample positive space around it; design centered. Matte rich midnight navy book cover with clean modern cream typography, the exact text IELTS on one line, then PRACTICE beneath it in smaller text. An abstract orange curved route and a calm grid graphic on the bottom half. No other text or logos. Distinctively refined education publisher design, soft directional sunlight, a grounded natural shadow. Warm white and pale sand surroundings with no props, realistic textured paper, intentional editorial photo. Readable silhouette and title at small display sizes. No watermark, no people.

**Bìa HSK 3**

> Use case product-mockup for an existing Vietnamese university learning marketplace. Editorial still life, landscape 4:3. One single realistic modern language course textbook standing upright on a muted pale sage tabletop against a soft sage studio wall, slight three-quarter angle with its ENTIRE book visible and ample positive space around it; design centered. Matte dark pine-green cover with bold readable clean cream text exactly HSK 3, and a simple mint rectangular grid and round warm-tangerine sun motif. No other text or logos. Refined contemporary education publisher design, soft directional light, grounded natural shadow. No other objects, no people, no watermark. The book silhouette and title remain strong at small display sizes. Realistic paper and cover texture.
