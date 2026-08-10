/* ============================================================
   data.js — Central data store for Portfolio CMS
   Provides: PortfolioData.get() / save() / reset() / getDefault()
   ============================================================ */
const PORTFOLIO_KEY = 'portfolio_cms_data';

const DEFAULT_DATA = {
  hero: {
    name: "Nguyễn Minh Khoa",
    greeting: "Xin chào, tôi là",
    tagline: "Tôi xây dựng ứng dụng web <strong>hiệu suất cao</strong>, tập trung vào trải nghiệm người dùng và kiến trúc rõ ràng.",
    phrases: [
      "Full-Stack Developer",
      "React & Node.js Builder",
      "Problem Solver",
      "Open Source Contributor"
    ],
    chips: ["React", "Node.js", "PostgreSQL", "Docker"]
  },

  about: {
    status: "Sẵn sàng cơ hội mới",
    bio: [
      "Tôi là sinh viên năm cuối ngành <strong>Công nghệ Thông tin</strong> tại Đại học Bách Khoa Hà Nội, đam mê xây dựng sản phẩm web từ ý tưởng đến triển khai thực tế.",
      "Với hơn <strong>2 năm</strong> tự học và thực hành, tôi tập trung vào stack <strong>React + Node.js + PostgreSQL</strong> — đủ để hiểu sâu thay vì biết hời hợt nhiều thứ. Tôi thích giải quyết bài toán business thực tế hơn là làm clone tutorial.",
      "Ngoài code, tôi đóng góp vào cộng đồng dev Vietnam, viết blog kỹ thuật và hay đọc RFC / design docs để hiểu \"tại sao\" thay vì chỉ \"làm thế nào\"."
    ],
    stats: [
      { num: "4+",  label: "Dự án thực tế" },
      { num: "2yr", label: "Kinh nghiệm" },
      { num: "3.4", label: "GPA / 4.0" },
      { num: "∞",   label: "Cups of coffee" }
    ]
  },

  skills: [
    {
      title: "Frontend",
      iconType: "code",
      items: [
        { name: "React 18",    primary: true  },
        { name: "TypeScript",  primary: true  },
        { name: "Next.js 14",  primary: false },
        { name: "Zustand",     primary: false },
        { name: "React Query", primary: false },
        { name: "Tailwind CSS",primary: false },
        { name: "Vite",        primary: false }
      ]
    },
    {
      title: "Backend",
      iconType: "server",
      items: [
        { name: "Node.js",         primary: true  },
        { name: "Express",         primary: true  },
        { name: "REST API",        primary: false },
        { name: "WebSocket",       primary: false },
        { name: "JWT Auth",        primary: false },
        { name: "Python (FastAPI)",primary: false }
      ]
    },
    {
      title: "Database",
      iconType: "database",
      items: [
        { name: "PostgreSQL", primary: true  },
        { name: "MongoDB",    primary: false },
        { name: "Redis",      primary: false },
        { name: "Prisma ORM", primary: false },
        { name: "SQL",        primary: false }
      ]
    },
    {
      title: "DevOps & Tools",
      iconType: "box",
      items: [
        { name: "Docker",                  primary: true  },
        { name: "Git & GitHub",            primary: false },
        { name: "CI/CD (GitHub Actions)",  primary: false },
        { name: "Linux",                   primary: false },
        { name: "Nginx",                   primary: false },
        { name: "Vercel / Railway",        primary: false }
      ]
    }
  ],

  projects: [
    {
      id: "shopnest",
      title: "ShopNest — Nền tảng thương mại điện tử",
      desc: "Hệ thống e-commerce đa người bán với real-time inventory, payment gateway (VNPay), và dashboard phân tích doanh thu theo thời gian thực. Phục vụ 200+ đơn hàng/ngày trong giai đoạn beta.",
      filterTags: "fullstack team",
      image: "assets/img/project_ecommerce.jpg",
      stack: ["React","Node.js","PostgreSQL","Redis","Docker","WebSocket"],
      badges: [
        { text: "👥 Nhóm 4 người", type: "team" },
        { text: "Full-Stack",      type: ""     }
      ],
      caseStudy: {
        problem:  "Các shop nhỏ ở Hà Nội quản lý đơn hàng qua Excel, mất nhiều thời gian đối soát.",
        solution: "Xây hệ thống tập trung: quản lý kho real-time qua WebSocket, tự động tạo báo cáo doanh thu.",
        result:   "Giảm 70% thời gian xử lý đơn hàng, 3 shop thử nghiệm đã chuyển sang dùng hoàn toàn."
      },
      github: "https://github.com/minhkhoa-dev/shopnest",
      demo:   "https://shopnest.minhkhoa.dev"
    },
    {
      id: "synctalk",
      title: "SyncTalk — Real-time Chat App",
      desc: "Ứng dụng chat nhóm & riêng tư với khả năng nhắn tin real-time, chia sẻ file, xem trạng thái \"đang gõ\" và thông báo đẩy trình duyệt. Hỗ trợ tối đa 500 concurrent users.",
      filterTags: "fullstack",
      image: "assets/img/project_chat.jpg",
      stack: ["React","Socket.io","Node.js","MongoDB","Redis Pub/Sub"],
      badges: [
        { text: "Full-Stack", type: ""     },
        { text: "👤 Solo",    type: "solo" }
      ],
      caseStudy: {
        problem:  "Học nhóm trên Messenger bị nhiễu, không tách được kênh trao đổi bài và chat thường.",
        solution: "App chat với \"Space\" (nhóm), channel theo chủ đề, pin message và full-text search tin nhắn cũ.",
        result:   "3 lớp học tại BKHN thử nghiệm, ~120 users active. Đo được latency <80ms trên WiFi campus."
      },
      github: "https://github.com/minhkhoa-dev/synctalk",
      demo:   "https://synctalk.minhkhoa.dev"
    },
    {
      id: "flowmind",
      title: "FlowMind — AI-Powered Task Manager",
      desc: "Ứng dụng quản lý công việc tích hợp AI (Gemini API) để tự động phân loại task, gợi ý deadline thực tế dựa trên lịch sử hoàn thành và phát hiện bottleneck trong team.",
      filterTags: "fullstack team",
      image: "assets/img/project_taskflow.jpg",
      stack: ["Next.js","TypeScript","FastAPI","PostgreSQL","Gemini API"],
      badges: [
        { text: "👥 Nhóm 3 người", type: "team" },
        { text: "🤖 AI",           type: "ai"   }
      ],
      caseStudy: {
        problem:  "Team thường đặt deadline lạc quan, dẫn đến overdue liên tục và burnout.",
        solution: "AI phân tích lịch sử task của từng thành viên, gợi ý deadline dựa trên velocity thực tế.",
        result:   "Tỉ lệ hoàn thành task đúng hạn tăng từ 55% → 82% sau 6 tuần sử dụng thực tế."
      },
      github: "https://github.com/minhkhoa-dev/flowmind",
      demo:   "https://flowmind.minhkhoa.dev"
    },
    {
      id: "biterun",
      title: "BiteRun — Food Delivery PWA",
      desc: "Progressive Web App đặt đồ ăn tập trung vào UX mobile-first: tracking đơn hàng real-time trên bản đồ, offline mode, và Lighthouse score 95+. Kết nối với mock backend để demo đầy đủ luồng đặt hàng.",
      filterTags: "frontend",
      image: "assets/img/project_foodapp.jpg",
      stack: ["React","PWA","Leaflet.js","Workbox","Vite"],
      badges: [
        { text: "Frontend", type: ""     },
        { text: "👤 Solo",  type: "solo" }
      ],
      caseStudy: {
        problem:  "Nghiên cứu tại sao các app giao đồ ăn của startup Việt hay bị 1 sao vì \"chậm, lag\".",
        solution: "Tối ưu bundle (code-split), service worker cache aggressive, skeleton screens thay loading spinner.",
        result:   "LCP 1.2s, FID <50ms, CLS 0.02. Lighthouse Performance: 97/100."
      },
      github: "https://github.com/minhkhoa-dev/biterun",
      demo:   "https://biterun.minhkhoa.dev"
    }
  ],

  contact: {
    email:    "minhkhoa.dev@gmail.com",
    github:   "https://github.com/minhkhoa-dev",
    linkedin: "https://linkedin.com/in/minhkhoa-dev"
  }
};

/* ─── Storage errors ─────────────────────────────────────── */
class StorageError extends Error {
  constructor(message, { cause, quotaExceeded = false } = {}) {
    super(message);
    this.name = 'StorageError';
    this.cause = cause;
    this.quotaExceeded = quotaExceeded;
  }
}

const QUOTA_ERROR_NAMES = ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'];

function isQuotaError(err) {
  return !!err && (QUOTA_ERROR_NAMES.includes(err.name) || err.code === 22 || err.code === 1014);
}

/* Access to localStorage itself throws in some privacy modes. */
function getStore() {
  try {
    return window.localStorage;
  } catch (err) {
    throw new StorageError('localStorage không khả dụng trong trình duyệt này.', { cause: err });
  }
}

/* Structural check — a corrupted or outdated payload must not reach the renderer. */
function isValidData(data) {
  return !!data
    && typeof data === 'object'
    && !Array.isArray(data)
    && !!data.hero && typeof data.hero === 'object'
    && !!data.about && typeof data.about === 'object'
    && Array.isArray(data.skills)
    && Array.isArray(data.projects)
    && !!data.contact && typeof data.contact === 'object';
}

/* ─── Public API ─────────────────────────────────────────── */
window.PortfolioData = {
  StorageError,

  /**
   * Returns stored data, falling back to defaults when storage is unreadable
   * or holds an invalid payload. Never throws; failures are reported to the
   * console and to any listener of the `portfoliodata:error` window event.
   */
  get() {
    let raw;
    try {
      raw = getStore().getItem(PORTFOLIO_KEY);
    } catch (err) {
      this.reportError('read', err);
      return this.getDefault();
    }
    if (!raw) return this.getDefault();

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      this.reportError('parse', new StorageError('Dữ liệu đã lưu bị hỏng (JSON không hợp lệ).', { cause: err }));
      return this.getDefault();
    }
    if (!isValidData(parsed)) {
      this.reportError('validate', new StorageError('Dữ liệu đã lưu không đúng cấu trúc — dùng dữ liệu mặc định.'));
      return this.getDefault();
    }
    return parsed;
  },

  /** Persists data. Throws StorageError so callers can surface the failure. */
  save(data) {
    if (!isValidData(data)) {
      throw new StorageError('Dữ liệu không đúng cấu trúc — huỷ lưu để tránh ghi đè bằng dữ liệu hỏng.');
    }
    let serialized;
    try {
      serialized = JSON.stringify(data);
    } catch (err) {
      throw new StorageError('Không thể chuyển dữ liệu sang JSON.', { cause: err });
    }
    try {
      getStore().setItem(PORTFOLIO_KEY, serialized);
    } catch (err) {
      if (isQuotaError(err)) {
        throw new StorageError(
          'Hết dung lượng lưu trữ của trình duyệt. Ảnh upload dạng base64 thường là nguyên nhân — hãy dùng URL ảnh thay vì upload file.',
          { cause: err, quotaExceeded: true }
        );
      }
      throw new StorageError('Không thể lưu dữ liệu vào localStorage.', { cause: err });
    }
  },

  /** Clears stored data. Throws StorageError when removal fails. */
  reset() {
    try {
      getStore().removeItem(PORTFOLIO_KEY);
    } catch (err) {
      throw new StorageError('Không thể xoá dữ liệu đã lưu.', { cause: err });
    }
  },

  getDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  },

  reportError(stage, error) {
    console.error(`[PortfolioData] ${stage} failed:`, error);
    window.dispatchEvent(new CustomEvent('portfoliodata:error', { detail: { stage, error } }));
  }
};
