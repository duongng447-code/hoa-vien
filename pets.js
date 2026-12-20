// pets.js — dữ liệu 34 pet (giữ toàn bộ pet cũ) + bộ kỹ năng riêng
export const PETS = [
  { i:'ga', n:'Gà', c:'wind', ro:'speed', b:'bird', h:70, a:12, d:5, s:8, m:40, co:['#d9a441','#fff3c4','#8a5a1a'], sk:[
    {n:'Mổ Nhanh',k:'dmg',p:1,el:'wind'},
    {n:'Cánh Gió',k:'dmg',p:1.4,el:'wind',cd:1,mp:10,st:{t:'spddown',v:.25,tr:2}},
    {n:'Tiếng Gáy Thức Tỉnh',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:3}},
    {n:'Bão Lông Vũ',k:'dmg',p:2.4,el:'wind',cd:4,mp:40,st:{t:'bleed',v:.12,tr:2}}], ps:'Nhanh nhẹn: +15% tốc độ' },
  { i:'vit', n:'Vịt', c:'water', ro:'support', b:'bird', h:75, a:11, d:5, s:6, m:45, co:['#4a90d9','#bfe4ff','#1f4f8a'], sk:[
    {n:'Mỏ Quạc',k:'dmg',p:1,el:'water'},
    {n:'Sóng Nước',k:'dmg',p:1.35,el:'water',cd:1,mp:10,st:{t:'spddown',v:.2,tr:2}},
    {n:'Vỗ Cánh Mát',k:'heal',p:.2,cd:2,mp:20},
    {n:'Đại Hồng Thủy',k:'dmg',p:2.3,el:'water',cd:4,mp:42,st:{t:'stun',tr:1}}], ps:'Thủy triều: hồi 5% máu mỗi lượt' },
  { i:'meo', n:'Mèo', c:'normal', ro:'speed', b:'beast', h:65, a:13, d:4, s:9, m:40, co:['#8d6e63','#c8a98a','#5d4037'], sk:[
    {n:'Cào Vuốt',k:'dmg',p:1,el:'normal'},
    {n:'Vờn Mồi',k:'dmg',p:1.4,el:'normal',cd:1,mp:10,st:{t:'atkdown',v:.2,tr:2}},
    {n:'Liếm Vết Thương',k:'heal',p:.25,cd:2,mp:20},
    {n:'Cuồng Nộ Mèo',k:'multi',p:1.8,el:'normal',cd:4,mp:40,st:{t:'bleed',v:.1,tr:2}}], ps:'Chín Mạng: né đòn +8%' },
  { i:'cho', n:'Chó', c:'earth', ro:'tank', b:'beast', h:85, a:12, d:6, s:5, m:40, co:['#b98b5a','#e6c89c','#6d4c2f'], sk:[
    {n:'Cắn Mạnh',k:'dmg',p:1,el:'earth'},
    {n:'Sủa Uy Hiếp',k:'debuff',cd:1,mp:10,st:{t:'atkdown',v:.3,tr:3}},
    {n:'Trung Thành',k:'shield',p:.3,cd:2,mp:20},
    {n:'Địa Chấn',k:'dmg',p:2.2,el:'earth',cd:4,mp:40,st:{t:'stun',tr:1}}], ps:'Trung thành: giảm 10% sát thương nhận' },
  { i:'tho', n:'Thỏ', c:'nature', ro:'speed', b:'beast', h:60, a:10, d:4, s:10, m:40, co:['#f0e6d2','#ffffff','#b98b5a'], sk:[
    {n:'Đạp Nhanh',k:'dmg',p:1,el:'nature'},
    {n:'Nhảy Cao',k:'buff',cd:1,mp:10,st:{t:'spdup',v:.4,tr:2}},
    {n:'Cà Rốt Hồi Sinh',k:'heal',p:.25,cd:2,mp:18},
    {n:'Bão Thỏ',k:'multi',p:1.7,el:'nature',cd:4,mp:38}], ps:'Nhanh Nhẹn: +20% tốc độ' },
  { i:'chim', n:'Chim Sẻ', c:'wind', ro:'speed', b:'bird', h:50, a:9, d:3, s:11, m:35, co:['#c9a227','#f2e3a0','#7a5c1a'], sk:[
    {n:'Mổ Nhanh',k:'dmg',p:1,el:'wind'},
    {n:'Lướt Gió',k:'dmg',p:1.3,el:'wind',cd:1,mp:8,st:{t:'spddown',v:.2,tr:1}},
    {n:'Kêu Gọi',k:'buff',cd:2,mp:15,st:{t:'spdup',v:.35,tr:2}},
    {n:'Vũ Điệu Trời',k:'dmg',p:2,el:'wind',cd:3,mp:35}], ps:'Lông Vũ: +10% né' },
  { i:'buom', n:'Bướm', c:'nature', ro:'support', b:'bug', h:45, a:8, d:2, s:10, m:50, co:['#e56b6f','#ffd6e0','#8e3b46'], sk:[
    {n:'Bụi Phấn',k:'dmg',p:1,el:'nature',st:{t:'poison',v:.08,tr:2}},
    {n:'Cánh Hoa',k:'heal',p:.2,cd:1,mp:12},
    {n:'Mộng Ảo',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},
    {n:'Vườn Hoa Vĩnh Cửu',k:'heal',p:.4,cd:4,mp:45}], ps:'Hút Mật: hồi 4% máu mỗi lượt' },
  { i:'ong', n:'Ong', c:'nature', ro:'poison', b:'bug', h:55, a:11, d:3, s:9, m:45, co:['#f4c542','#2b2b2b','#8a5a1a'], sk:[
    {n:'Châm Nọc',k:'dmg',p:1,el:'nature',st:{t:'poison',v:.1,tr:3}},
    {n:'Bay Vòng',k:'dmg',p:1.3,el:'nature',cd:1,mp:10},
    {n:'Bọc Mật',k:'shield',p:.25,cd:2,mp:18},
    {n:'Tổ Ong Cuồng Nộ',k:'multi',p:2,el:'nature',cd:4,mp:40,st:{t:'poison',v:.15,tr:3}}], ps:'Nọc Độc: đòn đánh thường gây độc' },
  { i:'oc', n:'Ốc Sên', c:'earth', ro:'tank', b:'turtle', h:90, a:7, d:8, s:2, m:40, co:['#a1887f','#d7ccc8','#5d4037'], sk:[
    {n:'Va Chạm',k:'dmg',p:1,el:'earth'},
    {n:'Vỏ Chắc',k:'shield',cd:1,mp:10,st:{t:'defup',v:.4,tr:3}},
    {n:'Nhớt Độc',k:'debuff',cd:2,mp:15,st:{t:'poison',v:.1,tr:3}},
    {n:'Núi Ốc',k:'dmg',p:2,el:'earth',cd:4,mp:35}], ps:'Vỏ Cứng: -20% sát thương nhận' },
  { i:'ech', n:'Ếch', c:'water', ro:'control', b:'slime', h:70, a:10, d:5, s:5, m:45, co:['#4caf50','#a5d6a7','#1b5e20'], sk:[
    {n:'Đớp Mồi',k:'dmg',p:1,el:'water'},
    {n:'Lưỡi Dài',k:'dmg',p:1.3,el:'water',cd:1,mp:10,st:{t:'spddown',v:.3,tr:2}},
    {n:'Ộp Ộp',k:'debuff',cd:2,mp:15,st:{t:'stun',tr:1}},
    {n:'Mưa Lớn',k:'dmg',p:2.1,el:'water',cd:4,mp:40}], ps:'Da Ẩm: hồi 6% máu mỗi lượt' },
  { i:'rua', n:'Rùa', c:'water', ro:'tank', b:'turtle', h:100, a:8, d:9, s:2, m:40, co:['#2e7d32','#81c784','#1b5e20'], sk:[
    {n:'Cắn Chậm',k:'dmg',p:1,el:'water'},
    {n:'Mai Rùa',k:'shield',p:.35,cd:1,mp:12},
    {n:'Hồi Sức',k:'heal',p:.15,cd:2,mp:15},
    {n:'Trường Thọ',k:'buff',cd:4,mp:35,st:{t:'defup',v:.5,tr:4}}], ps:'Mai Cứng: +10% phòng thủ' },
  { i:'cuu', n:'Cừu', c:'nature', ro:'support', b:'beast', h:80, a:9, d:6, s:3, m:45, co:['#f5f5f5','#ffffff','#9e9e9e'], sk:[
    {n:'Húc',k:'dmg',p:1,el:'nature'},
    {n:'Len Ấm',k:'heal',p:.2,cd:1,mp:12},
    {n:'Đàn Cừu',k:'buff',cd:2,mp:15,st:{t:'defup',v:.3,tr:3}},
    {n:'Bình Yên Đồng Cỏ',k:'heal',p:.35,cd:4,mp:40}], ps:'Len Ấm: giảm 15% sát thương nhận' },
  { i:'cao', n:'Cáo', c:'fire', ro:'dps', b:'beast', h:105, a:16, d:7, s:7, m:45, co:['#e07a1f','#ffcc80','#8a4b0a'], sk:[
    {n:'Cào Lửa',k:'dmg',p:1,el:'fire',st:{t:'burn',v:.1,tr:2}},
    {n:'Hỏa Cầu',k:'dmg',p:1.5,el:'fire',cd:1,mp:12,st:{t:'burn',v:.12,tr:2}},
    {n:'Ảo Ảnh',k:'buff',cd:2,mp:18,st:{t:'spdup',v:.4,tr:2}},
    {n:'Hồ Ly Bão Lửa',k:'dmg',p:2.5,el:'fire',cd:4,mp:42,st:{t:'burn',v:.15,tr:3}}], ps:'Lửa Ma: +25% sát thương với mục tiêu bị bỏng' },
  { i:'cu', n:'Cú Mèo', c:'dark', ro:'support', b:'bird', h:100, a:15, d:7, s:6, m:50, co:['#5d4037','#a1887f','#2e1d14'], sk:[
    {n:'Móng Vuốt',k:'dmg',p:1,el:'dark'},
    {n:'Tiếng Kêu Đêm',k:'debuff',cd:1,mp:12,st:{t:'atkdown',v:.25,tr:2}},
    {n:'Ánh Nhìn Trăng',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:2}},
    {n:'Bóng Tối Vĩnh Cửu',k:'dmg',p:2.3,el:'dark',cd:4,mp:42,st:{t:'stun',tr:1}}], ps:'Mắt Đêm: tăng 20% chính xác' },
  { i:'dai', n:'Đại Bàng', c:'wind', ro:'dps', b:'bird', h:110, a:18, d:6, s:8, m:45, co:['#795548','#ffe0b2','#3e2723'], sk:[
    {n:'Mổ Sắc',k:'dmg',p:1,el:'wind'},
    {n:'Xé Gió',k:'dmg',p:1.5,el:'wind',cd:1,mp:12,st:{t:'bleed',v:.1,tr:2}},
    {n:'Sải Cánh',k:'buff',cd:2,mp:18,st:{t:'spdup',v:.35,tr:2}},
    {n:'Bão Trên Trời',k:'multi',p:2.2,el:'wind',cd:4,mp:42}], ps:'Chúa Trời: +15% sát thương khi máu > 50%' },
  { i:'soi', n:'Sói', c:'ice', ro:'dps', b:'beast', h:120, a:17, d:8, s:7, m:45, co:['#607d8b','#cfd8dc','#263238'], sk:[
    {n:'Cắn Băng',k:'dmg',p:1,el:'ice',st:{t:'freeze',tr:1}},
    {n:'Vuốt Tuyết',k:'dmg',p:1.5,el:'ice',cd:1,mp:12},
    {n:'Tru Bầy',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.3,tr:3}},
    {n:'Mùa Đông Sói',k:'dmg',p:2.4,el:'ice',cd:4,mp:42,st:{t:'freeze',tr:1}}], ps:'Máu Sói: +10% tốc độ' },
  { i:'gau', n:'Gấu', c:'earth', ro:'tank', b:'beast', h:140, a:16, d:10, s:3, m:40, co:['#795548','#a1887f','#3e2723'], sk:[
    {n:'Tát Gấu',k:'dmg',p:1,el:'earth'},
    {n:'Da Dày',k:'shield',cd:1,mp:12,st:{t:'defup',v:.4,tr:3}},
    {n:'Gầm Vang',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},
    {n:'Địa Chấn Gấu',k:'dmg',p:2.2,el:'earth',cd:4,mp:40,st:{t:'stun',tr:1}}], ps:'Da Gấu: -15% sát thương nhận' },
  { i:'panda', n:'Gấu Trúc', c:'nature', ro:'support', b:'beast', h:135, a:15, d:9, s:3, m:45, co:['#ffffff','#e0e0e0','#212121'], sk:[
    {n:'Vung Trúc',k:'dmg',p:1,el:'nature'},
    {n:'Trúc Xanh',k:'heal',p:.2,cd:1,mp:12},
    {n:'Tre Vững',k:'shield',cd:2,mp:18,st:{t:'defup',v:.35,tr:3}},
    {n:'Rừng Trúc Vĩnh Hằng',k:'heal',p:.4,cd:4,mp:42}], ps:'Ăn Tre: hồi 5% máu mỗi lượt' },
  { i:'sutu', n:'Sư Tử', c:'thunder', ro:'dps', b:'beast', h:130, a:19, d:8, s:6, m:45, co:['#f4a259','#ffd8a8','#8a4b0a'], sk:[
    {n:'Vồ Mồi',k:'dmg',p:1,el:'thunder'},
    {n:'Gầm Sấm',k:'dmg',p:1.5,el:'thunder',cd:1,mp:12,st:{t:'stun',tr:1}},
    {n:'Bờm Vua',k:'buff',cd:2,mp:18,st:{t:'atkup',v:.35,tr:3}},
    {n:'Sư Tử Sấm',k:'dmg',p:2.5,el:'thunder',cd:4,mp:45}], ps:'Vua Đồng Cỏ: +10% chí mạng' },
  { i:'ho', n:'Hổ', c:'fire', ro:'dps', b:'beast', h:125, a:20, d:7, s:7, m:45, co:['#ff7043','#ffccbc','#4e2b1f'], sk:[
    {n:'Vồ Lửa',k:'dmg',p:1,el:'fire'},
    {n:'Móng Vuốt Lửa',k:'dmg',p:1.5,el:'fire',cd:1,mp:12,st:{t:'burn',v:.12,tr:2}},
    {n:'Gầm Hổ',k:'debuff',cd:2,mp:18,st:{t:'defdown',v:.25,tr:2}},
    {n:'Hổ Bão Lửa',k:'multi',p:2.3,el:'fire',cd:4,mp:45}], ps:'Sát Thủ: +20% sát thương khi đối thủ máu < 40%' },
  { i:'kylan', n:'Kỳ Lân', c:'light', ro:'support', b:'beast', h:170, a:25, d:12, s:7, m:55, co:['#fff3e0','#ffe082','#8d6e63'], sk:[
    {n:'Húc Sáng',k:'dmg',p:1,el:'light'},
    {n:'Sừng Ánh Sáng',k:'heal',p:.25,cd:1,mp:15},
    {n:'Hào Quang',k:'shield',cd:2,mp:20,st:{t:'defup',v:.4,tr:3}},
    {n:'Phép Lành Cổ Đại',k:'heal',p:.5,cd:4,mp:50}], ps:'Thánh Kỳ: hồi 8% máu mỗi lượt' },
  { i:'bach', n:'Bạch Tuộc', c:'water', ro:'control', b:'bug', h:160, a:23, d:13, s:5, m:50, co:['#7b1fa2','#ce93d8','#4a148c'], sk:[
    {n:'Vòi Quất',k:'dmg',p:1,el:'water'},
    {n:'Bám Chặt',k:'debuff',cd:1,mp:12,st:{t:'spddown',v:.4,tr:2}},
    {n:'Mực Đen',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},
    {n:'Vực Sâu',k:'dmg',p:2.4,el:'water',cd:4,mp:45,st:{t:'stun',tr:1}}], ps:'Tám Tay: đánh 2 lần' },
  { i:'bocap', n:'Bọ Cạp', c:'dark', ro:'poison', b:'bug', h:150, a:27, d:11, s:6, m:50, co:['#4e342e','#8d6e63','#1b1b1b'], sk:[
    {n:'Đốt Đuôi',k:'dmg',p:1,el:'dark',st:{t:'poison',v:.12,tr:2}},
    {n:'Nọc Độc',k:'dmg',p:1.4,el:'dark',cd:1,mp:12,st:{t:'poison',v:.18,tr:3}},
    {n:'Giáp Kitin',k:'shield',cd:2,mp:18,st:{t:'defup',v:.35,tr:2}},
    {n:'Sa Mạc Chết Chóc',k:'dmg',p:2.4,el:'dark',cd:4,mp:45,st:{t:'poison',v:.2,tr:3}}], ps:'Nọc Chết: độc gây +30% sát thương' },
  { i:'nhen', n:'Nhện', c:'dark', ro:'poison', b:'bug', h:145, a:26, d:10, s:7, m:50, co:['#212121','#616161','#000000'], sk:[
    {n:'Cắn Độc',k:'dmg',p:1,el:'dark',st:{t:'poison',v:.12,tr:2}},
    {n:'Tơ Trói',k:'debuff',cd:1,mp:12,st:{t:'spddown',v:.35,tr:2}},
    {n:'Lưới Bóng',k:'debuff',cd:2,mp:18,st:{t:'atkdown',v:.3,tr:2}},
    {n:'Mạng Nhện Địa Ngục',k:'dmg',p:2.4,el:'dark',cd:4,mp:45,st:{t:'poison',v:.2,tr:3}}], ps:'Tơ Độc: đòn đánh thường có 30% gây độc' },
  // 10 TOP (chỉ Admin cấp)
  { i:'ronglua', n:'Rồng Lửa', c:'fire', ro:'dps', b:'dragon', h:320, a:48, d:24, s:8, m:80, top:1, co:['#d32f2f','#ff8a65','#7f0000'], sk:[
    {n:'Cào Lửa',k:'dmg',p:1,el:'fire',st:{t:'burn',v:.15,tr:3}},
    {n:'Hỏa Cầu',k:'dmg',p:1.6,el:'fire',cd:1,mp:15,st:{t:'burn',v:.18,tr:3}},
    {n:'Hỏa Trụ',k:'dmg',p:1.9,el:'fire',cd:2,mp:25,st:{t:'burn',v:.22,tr:3}},
    {n:'Thiên Hỏa Diệt Thế',k:'dmg',p:3.2,el:'fire',cd:4,mp:60,st:{t:'burn',v:.25,tr:3}}], ps:'Rồng Lửa: +40% sát thương với mục tiêu bị bỏng' },
  { i:'rongbang', n:'Rồng Băng', c:'ice', ro:'control', b:'dragon', h:310, a:46, d:26, s:7, m:80, top:1, co:['#42a5f5','#bbdefb','#0d47a1'], sk:[
    {n:'Băng Trảo',k:'dmg',p:1,el:'ice',st:{t:'freeze',tr:1}},
    {n:'Băng Tiễn',k:'dmg',p:1.6,el:'ice',cd:1,mp:15,st:{t:'freeze',tr:1}},
    {n:'Bão Tuyết',k:'dmg',p:1.9,el:'ice',cd:2,mp:25,st:{t:'spddown',v:.35,tr:3}},
    {n:'Tuyệt Đối Không Gian',k:'dmg',p:3.2,el:'ice',cd:4,mp:60,st:{t:'freeze',tr:2}}], ps:'Rồng Băng: 20% đóng băng đối thủ mỗi đòn' },
  { i:'phuong', n:'Phượng Hoàng', c:'fire', ro:'support', b:'bird', h:280, a:44, d:20, s:9, m:80, top:1, co:['#ff7043','#ffab91','#bf360c'], sk:[
    {n:'Mổ Lửa',k:'dmg',p:1,el:'fire'},
    {n:'Lông Lửa',k:'dmg',p:1.6,el:'fire',cd:1,mp:15},
    {n:'Tái Sinh',k:'heal',p:.35,cd:2,mp:25},
    {n:'Phượng Hoàng Hỏa Vũ',k:'dmg',p:3.0,el:'fire',cd:4,mp:60,st:{t:'burn',v:.25,tr:3}}], ps:'Bất Tử: sống lại 30% máu một lần' },
  { i:'kylanas', n:'Kỳ Lân Ánh Sáng', c:'light', ro:'support', b:'beast', h:260, a:40, d:22, s:9, m:80, top:1, co:['#fff8e1','#ffe082','#8d6e63'], sk:[
    {n:'Sừng Sáng',k:'dmg',p:1,el:'light'},
    {n:'Phép Lành',k:'heal',p:.3,cd:1,mp:15},
    {n:'Khiên Thánh',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},
    {n:'Ánh Sáng Vĩnh Cửu',k:'dmg',p:3.0,el:'light',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'Ánh Sáng: hồi 10% máu mỗi lượt' },
  { i:'dabay', n:'Đại Bàng Sấm Sét', c:'thunder', ro:'dps', b:'bird', h:250, a:43, d:18, s:10, m:75, top:1, co:['#ffd54f','#fff59d','#f57f17'], sk:[
    {n:'Điện Kích',k:'dmg',p:1,el:'thunder'},
    {n:'Lôi Cầu',k:'dmg',p:1.6,el:'thunder',cd:1,mp:15},
    {n:'Sét Liên Hoàn',k:'multi',p:2.0,el:'thunder',cd:2,mp:25},
    {n:'Thiên Lôi Giáng Thế',k:'dmg',p:3.4,el:'thunder',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'Sấm Sét: +25% tốc độ hành động' },
  { i:'sutuv', n:'Sư Tử Vương', c:'thunder', ro:'tank', b:'beast', h:300, a:42, d:22, s:6, m:70, top:1, co:['#ffb74d','#ffe0b2','#e65100'], sk:[
    {n:'Vồ Sấm',k:'dmg',p:1,el:'thunder'},
    {n:'Gầm Sét',k:'debuff',cd:1,mp:15,st:{t:'stun',tr:1}},
    {n:'Bờm Vua',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},
    {n:'Sư Tử Vạn Lôi',k:'dmg',p:3.0,el:'thunder',cd:4,mp:60}], ps:'Vương Giả: -20% sát thương nhận' },
  { i:'honanh', n:'Hổ Nanh Kiếm', c:'ice', ro:'dps', b:'beast', h:290, a:45, d:19, s:7, m:75, top:1, co:['#b0bec5','#eceff1','#37474f'], sk:[
    {n:'Cắn Răng Kiếm',k:'dmg',p:1,el:'ice'},
    {n:'Nanh Băng',k:'dmg',p:1.6,el:'ice',cd:1,mp:15,st:{t:'bleed',v:.15,tr:3}},
    {n:'Vồ Băng',k:'dmg',p:1.9,el:'ice',cd:2,mp:25,st:{t:'freeze',tr:1}},
    {n:'Băng Hà Vĩnh Cửu',k:'multi',p:2.6,el:'ice',cd:4,mp:60}], ps:'Nanh Kiếm: +25% sát thương chí mạng' },
  { i:'gautr', n:'Gấu Trúc Băng', c:'ice', ro:'tank', b:'beast', h:310, a:38, d:24, s:5, m:70, top:1, co:['#e0f7fa','#ffffff','#006064'], sk:[
    {n:'Đấm Băng',k:'dmg',p:1,el:'ice'},
    {n:'Trúc Băng',k:'shield',p:.4,cd:1,mp:15,st:{t:'defup',v:.4,tr:3}},
    {n:'Hơi Lạnh',k:'debuff',cd:2,mp:25,st:{t:'spddown',v:.4,tr:3}},
    {n:'Rừng Trúc Đóng Băng',k:'heal',p:.4,cd:4,mp:60}], ps:'Gấu Băng: -25% sát thương nhận' },
  { i:'khung', n:'Khủng Long Cổ Đại', c:'earth', ro:'tank', b:'dragon', h:330, a:41, d:23, s:5, m:70, top:1, co:['#6d4c41','#a1887f','#3e2723'], sk:[
    {n:'Đuôi Quật',k:'dmg',p:1,el:'earth'},
    {n:'Húc Đất',k:'dmg',p:1.6,el:'earth',cd:1,mp:15,st:{t:'stun',tr:1}},
    {n:'Da Khủng Long',k:'shield',p:.4,cd:2,mp:25,st:{t:'defup',v:.5,tr:3}},
    {n:'Tuyệt Diệt Cổ Đại',k:'dmg',p:3.0,el:'earth',cd:4,mp:60}], ps:'Cổ Đại: +20% máu tối đa' },
  { i:'congvg', n:'Công Hoàng Gia', c:'light', ro:'dps', b:'bird', h:240, a:39, d:17, s:8, m:75, top:1, co:['#26c6da','#b2ebf2','#006064'], sk:[
    {n:'Mổ Ánh Sáng',k:'dmg',p:1,el:'light'},
    {n:'Xòe Đuôi',k:'buff',cd:1,mp:15,st:{t:'atkup',v:.4,tr:3}},
    {n:'Lông Công',k:'multi',p:2.0,el:'light',cd:2,mp:25},
    {n:'Vũ Điệu Hoàng Gia',k:'dmg',p:3.0,el:'light',cd:4,mp:60,st:{t:'stun',tr:1}}], ps:'Hoàng Gia: +20% tốc độ' }
];
export const PET_BY = id => PETS.find(p => p.i === id);
export const PET_GACHA = PETS.filter(p => !p.top);
