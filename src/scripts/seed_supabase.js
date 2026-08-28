const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ================= Mock Data Definitions =================

const defaultGoal = {
  id: 'goal_new_year',
  title: 'Mục tiêu cuối năm 2026',
  target_date: '2026-12-24T23:59:59+07:00',
  start_date: '2026-01-01',
  quote: '"Không phải còn bao lâu, mà là bạn đã đi được bao xa."',
  category: 'Phát triển bản thân',
  icon: '🎯',
  color: '#6366f1',
};

const initialTasks = [
  {
    id: 'task_1',
    title: 'Tập gym 45 phút & uống 2L nước',
    completed: true,
    time: '07:00',
    date: '2026-08-18',
    icon: '⚖️',
    category: 'Cân nặng',
    is_master: false,
  },
  {
    id: 'task_2',
    title: 'Skincare sáng & thoa kem chống nắng',
    completed: true,
    time: '08:00',
    date: '2026-08-18',
    icon: '✨',
    category: 'Da mặt',
    is_master: false,
  },
  {
    id: 'task_3',
    title: 'Ủi áo sơ mi & phối đồ đi làm chỉn chu',
    completed: true,
    time: '08:30',
    date: '2026-08-18',
    icon: '👗',
    category: 'Quần áo',
    is_master: false,
  },
  {
    id: 'task_4',
    title: 'Tẩy tế bào chết body & thoa lotion dưỡng',
    completed: false,
    time: '20:00',
    date: '2026-08-18',
    icon: '🧴',
    category: 'Da body',
    is_master: false,
  },
  {
    id: 'task_5',
    title: 'Dùng tăm nước & thoa mặt nạ ngủ môi',
    completed: false,
    time: '22:00',
    date: '2026-08-18',
    icon: '👄',
    category: 'Răng - Môi',
    is_master: false,
  },
  {
    id: 'task_6',
    title: 'Xịt dưỡng tóc mọc bưởi & sấy mát',
    completed: false,
    time: '22:30',
    date: '2026-08-18',
    icon: '💇‍♀️',
    category: 'Tóc',
    is_master: false,
  },
];

const initialMasterTasks = [
  {
    id: 'master_1',
    title: '1. Cân nặng: Đạt mục tiêu 52kg & duy trì thói quen tập luyện',
    completed: true,
    time: 'Mục tiêu quý',
    date: null,
    icon: '⚖️',
    category: 'Cân nặng',
    is_master: true,
  },
  {
    id: 'master_2',
    title: '2. Da mặt: Da căng bóng, sạch mụn ẩn, nắm vững 3 layout makeup',
    completed: true,
    time: 'Glass Skin',
    date: null,
    icon: '✨',
    category: 'Da mặt',
    is_master: true,
  },
  {
    id: 'master_3',
    title: '3. Da body: Đều màu, mềm mịn không viêm nang lông, chống nắng tốt',
    completed: true,
    time: 'Body Care',
    date: null,
    icon: '🧴',
    category: 'Da body',
    is_master: true,
  },
  {
    id: 'master_4',
    title: '4. Tóc: Phục hồi tóc mềm mượt, sấy phồng chân tóc & kiểu tóc hợp mặt',
    completed: false,
    time: 'Hair Care',
    date: null,
    icon: '💇‍♀️',
    category: 'Tóc',
    is_master: true,
  },
  {
    id: 'master_5',
    title: '5. Răng - Môi: Răng trắng sáng bật 2 tone & môi căng mọng không thâm',
    completed: false,
    time: 'Smile Glow',
    date: null,
    icon: '👄',
    category: 'Răng - Môi',
    is_master: true,
  },
  {
    id: 'master_6',
    title: '6. Quần áo - Giày: Hoàn thiện Tủ đồ Capsule & 30 công thức phối đồ xịn',
    completed: false,
    time: 'Style Guide',
    date: null,
    icon: '👗',
    category: 'Quần áo',
    is_master: true,
  },
];

const initialMasterCategories = [
  {
    id: 'category_weight',
    order_num: 1,
    title: '1. Cân nặng',
    subtitle: 'Theo dõi chỉ số, calo, lịch tập gym & cardio đốt mỡ',
    icon: '⚖️',
    theme_color: 'amber',
    cover_gradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
    summary: 'Mục tiêu giảm mỡ giữ cơ, thâm hụt calo an toàn và duy trì thể lực bền bỉ.',
    notes: `### 🎯 Kế hoạch & Nguyên tắc Cân Nặng:
- **Thâm hụt Calo**: Duy trì deficit 300 - 500 kcal/ngày, không nhịn ăn cực đoan.
- **Tập luyện**: 4 buổi Gym kháng lực (Upper/Lower) + 2 buổi Cardio nhẹ (Đi bộ dốc 30p).
- **Dinh dưỡng**: Đảm bảo nạp đủ 1.5g - 2g Protein / kg thể trọng. Uống tối thiểu 2.5L nước/ngày.
- **Theo dõi**: Cân vào mỗi sáng sau khi thức dậy và đi vệ sinh, ghi lại trung bình tuần.`,
    metric: {
      label: 'Mục tiêu cân nặng',
      current: '58 kg',
      target: '52 kg',
      unit: 'kg',
    },
    subtasks: [
      { id: 'wt_1', text: 'Cân vào sáng sớm & ghi nhận số đo', completed: true, tag: 'Hàng ngày' },
      { id: 'wt_2', text: 'Tập bài kháng lực (Gym/Home workout) 45p', completed: true, tag: 'Tập luyện' },
      { id: 'wt_3', text: 'Đi bộ đạt 8,000 - 10,000 bước chân', completed: false, tag: 'Cardio' },
      { id: 'wt_4', text: 'Ăn đủ lượng đạm & hạn chế đường, đồ ngọt', completed: false, tag: 'Dinh dưỡng' },
      { id: 'wt_5', text: 'Không ăn khuya sau 20:30', completed: false, tag: 'Kỷ luật' },
    ],
    links: [
      {
        id: 'wl_1',
        title: 'Video Bài tập Full Body đốt mỡ tại nhà 20 phút (Pamela Reif / Chloe Ting)',
        url: 'https://www.youtube.com/watch?v=UBMk30rjy0o',
        type: 'youtube',
        platformName: 'YouTube',
        category: 'Nhóm cơ: Toàn thân / Fullbody',
        tags: ['Tại nhà', '20 phút', 'Không dụng cụ', 'Đốt mỡ'],
        description: 'Bài tập cardio & HIIT không dụng cụ cực kỳ hiệu quả',
        createdAt: 1,
      },
      {
        id: 'wl_2',
        title: 'Bài tập siết eo số 11 & săn chắc cơ bụng 10 phút (Core & Abs)',
        url: 'https://www.youtube.com/watch?v=abs_workout',
        type: 'youtube',
        platformName: 'YouTube',
        category: 'Nhóm cơ: Bụng / Core',
        tags: ['Cơ bụng', '10 phút', 'Siết eo', 'Home workout'],
        description: 'Tập trung gập bụng, plank và hollow body hold',
        createdAt: 2,
      },
    ],
  },
  {
    id: 'category_face_skincare_makeup',
    order_num: 2,
    title: '2. Da mặt (Skincare - Makeup)',
    subtitle: 'Quy trình sáng tối, phục hồi hàng rào ẩm & layout makeup',
    icon: '✨',
    theme_color: 'rose',
    cover_gradient: 'from-rose-500/20 via-pink-500/10 to-transparent',
    summary: 'Làn da khỏe căng bóng (Glass skin), sạch mụn ẩn và phong cách makeup trong trẻo.',
    notes: `### 🧴 Quy trình Routine Da Mặt:
#### ☀️ Buổi sáng: Sữa rửa mặt -> Toner -> Vitamin C -> Kem dưỡng -> Kem chống nắng SPF 50+.
#### 🌙 Buổi tối: Tẩy trang -> Sữa rửa mặt -> BHA / Retinol -> Serum B5 -> Kem dưỡng Ceramide.`,
    metric: {
      label: 'Tình trạng da',
      current: 'Đang phục hồi',
      target: 'Căng bóng 100%',
      unit: 'Điểm',
    },
    subtasks: [
      { id: 'fsm_1', text: 'Bôi đủ kem chống nắng trước khi ra ngoài 20p', completed: true, tag: 'Sáng' },
      { id: 'fsm_2', text: 'Tẩy trang kỹ 2 bước (Double Cleansing)', completed: true, tag: 'Tối' },
      { id: 'fsm_3', text: 'Dùng Retinol / BHA đúng lịch xen kẽ', completed: false, tag: 'Treatment' },
    ],
    links: [
      {
        id: 'fsml_1',
        title: 'Video hướng dẫn Skincare khoa học cho da dầu mụn / nhạy cảm',
        url: 'https://www.youtube.com/watch?v=8kYg6kF2B_w',
        type: 'youtube',
        platformName: 'YouTube',
        category: 'Skincare Routine',
        tags: ['Khoa học', 'Da dầu mụn', 'Treatment', 'Bác sĩ'],
        description: 'Bác sĩ da liễu phân tích thành phần & thứ tự bôi đồ',
        createdAt: 1,
      },
    ],
  },
  {
    id: 'category_body_skin',
    order_num: 3,
    title: '3. Da body',
    subtitle: 'Tẩy da chết, dưỡng trắng mịn, mờ thâm & chống nắng toàn thân',
    icon: '🧴',
    theme_color: 'emerald',
    cover_gradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    summary: 'Chăm sóc da toàn thân đều màu, mềm mại không viêm nang lông.',
    notes: `### 🌿 Bí Quyết Body Care Trắng Mịn:
1. Tẩy tế bào chết 2 lần/tuần bằng muối hồng hoặc bã cà phê.
2. Thoa lotion dưỡng ẩm Niacinamide ngay sau khi tắm khi da còn ẩm.
3. Luôn bảo vệ và che chắn chống nắng cẩn thận.`,
    metric: {
      label: 'Độ ẩm & mịn',
      current: '7.5 / 10',
      target: '10 / 10',
      unit: 'Score',
    },
    subtasks: [
      { id: 'bs_1', text: 'Tẩy tế bào chết body 2 lần/tuần (Thứ 3 & Thứ 7)', completed: true, tag: 'Tuần' },
      { id: 'bs_2', text: 'Thoa kem dưỡng thể trắng da ngay sau khi tắm', completed: true, tag: 'Hàng ngày' },
    ],
    links: [],
  },
  {
    id: 'category_hair',
    order_num: 4,
    title: '4. Tóc',
    subtitle: 'Chăm sóc da đầu, ủ tóc bóng mượt, chống rụng & định hình kiểu tóc',
    icon: '💇‍♀️',
    theme_color: 'purple',
    cover_gradient: 'from-purple-500/20 via-indigo-500/10 to-transparent',
    summary: 'Mái tóc chắc khỏe từ chân, bồng bềnh tự nhiên và hợp với dáng mặt.',
    notes: `### 💇‍♀️ Quy trình Nuôi Tóc Chắc Khỏe:
- Tẩy tế bào chết da đầu định kỳ 1 lần/tuần.
- Ủ lạnh phục hồi tóc 20 phút mỗi tuần.
- Thoa serum dưỡng bảo vệ nhiệt trước khi sấy tóc.`,
    metric: {
      label: 'Độ bồng bềnh',
      current: 'Đang phục hồi',
      target: 'Bóng mượt suôn mềm',
      unit: 'Level',
    },
    subtasks: [
      { id: 'hr_1', text: 'Tẩy tế bào chết da đầu / gội sạch sâu định kỳ', completed: true, tag: 'Tuần' },
      { id: 'hr_2', text: 'Ủ phục hồi tóc 20 phút với mặt nạ tóc', completed: false, tag: 'Chuyên sâu' },
    ],
    links: [],
  },
  {
    id: 'category_teeth_lips',
    order_num: 5,
    title: '5. Răng - Môi',
    subtitle: 'Nụ cười sáng tự tin, chỉ nha khoa, tẩy trắng & dưỡng môi căng mọng',
    icon: '👄',
    theme_color: 'red',
    cover_gradient: 'from-red-500/20 via-rose-500/10 to-transparent',
    summary: 'Hàm răng trắng đều sáng bóng, hơi thở thơm mát và đôi môi căng mọng không vân môi.',
    notes: `### 👄 Cẩm nang Chăm Sóc Răng Miệng & Đôi Môi:
- Đánh răng 2 lần/ngày kết hợp chỉ nha khoa và tăm nước.
- Dưỡng môi với mặt nạ ngủ môi và tẩy da chết môi định kỳ.`,
    metric: {
      label: 'Tone răng & Môi',
      current: 'Đang dưỡng trắng',
      target: 'Sáng bật 2 tone',
      unit: 'Tone',
    },
    subtasks: [
      { id: 'tl_1', text: 'Dùng chỉ nha khoa / tăm nước sau bữa ăn', completed: true, tag: 'Hàng ngày' },
      { id: 'tl_2', text: 'Đánh răng đủ 2 phút & cạo lưỡi sạch sẽ', completed: true, tag: 'Sáng & Tối' },
    ],
    links: [],
  },
  {
    id: 'category_outfits_shoes',
    order_num: 6,
    title: '6. Quần áo - Giày',
    subtitle: 'Định hình phong cách, tủ đồ con nhộng (Capsule), mix & match, bảo quản giày',
    icon: '👗',
    theme_color: 'sky',
    cover_gradient: 'from-sky-500/20 via-blue-500/10 to-transparent',
    summary: 'Xây dựng gu thẩm mỹ tinh tế, phối đồ tôn dáng và tự tin trong mọi hoàn cảnh.',
    notes: `### 👗 Cẩm nang Định Hình Phong Cách & Quần Áo:
- Xây dựng tủ đồ Capsule với các item cơ bản tinh tế.
- Áp dụng quy tắc phối tối đa 3 màu chủ đạo trên 1 set đồ.`,
    metric: {
      label: 'Tủ đồ tinh gọn',
      current: '30 món cơ bản',
      target: 'Phối được 50+ outfit',
      unit: 'Sets',
    },
    subtasks: [
      { id: 'os_1', text: 'Lên sẵn outfit cho cả tuần trước vào Chủ Nhật', completed: true, tag: 'Chuẩn bị' },
      { id: 'os_2', text: 'Ủi / là phẳng quần áo trước khi mặc ra ngoài', completed: true, tag: 'Chỉn chu' },
    ],
    links: [],
  },
];

const initialWeightProfile = {
  id: 'default_profile',
  start_weight: 62.0,
  current_weight: 57.0,
  target_weight: 52.0,
  height_cm: 165,
  start_date: '2026-06-01',
  target_date: '2026-12-24',
  unit: 'kg',
};

const initialWeightLogs = [
  { id: 'wl_1', date: '2026-06-01', weight: 62.0, notes: 'Khởi động hành trình glow-up & tập gym' },
  { id: 'wl_2', date: '2026-06-15', weight: 61.2, notes: 'Cắt giảm trà sữa, ăn thâm hụt 300 kcal' },
  { id: 'wl_3', date: '2026-07-01', weight: 60.5, notes: 'Duy trì 4 buổi kháng lực/tuần' },
  { id: 'wl_4', date: '2026-07-15', weight: 59.8, notes: 'Bắt đầu thấy cơ thể nhẹ nhõm và săn chắc hơn' },
  { id: 'wl_5', date: '2026-07-30', weight: 59.0, notes: 'Đi bộ 10,000 bước mỗi ngày' },
  { id: 'wl_6', date: '2026-08-08', weight: 58.2, notes: 'Năng lượng dồi dào, quần áo rộng hơn' },
  { id: 'wl_7', date: '2026-08-15', weight: 57.5, notes: 'Giữ vững nhịp độ cardio dốc và uống đủ 2L nước' },
  { id: 'wl_8', date: '2026-08-18', weight: 57.0, notes: 'Hôm nay: Đã giảm 5kg so với ngày đầu!' },
];

const initialDailyProgress = [
  { id: 'dp_1', date: '2026-08-05', day_label: '05/08', total: 6, completed: 5, rate: 83 },
  { id: 'dp_2', date: '2026-08-06', day_label: '06/08', total: 6, completed: 6, rate: 100 },
  { id: 'dp_3', date: '2026-08-07', day_label: '07/08', total: 6, completed: 4, rate: 67 },
  { id: 'dp_4', date: '2026-08-08', day_label: '08/08', total: 7, completed: 6, rate: 86 },
  { id: 'dp_5', date: '2026-08-09', day_label: '09/08', total: 6, completed: 6, rate: 100 },
  { id: 'dp_6', date: '2026-08-10', day_label: '10/08', total: 6, completed: 5, rate: 83 },
  { id: 'dp_7', date: '2026-08-11', day_label: '11/08', total: 6, completed: 6, rate: 100 },
  { id: 'dp_8', date: '2026-08-12', day_label: '12/08', total: 6, completed: 5, rate: 83 },
  { id: 'dp_9', date: '2026-08-13', day_label: '13/08', total: 7, completed: 7, rate: 100 },
  { id: 'dp_10', date: '2026-08-14', day_label: '14/08', total: 6, completed: 4, rate: 67 },
  { id: 'dp_11', date: '2026-08-15', day_label: '15/08', total: 6, completed: 6, rate: 100 },
  { id: 'dp_12', date: '2026-08-16', day_label: '16/08', total: 6, completed: 5, rate: 83 },
  { id: 'dp_13', date: '2026-08-17', day_label: '17/08', total: 6, completed: 6, rate: 100 },
  { id: 'dp_14', date: '2026-08-18', day_label: 'Hôm nay', total: 6, completed: 4, rate: 67 },
];

const sampleNotifications = [
  {
    id: 'n_1',
    type: 'achievement',
    title: 'Chào mừng bạn đến với MyCountdown!',
    message: 'Hành trình mỗi ngày tốt hơn 1% của bạn đã chính thức khởi động.',
    read: false,
  },
  {
    id: 'n_2',
    type: 'streak',
    title: 'Mục tiêu Cân nặng & Glow-up',
    message: 'Hãy khám phá 6 trang Master Hub kiểu Notion để lên lộ trình chi tiết nhé.',
    read: false,
  },
];

// ================= Execute Sync =================

async function seedDatabase() {
  console.log('🚀 Bắt đầu đồng bộ dữ liệu vào Supabase...');

  // 1. Goals
  console.log('📦 1. Đang đẩy mục tiêu chính (Goals)...');
  const { error: goalErr } = await supabase.from('goals').upsert(defaultGoal);
  if (goalErr) console.warn('   ⚠️ Lỗi đẩy goal:', goalErr.message);
  else console.log('   ✅ Đã đẩy thành công Mục tiêu:', defaultGoal.title);

  // 2. Tasks (Daily + Master)
  console.log('📦 2. Đang đẩy danh sách công việc (Tasks)...');
  const allTasks = [...initialTasks, ...initialMasterTasks];
  for (const t of allTasks) {
    const { error: taskErr } = await supabase.from('tasks').upsert(t);
    if (taskErr) console.warn(`   ⚠️ Lỗi task ${t.id}:`, taskErr.message);
  }
  console.log(`   ✅ Đã đẩy thành công ${allTasks.length} tasks.`);

  // 3. Notifications
  console.log('📦 3. Đang đẩy thông báo (Notifications)...');
  for (const n of sampleNotifications) {
    const { error: nErr } = await supabase.from('notifications').upsert(n);
    if (nErr) console.warn(`   ⚠️ Lỗi notification ${n.id}:`, nErr.message);
  }
  console.log(`   ✅ Đã đẩy thành công ${sampleNotifications.length} thông báo.`);

  // 4. Master Categories
  console.log('📦 4. Đang đẩy 6 Master Categories (Glow-Up Hub)...');
  for (const cat of initialMasterCategories) {
    const { error: catErr } = await supabase.from('master_categories').upsert(cat);
    if (catErr) {
      console.warn(`   ⚠️ Bảng master_categories: ${catErr.message}`);
    } else {
      console.log(`   ✅ Đã đẩy: ${cat.title}`);
    }
  }

  // 5. Weight Profile
  console.log('📦 5. Đang đẩy Hồ sơ cân nặng (Weight Profile)...');
  const { error: wpErr } = await supabase.from('weight_profile').upsert(initialWeightProfile);
  if (wpErr) console.warn('   ⚠️ Bảng weight_profile:', wpErr.message);
  else console.log('   ✅ Đã đẩy thành công Hồ sơ cân nặng.');

  // 6. Weight Logs
  console.log('📦 6. Đang đẩy Lịch sử cân nặng (Weight Logs)...');
  for (const log of initialWeightLogs) {
    const { error: wlErr } = await supabase.from('weight_logs').upsert(log);
    if (wlErr) console.warn(`   ⚠️ Bảng weight_logs (${log.date}):`, wlErr.message);
  }
  console.log(`   ✅ Đã xử lý ${initialWeightLogs.length} mốc nhật ký cân nặng.`);

  // 7. Daily Progress
  console.log('📦 7. Đang đẩy Điểm tiến độ hàng ngày (Daily Progress)...');
  for (const dp of initialDailyProgress) {
    const { error: dpErr } = await supabase.from('daily_progress').upsert(dp);
    if (dpErr) console.warn(`   ⚠️ Bảng daily_progress (${dp.date}):`, dpErr.message);
  }
  console.log(`   ✅ Đã xử lý ${initialDailyProgress.length} điểm tiến độ.`);

  console.log('\n🎉 Hoàn thành phiên đồng bộ dữ liệu vào Supabase!');
}

seedDatabase().catch((err) => {
  console.error('❌ Lỗi quá trình đồng bộ:', err);
  process.exit(1);
});
