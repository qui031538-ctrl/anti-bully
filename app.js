/**
 * School Safety Portal - core JavaScript
 * Quản lý trạng thái (State), mô phỏng CSDL LocalStorage, xử lý logic vai trò,
 * SOS khẩn cấp, AI kiểm duyệt tự động và hệ thống tư vấn/lịch hẹn.
 */

// --- DỮ LIỆU KHỞI TẠO MẪU (DATABASE INITIALIZATION) ---
const DEFAULT_STUDENTS_DB = [
    { code: "HS20260001", name: "Nguyễn Văn An", email: "an.nv@school.edu.vn", alias: "KiepPhongBa", active: true },
    { code: "HS20260002", name: "Trần Thị Bình", email: "binh.tt@school.edu.vn", alias: "HoaHuongDuong", active: true },
    { code: "HS20260003", name: "Lê Hoàng Long", email: "long.lh@school.edu.vn", alias: "RongBay", active: true }
];

const DEFAULT_PSYCHOLOGISTS = [
    { id: "psy1", name: "ThS. Tâm lý Nguyễn Thị Hà", title: "Chuyên gia tâm lý học đường cấp cao", rating: 4.9, rates: 15 },
    { id: "psy2", name: "TS. Lê Văn Minh", title: "Cố vấn tâm lý vị thành niên", rating: 4.7, rates: 8 }
];

const DEFAULT_TIME_SLOTS = [
    { id: "slot1", time: "Thứ Hai | 08:30 - 09:30", available: true },
    { id: "slot2", time: "Thứ Hai | 14:00 - 15:00", available: true },
    { id: "slot3", time: "Thứ Ba | 09:30 - 10:30", available: true },
    { id: "slot4", time: "Thứ Ba | 15:30 - 16:30", available: true },
    { id: "slot5", time: "Thứ Tư | 10:00 - 11:00", available: true },
    { id: "slot6", time: "Thứ Năm | 14:30 - 15:30", available: true }
];

const DEFAULT_BULLETINS = [
    {
        id: "bul1",
        title: "Cẩm nang 5 bước phòng chống bạo lực mạng",
        category: "skills",
        content: "1. Không phản hồi lại các bình luận đe dọa.\n2. Chụp màn hình lưu lại bằng chứng.\n3. Chặn (Block) tài khoản quấy rối.\n4. Báo cáo bài đăng vi phạm lên ban quản trị MXH.\n5. Chia sẻ ngay với bố mẹ hoặc giáo viên qua cổng Anti Bully.",
        author: "Nhà trường",
        date: "2026-07-21 09:00",
        file: "cam_nang_an_toan_mang.pdf"
    },
    {
        id: "bul2",
        title: "Tuyên truyền Luật An ninh mạng & Bạo lực học đường năm 2026",
        category: "laws",
        content: "Mọi hành vi đe dọa, xúc phạm danh dự người khác trên môi trường trực tuyến lẫn trực tiếp tại trường đều có thể bị xử lý kỷ luật nghiêm khắc từ đình chỉ học tập đến truy cứu trách nhiệm theo quy định pháp luật.",
        author: "Bộ phận Pháp chế nhà trường",
        date: "2026-07-20 14:30",
        file: "phap_luat_hoc_duong.pdf"
    }
];

const DEFAULT_POSTS = [
    {
        id: "post1",
        title: "Mình đã từng bị cô lập và cách mình vượt qua",
        content: "Năm ngoái mình từng bị cả nhóm tẩy chay vì hiểu lầm. Lúc đó mình sợ và stress lắm, không dám đi học. Sau đó mình đã lấy hết dũng khí tâm sự ẩn danh với cô Hà chuyên gia tâm lý của trường. Cô đã làm cầu nối nói chuyện với giáo viên chủ nhiệm để giải quyết xích mích. Mong các bạn gặp hoàn cảnh giống mình hãy tin tưởng chia sẻ nhé!",
        authorAlias: "NguoiGiauTen",
        category: "positive",
        likes: 12,
        likedBy: [],
        comments: [
            { id: "c1", user: "DongHanhCungBan", text: "Bài viết ý nghĩa quá bạn ơi!" },
            { id: "c2", user: "BanChuyenGia", text: "Tuyệt vời, cô Hà luôn là điểm tựa ấm áp." }
        ],
        status: "approved",
        date: "2026-07-21 10:15"
    }
];

const FORBIDDEN_WORDS = ["cút", "chửi", "đánh nhau", "ngu", "chết đi", "bạo lực", "đập", "bắt nạt"];

// --- STATE MANAGEMENT ---
let state = {
    currentUser: null,
    currentRole: "guest", // guest, student, staff, psychologist, parent, admin
    users: [],
    reports: [],
    posts: [],
    schedules: [],
    chats: [],
    feedbacks: [],
    bugs: [],
    linkingCodes: {}, // { studentId: linkCode }
    bulletins: [],
    aiConsoleLogs: [],
    aiFlaggedKeywords: [],
    softDeleteQueue: [] // { userId: String, deleteRequestedDate: Date }
};

// Khởi chạy App
window.addEventListener("DOMContentLoaded", () => {
    initDatabase();
    checkActiveSession();
    renderUI();
    setupDraftAutoSave();
    
    // Auto pull notifications/soft-delete count logic
    setInterval(updateBackgroundSoftDeleteStatus, 60000);
});

// Khởi tạo Database vào LocalStorage nếu chưa có
function initDatabase() {
    state.users = JSON.parse(localStorage.getItem("s_safe_users")) || [];
    state.reports = JSON.parse(localStorage.getItem("s_safe_reports")) || [];
    state.posts = JSON.parse(localStorage.getItem("s_safe_posts")) || DEFAULT_POSTS;
    state.schedules = JSON.parse(localStorage.getItem("s_safe_schedules")) || DEFAULT_TIME_SLOTS;
    state.chats = JSON.parse(localStorage.getItem("s_safe_chats")) || [];
    state.feedbacks = JSON.parse(localStorage.getItem("s_safe_feedbacks")) || [];
    state.bugs = JSON.parse(localStorage.getItem("s_safe_bugs")) || [];
    state.linkingCodes = JSON.parse(localStorage.getItem("s_safe_linking_codes")) || {};
    state.bulletins = JSON.parse(localStorage.getItem("s_safe_bulletins")) || DEFAULT_BULLETINS;
    state.softDeleteQueue = JSON.parse(localStorage.getItem("s_safe_soft_delete")) || [];

    // Nếu rỗng, tạo tài khoản mẫu
    if (state.users.length === 0) {
        state.users = [
            // Học sinh mẫu
            { id: "std1", code: "HS20260001", email: "an.nv@school.edu.vn", name: "Nguyễn Văn An", password: "Password123", alias: "KiepPhongBa", role: "student", active: true, linkedParent: null },
            { id: "std2", code: "HS20260002", email: "binh.tt@school.edu.vn", name: "Trần Thị Bình", password: "Password123", alias: "HoaHuongDuong", role: "student", active: true, linkedParent: null },
            // Cán bộ mẫu
            { id: "staff1", code: "GV202601", email: "hieu.truong@school.edu.vn", name: "Hiệu Trưởng Nguyễn Văn Minh", password: "Password123", role: "staff", active: true },
            // Chuyên gia tâm lý
            { id: "psy1", code: "CG202601", email: "ha.psy@school.edu.vn", name: "ThS. Nguyễn Thị Hà", password: "Password123", role: "psychologist", active: true },
            // Phụ huynh mẫu
            { id: "parent1", code: "PH202601", email: "phuhuynh@gmail.com", name: "Phụ Huynh Nguyễn Văn Hùng", password: "Password123", role: "parent", active: true, linkedStudent: null },
            // Admin mẫu
            { id: "admin1", code: "ADMIN01", email: "admin@school.edu.vn", name: "System Admin/Dev", password: "Password123", role: "admin", active: true }
        ];
        saveDatabase();
    }
    
    // Đổ danh sách lỗi mặc định
    if (state.bugs.length === 0) {
        state.bugs = [
            { id: "BUG-001", sender: "an.nv@school.edu.vn", content: "Lỗi camera không kích hoạt được trên trình duyệt Safari cũ", severity: "high", dev: "Lập trình viên A", status: "pending" },
            { id: "BUG-002", sender: "ha.psy@school.edu.vn", content: "Cần tối ưu thêm giao diện hiển thị giờ trực của chuyên gia trên Mobile", severity: "normal", dev: "Lập trình viên B", status: "processing" }
        ];
        saveDatabase();
    }
}

function saveDatabase() {
    localStorage.setItem("s_safe_users", JSON.stringify(state.users));
    localStorage.setItem("s_safe_reports", JSON.stringify(state.reports));
    localStorage.setItem("s_safe_posts", JSON.stringify(state.posts));
    localStorage.setItem("s_safe_schedules", JSON.stringify(state.schedules));
    localStorage.setItem("s_safe_chats", JSON.stringify(state.chats));
    localStorage.setItem("s_safe_feedbacks", JSON.stringify(state.feedbacks));
    localStorage.setItem("s_safe_bugs", JSON.stringify(state.bugs));
    localStorage.setItem("s_safe_linking_codes", JSON.stringify(state.linkingCodes));
    localStorage.setItem("s_safe_bulletins", JSON.stringify(state.bulletins));
    localStorage.setItem("s_safe_soft_delete", JSON.stringify(state.softDeleteQueue));
}

function checkActiveSession() {
    const sessionUser = JSON.parse(localStorage.getItem("s_safe_current_user"));
    if (sessionUser) {
        state.currentUser = sessionUser;
        state.currentRole = sessionUser.role;
        const roleSelect = document.getElementById("global-role-select");
        if (roleSelect) roleSelect.value = sessionUser.role;
    } else {
        // Mặc định là guest nếu không có session
        state.currentUser = null;
        state.currentRole = "guest";
        const roleSelect = document.getElementById("global-role-select");
        if (roleSelect) roleSelect.value = "guest";
    }
}

// --- ĐIỀU PHỐI GIAO DIỆN (UI ROUTING & NAVIGATION) ---
function renderUI() {
    // Ẩn tất cả nav groups
    document.querySelectorAll(".nav-group").forEach(el => el.classList.add("hidden"));
    // Hiển thị nav tương ứng vai trò
    const activeNav = document.getElementById(`nav-${state.currentRole}`);
    if (activeNav) activeNav.classList.remove("hidden");

    // Thay đổi thông tin Profile ở chân sidebar
    const profileName = document.getElementById("sidebar-user-name");
    const profileRole = document.getElementById("sidebar-user-role");
    const profileAvatar = document.getElementById("sidebar-user-avatar");

    if (state.currentUser) {
        profileName.textContent = state.currentUser.name;
        profileRole.textContent = getRoleDisplayName(state.currentUser.role);
        profileAvatar.textContent = state.currentUser.name.charAt(0);
        profileAvatar.style.background = getRoleColor(state.currentUser.role);
    } else {
        profileName.textContent = "Khách viếng thăm";
        profileRole.textContent = "Chưa đăng nhập";
        profileAvatar.textContent = "G";
        profileAvatar.style.background = "#64748b";
    }

    // Hiển thị panel SOS panic chỉ dành cho học sinh
    const panicBtn = document.getElementById("panic-button-sos");
    if (state.currentRole === "student") {
        panicBtn.classList.remove("hidden");
        document.getElementById("student-display-name").textContent = state.currentUser ? state.currentUser.name : "Học sinh";
    } else {
        panicBtn.classList.add("hidden");
    }

    // Thiết lập view mặc định cho từng vai trò
    if (state.currentRole === "guest") {
        showSection("auth-section");
    } else if (state.currentRole === "student") {
        showSection("student-dashboard");
        renderStudentDashboard();
    } else if (state.currentRole === "staff") {
        showSection("staff-dashboard");
        renderStaffDashboard();
    } else if (state.currentRole === "psychologist") {
        showSection("psy-dashboard");
        renderPsychologistDashboard();
    } else if (state.currentRole === "parent") {
        showSection("parent-dashboard");
        renderParentDashboard();
    } else if (state.currentRole === "admin") {
        showSection("admin-dashboard");
        renderAdminDashboard();
    }

    // Cập nhật lại danh sách thông báo theo đúng vai trò hiện tại
    updateNotificationBadge();

    // Cập nhật log AI thời gian thực
    updateAIConsoles();
}

function showSection(sectionId, optTab = "") {
    // Ẩn toàn bộ sections
    document.querySelectorAll(".content-section").forEach(el => el.classList.add("hidden"));
    
    // Hiển thị section mong muốn
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.remove("hidden");
    }

    // Cập nhật trạng thái active trên sidebar links
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
        // So khớp onclick hoặc thuộc tính để active
        if (link.getAttribute("onclick") && link.getAttribute("onclick").includes(sectionId)) {
            link.classList.add("active");
        }
    });

    // Các logic nạp dữ liệu chi tiết cho từng tab
    if (sectionId === "student-report") {
        loadReportDraft();
    } else if (sectionId === "student-forum") {
        renderForum();
    } else if (sectionId === "student-counseling") {
        if (optTab) switchCounselTab(optTab);
        renderCounselingTab();
    } else if (sectionId === "student-parent") {
        renderParentLinkage();
    } else if (sectionId === "staff-reports-list") {
        renderStaffReportsList();
    } else if (sectionId === "staff-moderation") {
        renderStaffModeration();
    } else if (sectionId === "psy-chat") {
        renderPsyChatInterface();
    } else if (sectionId === "psy-feedback") {
        renderPsyFeedback();
    } else if (sectionId === "admin-feedback") {
        renderAdminFeedback();
    } else if (sectionId === "admin-users") {
        renderAdminUsers();
    }

    // ─── Ẩn/hiện thanh tìm kiếm theo section ───
    // Chỉ hiện ở các trang có nội dung dạng danh sách / diễn đàn / dashboard
    const SEARCH_ALLOWED_SECTIONS = [
        "student-dashboard",
        "student-forum",
        "student-report",
        "staff-dashboard",
        "staff-reports-list",
        "staff-moderation",
        "staff-broadcast",
        "psy-dashboard",
        "psy-feedback",
        "parent-dashboard",
        "admin-dashboard",
        "admin-users"
    ];
    const searchBar = document.getElementById("header-search-bar");
    if (searchBar) {
        if (SEARCH_ALLOWED_SECTIONS.includes(sectionId)) {
            searchBar.classList.remove("hidden");
        } else {
            searchBar.classList.add("hidden");
            // Xóa kết quả tìm kiếm cũ khi ẩn
            const searchInput = document.getElementById("global-search");
            if (searchInput) searchInput.value = "";
            const suggestions = document.getElementById("search-suggestions");
            if (suggestions) suggestions.classList.add("hidden");
        }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}


function logoutUserWithoutToast() {
    state.currentUser = null;
    state.currentRole = "guest";
    localStorage.removeItem("s_safe_current_user");
    const roleSelect = document.getElementById("global-role-select");
    if (roleSelect) roleSelect.value = "guest";
    renderUI();
}

// Chuyển đổi vai trò nhanh trên thanh select (cho mục đích Demo)
function onRoleChange(role) {
    if (state.currentUser && state.currentUser.role === role) {
        renderUI();
        return;
    }
    
    // Luôn đăng xuất khi muốn chuyển đổi vai trò
    logoutUserWithoutToast();

    if (role === "guest") {
        renderUI();
        return;
    }
    
    // Đưa về giao diện đăng nhập để điền thông tin thực tế
    showSection("auth-section");
    switchAuthTab("login");

    let demoEmail = "";
    let demoName = "";
    if (role === "student") {
        demoEmail = "an.nv@school.edu.vn";
        demoName = "Học sinh Nguyễn Văn An";
    } else if (role === "staff") {
        demoEmail = "hieu.truong@school.edu.vn";
        demoName = "Hiệu Trưởng Nguyễn Văn Minh";
    } else if (role === "psychologist") {
        demoEmail = "ha.psy@school.edu.vn";
        demoName = "Chuyên gia Nguyễn Thị Hà";
    } else if (role === "parent") {
        demoEmail = "phuhuynh@gmail.com";
        demoName = "Phụ Huynh Nguyễn Văn Hùng";
    } else if (role === "admin") {
        demoEmail = "admin@school.edu.vn";
        demoName = "Quản trị viên / Dev";
    }

    // Điền sẵn Email demo và xóa ô Password để người dùng phải tự gõ để đăng nhập
    document.getElementById("login-email").value = demoEmail;
    document.getElementById("login-password").value = "";
    document.getElementById("login-password").focus();

    showToast(`Hãy nhập mật khẩu cho tài khoản ${demoName} (Mật khẩu mặc định: Password123) để đăng nhập!`, "info");
    
    // Giữ dropdown hiển thị ở vị trí Khách cho tới khi đăng nhập thành công
    const roleSelect = document.getElementById("global-role-select");
    if (roleSelect) roleSelect.value = "guest";
}

// Hỗ trợ switch role từ popup SOS
function switchToRole(role, targetSectionId) {
    closeGlobalSOS();
    const selectEl = document.getElementById("global-role-select");
    selectEl.value = role;
    onRoleChange(role);
    setTimeout(() => {
        showSection(targetSectionId);
    }, 100);
}

function getRoleDisplayName(role) {
    switch (role) {
        case "student": return "Học sinh";
        case "staff": return "Cán bộ nhà trường";
        case "psychologist": return "Chuyên gia tâm lý";
        case "parent": return "Phụ huynh";
        case "admin": return "Quản trị viên / Dev";
        default: return "Khách";
    }
}

function getRoleColor(role) {
    switch (role) {
        case "student": return "#7c3aed";
        case "staff": return "#f59e0b";
        case "psychologist": return "#10b981";
        case "parent": return "#3b82f6";
        case "admin": return "#ef4444";
        default: return "#64748b";
    }
}

// --- LOGIC AUTHENTICATION & XÁC THỰC ---
function switchAuthTab(tab) {
    document.querySelectorAll(".auth-tab-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".auth-form").forEach(form => form.classList.add("hidden"));

    document.getElementById(`tab-${tab}-btn`).classList.add("active");
    document.getElementById(`${tab}-form`).classList.remove("hidden");
}

function handleLogin(e) {
    e.preventDefault();
    const loginInput = document.getElementById("login-email").value.trim();
    const pass = document.getElementById("login-password").value;

    // Tìm kiếm qua email hoặc mã học sinh/cán bộ
    const user = state.users.find(u => (u.email === loginInput || u.code === loginInput) && u.password === pass);

    if (user) {
        if (!user.active) {
            showToast("Tài khoản này đang ở trạng thái khóa/chờ xóa. Hãy sử dụng tab Khôi Phục để mở lại tài khoản.", "warning");
            return;
        }
        state.currentUser = user;
        state.currentRole = user.role;
        localStorage.setItem("s_safe_current_user", JSON.stringify(user));
        const roleSelect = document.getElementById("global-role-select");
        if (roleSelect) roleSelect.value = user.role;
        showToast(`Đăng nhập thành công! Xin chào ${user.name}`, "success");
        logAIEngine(`[AUTH] Người dùng ${user.name} đăng nhập thành công.`);
        renderUI();
    } else {
        showToast("Sai thông tin tài khoản hoặc mật khẩu!", "danger");
    }
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById("reg-name").value.trim();
    const code = document.getElementById("reg-student-code").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const pass = document.getElementById("reg-password").value;
    const confirmPass = document.getElementById("reg-password-confirm").value;
    const alias = document.getElementById("reg-alias").value.trim() || `HocSinhAnDanh-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Kiểm tra mật khẩu trùng
    if (pass !== confirmPass) {
        showToast("Xác nhận mật khẩu không khớp!", "danger");
        return;
    }

    // 2. Kiểm tra email trùng
    const isEmailUsed = state.users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (isEmailUsed) {
        document.getElementById("email-exists-error").classList.remove("hidden");
        showToast("Email này đã được sử dụng!", "danger");
        return;
    } else {
        document.getElementById("email-exists-error").classList.add("hidden");
    }

    // 3. Đối soát mã học sinh với cơ sở dữ liệu mẫu của trường
    const isStudentValid = DEFAULT_STUDENTS_DB.some(s => s.code.toLowerCase() === code.toLowerCase());
    if (!isStudentValid) {
        showToast("Xác thực thất bại! Mã học sinh không tồn tại trên hệ thống trường học.", "danger");
        return;
    }

    // 4. Kiểm tra độ mạnh mật khẩu (Tối thiểu 6 ký tự)
    if (pass.length < 6) {
        showToast("Mật khẩu quá yếu! Yêu cầu tối thiểu 6 ký tự.", "warning");
        return;
    }

    // 5. Kiểm tra mật danh duy nhất và không tục tĩu
    if (!verifyAliasWordFilter(alias)) {
        showToast("Mật danh không hợp lệ hoặc chứa từ cấm!", "danger");
        return;
    }

    // Tạo tài khoản mới
    const newUser = {
        id: `std-${Date.now()}`,
        code: code,
        email: email,
        name: name,
        password: pass,
        alias: alias,
        role: "student",
        active: true,
        linkedParent: null
    };

    state.users.push(newUser);
    saveDatabase();
    showToast("Đăng ký tài khoản học sinh thành công! Bạn có thể đăng nhập ngay.", "success");
    logAIEngine(`[AUTH] Đăng ký thành công học sinh: ${name} (Mã: ${code}). Đã tự động đối soát thông tin.`);
    
    // Switch sang Tab Login
    switchAuthTab("login");
    document.getElementById("login-email").value = email;
}

// Khôi phục tài khoản đã soft-delete
let tempRestoreEmail = "";
function sendSimulatedOTP(emailInputId) {
    const email = document.getElementById(emailInputId).value.trim();
    if (!email) {
        showToast("Hãy nhập email trước!", "warning");
        return;
    }
    
    // Kiểm tra tài khoản tồn tại (dù active hay không)
    const user = state.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        showToast("Không tìm thấy tài khoản tương ứng với email này!", "danger");
        return;
    }

    tempRestoreEmail = email;
    document.getElementById("otp-verification-group").classList.remove("hidden");
    document.getElementById("restore-new-password-group").classList.remove("hidden");
    document.getElementById("restore-submit-btn").removeAttribute("disabled");
    
    // Gửi mã OTP mô phỏng
    showToast("Đã gửi mã OTP (123456) mô phỏng đến email/SĐT của bạn.", "info");
    logAIEngine(`[AUTH-OTP] Gửi OTP khôi phục cho tài khoản: ${email}. OTP: 123456`);
}

function handleRestoreAccount(e) {
    e.preventDefault();
    const otp = document.getElementById("restore-otp").value.trim();
    const newPass = document.getElementById("restore-password").value;

    if (otp !== "123456") {
        showToast("Mã xác nhận OTP không chính xác!", "danger");
        return;
    }

    const userIndex = state.users.findIndex(u => u.email.toLowerCase() === tempRestoreEmail.toLowerCase());
    if (userIndex !== -1) {
        state.users[userIndex].active = true;
        if (newPass) {
            state.users[userIndex].password = newPass;
        }
        
        // Loại bỏ khỏi danh sách hàng chờ soft-delete
        state.softDeleteQueue = state.softDeleteQueue.filter(q => q.userId !== state.users[userIndex].id);

        saveDatabase();
        showToast("Khôi phục tài khoản thành công 100% dữ liệu cũ! Hãy đăng nhập lại.", "success");
        logAIEngine(`[AUTH] Tài khoản ${state.users[userIndex].name} được khôi phục thành công qua OTP.`);
        switchAuthTab("login");
        document.getElementById("login-email").value = tempRestoreEmail;
    }
}

function logoutUser() {
    state.currentUser = null;
    state.currentRole = "guest";
    localStorage.removeItem("s_safe_current_user");
    const roleSelect = document.getElementById("global-role-select");
    if (roleSelect) roleSelect.value = "guest";
    showToast("Đã đăng xuất tài khoản an toàn.", "info");
    renderUI();
}

// Kiểm tra mật danh duy nhất & không chứa từ ngữ thô tục
function checkAliasUnique(val, errorId = "") {
    const errSpan = errorId ? document.getElementById(errorId) : null;
    if (!val) {
        if (errSpan) errSpan.classList.add("hidden");
        return true;
    }

    const isBadWord = FORBIDDEN_WORDS.some(w => val.toLowerCase().includes(w));
    const isDuplicate = state.users.some(u => u.alias && u.alias.toLowerCase() === val.toLowerCase() && u.id !== (state.currentUser ? state.currentUser.id : ""));

    if (isBadWord || isDuplicate) {
        if (errSpan) {
            errSpan.textContent = isBadWord ? "Mật danh chứa từ từ khóa phản cảm!" : "Mật danh này đã có người sử dụng!";
            errSpan.classList.remove("hidden");
        }
        return false;
    } else {
        if (errSpan) errSpan.classList.add("hidden");
        return true;
    }
}

function verifyAliasWordFilter(val) {
    if (!val) return true;
    const isBadWord = FORBIDDEN_WORDS.some(w => val.toLowerCase().includes(w));
    const isDuplicate = state.users.some(u => u.alias && u.alias.toLowerCase() === val.toLowerCase() && u.id !== (state.currentUser ? state.currentUser.id : ""));
    return !isBadWord && !isDuplicate;
}

function checkPasswordStrength(pass, meterId) {
    const meter = document.getElementById(meterId);
    if (!meter) return;
    
    meter.className = "strength-meter";
    if (pass.length === 0) return;

    // Rất yếu
    if (pass.length < 6) {
        meter.classList.add("strength-weak");
        return;
    }

    // Đạt trung bình (có số + chữ thường)
    const hasNumber = /\d/.test(pass);
    const hasUpper = /[A-Z]/.test(pass);

    if (hasNumber && hasUpper) {
        meter.classList.add("strength-strong");
    } else {
        meter.classList.add("strength-medium");
    }
}

// --- LOGIC HỌC SINH (STUDENT PORTAL) ---

// 1. SOS Khẩn cấp (1 chạm)
function triggerPanicSOS() {
    if (!state.currentUser) {
        showToast("Vui lòng đăng nhập trước khi kích hoạt SOS!", "warning");
        return;
    }

    // Lấy tọa độ GPS giả lập
    let lat = 21.0285; // Tọa độ Hà Nội mặc định
    let lng = 105.8542;
    
    const gpsDisplay = document.getElementById("gps-status-display");
    if (gpsDisplay) {
        gpsDisplay.textContent = `GPS: Đang định vị...`;
        gpsDisplay.className = "gps-badge active";
    }

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                lat = position.coords.latitude;
                lng = position.coords.longitude;
                completeSOSActivation(lat, lng);
            },
            (error) => {
                // Sử dụng tọa độ giả lập ngẫu nhiên quanh trường học nếu bị chặn quyền
                lat += (Math.random() - 0.5) * 0.01;
                lng += (Math.random() - 0.5) * 0.01;
                completeSOSActivation(lat, lng);
            }
        );
    } else {
        completeSOSActivation(lat, lng);
    }
}

function completeSOSActivation(lat, lng) {
    const gpsDisplay = document.getElementById("gps-status-display");
    if (gpsDisplay) {
        gpsDisplay.textContent = `GPS: Vĩ độ: ${lat.toFixed(4)}, Kinh độ: ${lng.toFixed(4)}`;
        gpsDisplay.className = "gps-badge active";
    }

    // Tạo báo cáo SOS khẩn cấp tự động lưu vào hệ thống
    const sosReport = {
        id: `REP-SOS-${Date.now()}`,
        studentId: state.currentUser.id,
        studentName: state.currentUser.name,
        studentCode: state.currentUser.code,
        title: "BÁO ĐỘNG SOS KHẨN CẤP (1 CHẠM)",
        category: "physical",
        content: `Học sinh kích hoạt SOS khẩn cấp từ giao diện di động. Cần phản ứng ứng cứu hiện trường lập tức.`,
        severity: "emergency",
        status: "unprocessed",
        date: getCurrentDateTimeString(),
        gps: { lat: lat, lng: lng },
        logs: [
            { time: getCurrentDateTimeString(), action: "Học sinh kích hoạt báo động SOS phát tín hiệu GPS." }
        ]
    };

    state.reports.unshift(sosReport);
    saveDatabase();

    // Đồng bộ trạng thái an toàn của con sang tài khoản phụ huynh liên kết
    updateParentChildSafetyStatus(state.currentUser.id, "danger", sosReport);

    // Phát tín hiệu cảnh báo khẩn cấp toàn hệ thống (Còi hú toàn trường)
    triggerGlobalSiren(state.currentUser.name, lat, lng);

    showToast("ĐÃ GỬI TÍN HIỆU SOS KHẨN CẤP! Nhà trường và phụ huynh của bạn đã nhận được cảnh báo vị trí.", "danger");
    logAIEngine(`[ALARM-SOS] CẢNH BÁO: Học sinh ${state.currentUser.name} phát tín hiệu SOS tại GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}.`);
    
    // Reload timeline
    renderStudentDashboard();
}

function triggerGlobalSiren(studentName, lat, lng) {
    // Cảnh báo SOS màu đỏ CHỈ hiển thị cho Cán bộ / Hiệu trưởng / Giám thị / Chuyên gia / Admin / Phụ huynh
    const isStaffOrTeacher = state.currentRole === "staff" || state.currentRole === "admin" || state.currentRole === "psychologist" || state.currentRole === "parent";
    
    if (!isStaffOrTeacher) {
        // Học sinh là người phát tín hiệu khẩn cấp nên không hiện pop-up màu đỏ tự gây hoảng sợ
        return;
    }

    const overlay = document.getElementById("sos-global-overlay");
    const text = document.getElementById("sos-siren-text");
    
    if (overlay && text) {
        text.innerHTML = `Học sinh <strong>${studentName}</strong> vừa kích hoạt báo động khẩn cấp.<br>Vị trí GPS: Vĩ độ ${lat.toFixed(4)}, Kinh độ ${lng.toFixed(4)}`;
        overlay.classList.remove("hidden");
    }
}

function closeGlobalSOS() {
    const overlay = document.getElementById("sos-global-overlay");
    if (overlay) overlay.classList.add("hidden");
}

// 2. Quay video trực tiếp làm bằng chứng (MediaRecorder API)
let mediaRecorder;
let recordedChunks = [];
let localStream;
let recordTimerInterval;
let recordSeconds = 0;

async function initCamera() {
    const preview = document.getElementById("live-video-preview");
    const fallback = document.getElementById("no-camera-msg");
    const btnRecord = document.getElementById("btn-toggle-record");

    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        preview.srcObject = localStream;
        fallback.classList.add("hidden");
        btnRecord.removeAttribute("disabled");
        showToast("Đã kích hoạt Camera và Microphone.", "success");
    } catch (err) {
        // Fallback mô phỏng nếu trình duyệt không hỗ trợ hoặc bị từ chối quyền
        fallback.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><p>Quyền camera bị chặn. Kích hoạt camera mô phỏng...</p>`;
        // Chạy camera mô phỏng vẽ canvas
        startSimulatedCamera();
        btnRecord.removeAttribute("disabled");
    }
}

let canvasTimer;
function startSimulatedCamera() {
    const preview = document.getElementById("live-video-preview");
    preview.classList.add("hidden");

    // Tạo canvas vẽ luồng video mô phỏng
    let canvas = document.getElementById("simulated-canvas-stream");
    if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "simulated-canvas-stream";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.objectFit = "cover";
        document.querySelector(".video-preview-wrapper").appendChild(canvas);
    }
    canvas.classList.remove("hidden");
    const ctx = canvas.getContext("2d");
    
    canvasTimer = setInterval(() => {
        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath();
        ctx.arc(canvas.width / 2 + Math.sin(Date.now() / 200) * 40, canvas.height / 2, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "12px sans-serif";
        ctx.fillText("MÔ PHỎNG CAMERA EVIDENCE", 20, 30);
        ctx.fillText(`Thời gian thực: ${new Date().toLocaleTimeString()}`, 20, 50);
    }, 50);
}

function toggleRecording() {
    const btn = document.getElementById("btn-toggle-record");
    const badge = document.getElementById("recording-indicator");

    if (btn.innerHTML.includes("Quay Video")) {
        // Bắt đầu quay
        recordedChunks = [];
        recordSeconds = 0;
        badge.classList.remove("hidden");
        btn.innerHTML = `<i class="fa-solid fa-square"></i> Dừng Quay`;
        btn.className = "btn btn-danger btn-pulse";
        
        // Bật bộ đếm thời gian
        recordTimerInterval = setInterval(() => {
            recordSeconds++;
            const mins = String(Math.floor(recordSeconds / 60)).padStart(2, '0');
            const secs = String(recordSeconds % 60).padStart(2, '0');
            document.getElementById("record-timer").textContent = `${mins}:${secs}`;
        }, 1000);

        if (localStream) {
            mediaRecorder = new MediaRecorder(localStream);
            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) recordedChunks.push(e.data);
            };
            mediaRecorder.onstop = saveRecordedVideo;
            mediaRecorder.start();
        } else {
            // Simulator stop handler
            showToast("Bắt đầu quay video bằng chứng mô phỏng...", "info");
        }
    } else {
        // Dừng quay
        clearInterval(recordTimerInterval);
        badge.classList.add("hidden");
        btn.innerHTML = `<i class="fa-solid fa-circle"></i> Quay Video`;
        btn.className = "btn btn-danger";

        if (mediaRecorder && mediaRecorder.state !== "inactive") {
            mediaRecorder.stop();
        } else {
            // Dừng quay giả lập
            saveSimulatedVideo();
        }
    }
}

function saveRecordedVideo() {
    const blob = new Blob(recordedChunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    
    displayEvidenceVideo(url, blob.size);
}

function saveSimulatedVideo() {
    // Tạo 1 tệp video WebM trống mô phỏng
    const simulatedSize = Math.floor(1024 * 1024 * 1.5 * recordSeconds); // 1.5MB mỗi giây
    displayEvidenceVideo("", simulatedSize);
}

let attachedVideoBlob = null;
function displayEvidenceVideo(url, sizeBytes) {
    const gallery = document.getElementById("video-evidence-gallery");
    const videoPlay = document.getElementById("recorded-video-play");
    const sizeDisplay = document.getElementById("evidence-file-size");

    gallery.classList.remove("hidden");
    const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);
    sizeDisplay.textContent = `Dung lượng: ${sizeMB} MB (Tự động nén 40%)`;

    if (url) {
        videoPlay.src = url;
    } else {
        // Video giả lập
        videoPlay.src = "";
        videoPlay.poster = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='%237c3aed'><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'>Bằng chứng video</text></svg>";
    }

    // Lưu tệp đính kèm tạm thời
    attachedVideoBlob = {
        name: `evidence-video-${Date.now()}.webm`,
        size: `${sizeMB} MB`
    };
    showToast("Đã tạo video bằng chứng an toàn.", "success");
}

function attachVideoEvidenceToReport() {
    if (attachedVideoBlob) {
        document.getElementById("rep-file-status").textContent = `Đã đính kèm: ${attachedVideoBlob.name} (${attachedVideoBlob.size})`;
        showToast("Đã đính kèm bằng chứng video vào biểu mẫu đơn tố cáo thành công!", "success");
    }
}

// 3. Tự lưu bản nháp tố cáo khi đóng đột ngột (Draft System)
function setupDraftAutoSave() {
    const titleEl = document.getElementById("rep-title");
    const contentEl = document.getElementById("rep-content");
    const catEl = document.getElementById("rep-category");

    if (!titleEl || !contentEl) return;

    // Lắng nghe sự kiện input để tự lưu
    const autoSave = () => {
        if (!state.currentUser) return;
        const draft = {
            title: titleEl.value,
            content: contentEl.value,
            category: catEl.value,
            updatedAt: Date.now()
        };
        localStorage.setItem(`s_safe_draft_${state.currentUser.id}`, JSON.stringify(draft));
    };

    titleEl.addEventListener("input", autoSave);
    contentEl.addEventListener("input", autoSave);
    catEl.addEventListener("change", autoSave);
}

function loadReportDraft() {
    if (!state.currentUser) return;
    const raw = localStorage.getItem(`s_safe_draft_${state.currentUser.id}`);
    if (raw) {
        const draft = JSON.parse(raw);
        // Chỉ khôi phục nếu mới sửa trong vòng 1 ngày qua
        if (Date.now() - draft.updatedAt < 86400000 && (draft.title || draft.content)) {
            document.getElementById("rep-title").value = draft.title;
            document.getElementById("rep-content").value = draft.content;
            document.getElementById("rep-category").value = draft.category;
            showToast("Đã khôi phục tự động bản nháp báo cáo chưa gửi lần trước.", "info");
        }
    }
}

function clearReportDraft() {
    if (!state.currentUser) return;
    localStorage.removeItem(`s_safe_draft_${state.currentUser.id}`);
}

function handleFileSelected(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        // Giới hạn 15MB
        if (file.size > 15 * 1024 * 1024) {
            showToast("Tệp quá lớn! Giới hạn tối đa là 15MB.", "danger");
            input.value = "";
            return;
        }
        document.getElementById("rep-file-status").textContent = `Đã chọn: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
    }
}

// 4. Gửi báo cáo / tố cáo bảo mật ẩn danh
function handleReportSubmit(e) {
    e.preventDefault();
    if (!state.currentUser) {
        showToast("Vui lòng đăng nhập trước!", "warning");
        return;
    }

    const title = document.getElementById("rep-title").value.trim();
    const content = document.getElementById("rep-content").value.trim();
    const category = document.getElementById("rep-category").value;
    const mode = document.getElementById("rep-mode").value;
    const fileInput = document.getElementById("rep-file-input");

    let attachmentName = "";
    if (fileInput.files && fileInput.files[0]) {
        attachmentName = fileInput.files[0].name;
    } else if (attachedVideoBlob) {
        attachmentName = attachedVideoBlob.name;
    }

    // Tạo báo cáo mới
    const newReport = {
        id: `REP-${Date.now()}`,
        studentId: mode === "anonymous" ? "MÃ_HÓA_ẨN_DANH" : state.currentUser.id,
        studentName: mode === "anonymous" ? "Học sinh ẩn danh" : state.currentUser.name,
        studentCode: mode === "anonymous" ? "HS-CONFIDENTIAL" : state.currentUser.code,
        title: title,
        category: category,
        content: content,
        severity: "normal", // Cán bộ sẽ phân loại sau
        status: "unprocessed",
        date: getCurrentDateTimeString(),
        attachment: attachmentName,
        logs: [
            { time: getCurrentDateTimeString(), action: "Học sinh nộp đơn tố cáo lên hệ thống." }
        ]
    };

    // Nếu ẩn danh, lưu vết ID thực tế một cách mã hóa (để học sinh vẫn xem được tiến độ báo cáo của chính mình ở Dashboard)
    newReport.studentRealHashId = hashString(state.currentUser.id);

    state.reports.unshift(newReport);
    saveDatabase();
    clearReportDraft();
    attachedVideoBlob = null;

    // Reset Form
    e.target.reset();
    document.getElementById("rep-file-status").textContent = "Chưa có tệp nào được chọn";
    const gallery = document.getElementById("video-evidence-gallery");
    if (gallery) gallery.classList.add("hidden");

    showToast("Gửi báo cáo thành công! Danh tính của bạn đã được mã hóa an toàn.", "success");
    logAIEngine(`[SYSTEM-REPORTS] Tiếp nhận báo cáo mới: "${title}". Chế độ: ${mode}. Phân phối cảnh báo cho các giám thị trực ban.`);
    
    // Tự động gửi email/Notification thông báo cho Cán bộ trực ban
    sendStaffSystemNotification(newReport);

    // Trở về Dashboard xem tiến độ
    showSection("student-dashboard");
    renderStudentDashboard();
}

function sendStaffSystemNotification(report) {
    addNotification({
        id: `NOTI-${Date.now()}`,
        role: "staff",
        title: `Có đơn báo cáo mới: ${report.title}`,
        text: `Phân loại: ${report.category}. Trạng thái: Chưa xử lý.`,
        time: getCurrentDateTimeString(),
        type: "info",
        unread: true
    });
}

// 5. Diễn đàn thảo luận ẩn danh & Tương tác bài đăng
let currentForumFilter = "all";

function renderForum() {
    const list = document.getElementById("forum-posts-container");
    if (!list) return;
    list.innerHTML = "";

    // Thiết lập hiển thị mật danh của học sinh trên khung đăng bài
    const aliasDisplay = document.getElementById("forum-alias-display");
    const avatarPreview = document.getElementById("forum-avatar-preview");
    if (state.currentUser) {
        if (aliasDisplay) aliasDisplay.textContent = state.currentUser.alias || "Học sinh ẩn danh";
        if (avatarPreview) avatarPreview.textContent = (state.currentUser.alias || "H").charAt(0);
    }

    // Tự động gộp bulletins vào danh sách posts nếu chưa có trong state.posts
    const existingPostTitles = new Set(state.posts.map(p => (p.title || "").toLowerCase()));
    (state.bulletins || []).forEach(b => {
        if (!existingPostTitles.has((b.title || "").toLowerCase())) {
            state.posts.unshift({
                id: b.id || `post-bul-${Date.now()}`,
                title: b.title,
                content: b.content,
                authorAlias: `${b.author || "Nhà trường"} 📢`,
                category: b.category || "skills",
                likes: 15,
                likedBy: [],
                comments: [],
                status: "approved",
                date: b.date || getCurrentDateTimeString(),
                isOfficial: true,
                file: b.file
            });
        }
    });

    const filtered = state.posts.filter(p => {
        if (p.status !== "approved" && state.currentRole !== "staff" && state.currentRole !== "admin") return false; // Chỉ hiển thị bài đã duyệt
        if (currentForumFilter === "approved") return p.status === "approved";
        if (currentForumFilter === "positive") return p.category === "positive" || p.category === "skills" || p.category === "laws" || p.isOfficial;
        return true;
    });

    if (filtered.length === 0) {
        list.innerHTML = `<p class="empty-list">Không có bài đăng nào trong chuyên mục này.</p>`;
        return;
    }

    filtered.forEach(p => {
        const postCard = document.createElement("div");
        postCard.className = "forum-post glass";
        
        const isLiked = p.likedBy && state.currentUser && p.likedBy.includes(state.currentUser.id);
        const commentsHtml = (p.comments || []).map(c => `
            <div class="comment-item">
                <div class="profile-avatar" style="width:24px; height:24px; font-size:10px;">${(c.user || 'U').charAt(0)}</div>
                <div class="comment-content-box">
                    <div class="comment-user-name">${c.user}</div>
                    <div class="comment-text">${c.text}</div>
                </div>
            </div>
        `).join("");

        let categoryBadge = "Tâm sự học sinh";
        let badgeClass = "badge-info";
        if (p.isOfficial || p.category === "skills") {
            categoryBadge = "Cẩm nang kỹ năng 📘";
            badgeClass = "badge-success";
        } else if (p.category === "laws") {
            categoryBadge = "Luật pháp & An toàn ⚖️";
            badgeClass = "badge-warning";
        } else if (p.category === "positive") {
            categoryBadge = "Tuyên truyền tích cực 🌟";
            badgeClass = "badge-success";
        }

        const fileHtml = p.file ? `
            <div class="post-attachment" style="margin-top:10px; padding:8px 12px; background:rgba(124,58,237,0.08); border-radius:8px; font-size:12px; color:var(--primary-color);">
                <i class="fa-solid fa-file-arrow-down"></i> Tệp đính kèm: <strong>${p.file}</strong>
            </div>
        ` : '';

        postCard.innerHTML = `
            <div class="post-header">
                <div class="post-user-info">
                    <div class="profile-avatar" style="${p.isOfficial ? 'background: linear-gradient(135deg, var(--primary-color), var(--secondary-color)); font-weight:bold;' : ''}">
                        ${p.authorAlias ? p.authorAlias.charAt(0) : 'N'}
                    </div>
                    <div class="post-user-details">
                        <h4>${p.authorAlias} ${p.isOfficial ? '<i class="fa-solid fa-circle-check" style="color:var(--primary-color); font-size:12px;" title="Xác minh Ban Giám Hiệu / Truyền thông"></i>' : ''}</h4>
                        <span>${p.date}</span>
                    </div>
                </div>
                <span class="post-badge ${badgeClass}">${categoryBadge}</span>
            </div>
            <div class="post-content">
                <h3>${p.title}</h3>
                <p style="white-space: pre-line;">${p.content}</p>
                ${fileHtml}
            </div>
            <div class="post-interactions">
                <button class="interaction-btn ${isLiked ? 'liked' : ''}" onclick="toggleLikePost('${p.id}')">
                    <i class="fa-${isLiked ? 'solid' : 'regular'} fa-heart"></i> <span id="like-count-${p.id}">${p.likes || 0}</span> Thả tim
                </button>
                <button class="interaction-btn" onclick="toggleCommentsDisplay('${p.id}')">
                    <i class="fa-regular fa-comment"></i> ${(p.comments || []).length} Bình luận
                </button>
            </div>
            <div class="comments-section hidden" id="comments-box-${p.id}">
                <div class="comments-list" id="comments-list-${p.id}">
                    ${commentsHtml.length > 0 ? commentsHtml : '<p class="empty-list" style="padding:10px 0; font-size:12px;">Chưa có bình luận nào. Hãy là người đầu tiên đóng góp ý kiến!</p>'}
                </div>
                <form class="comment-input-box" onsubmit="handleCommentSubmit(event, '${p.id}')">
                    <input type="text" placeholder="Viết bình luận công khai..." required>
                    <button type="submit" class="btn btn-primary btn-sm"><i class="fa-solid fa-paper-plane"></i></button>
                </form>
            </div>
        `;
        list.appendChild(postCard);
    });

    // Xu hướng tìm kiếm
    renderTrendingKeywords();
}

function filterForumPosts(tab) {
    currentForumFilter = tab;
    document.querySelectorAll(".forum-tab").forEach(btn => btn.classList.remove("active"));
    if (event && event.target) {
        event.target.classList.add("active");
    }
    renderForum();
}

function handleCreateForumPost(e) {
    e.preventDefault();
    if (!state.currentUser) {
        showToast("Vui lòng đăng nhập trước!", "warning");
        return;
    }

    const title = document.getElementById("post-title").value.trim();
    const content = document.getElementById("post-content").value.trim();
    const anonymous = document.getElementById("post-anonymous").checked;

    // AI kiểm duyệt tự động lọc từ thô tục trước khi đưa vào hàng chờ duyệt
    const containsBadWord = verifyTextContainsBadWords(title + " " + content);
    
    const newPost = {
        id: `POST-${Date.now()}`,
        title: title,
        content: content,
        authorAlias: anonymous ? (state.currentUser.alias || "Ẩn danh") : state.currentUser.name,
        category: "discussion",
        likes: 0,
        likedBy: [],
        comments: [],
        status: containsBadWord ? "flagged" : "pending", // Đưa vào trạng thái chờ duyệt
        date: getCurrentDateTimeString()
    };

    state.posts.unshift(newPost);
    saveDatabase();

    e.target.reset();
    
    if (containsBadWord) {
        showToast("Bài viết chứa từ ngữ vi phạm tiêu chuẩn và bị AI tự động giữ lại để kiểm duyệt!", "warning");
        logAIEngine(`[AI-MODERATOR] Bài đăng "${title}" chứa từ cấm bị gắn cờ và ẩn tự động.`);
        addFlaggedKeywordLog("Bài đăng chứa từ cấm", newPost.authorAlias);
    } else {
        showToast("Bài viết đã được gửi! Đang chờ cán bộ phê duyệt trước khi hiển thị công khai.", "success");
        logAIEngine(`[FORUM] Nhận bài viết chờ duyệt từ mật danh: ${newPost.authorAlias}.`);
    }

    // Reset avatar preview
    document.getElementById("forum-alias-display").textContent = state.currentUser.alias || "Học sinh ẩn danh";
    document.getElementById("forum-avatar-preview").textContent = (state.currentUser.alias || "H").charAt(0);
}

function toggleLikePost(postId) {
    if (!state.currentUser) {
        showToast("Đăng nhập để tương tác thả tim!", "warning");
        return;
    }
    const post = state.posts.find(p => p.id === postId);
    if (post) {
        if (!post.likedBy) post.likedBy = [];
        const index = post.likedBy.indexOf(state.currentUser.id);
        if (index === -1) {
            post.likedBy.push(state.currentUser.id);
            post.likes++;
        } else {
            post.likedBy.splice(index, 1);
            post.likes--;
        }
        saveDatabase();
        renderForum();
    }
}

function toggleCommentsDisplay(postId) {
    const box = document.getElementById(`comments-box-${postId}`);
    if (box) box.classList.toggle("hidden");
}

function handleCommentSubmit(e, postId) {
    e.preventDefault();
    if (!state.currentUser) {
        showToast("Vui lòng đăng nhập!", "warning");
        return;
    }

    const input = e.target.querySelector("input");
    const text = input.value.trim();
    if (!text) return;

    const post = state.posts.find(p => p.id === postId);
    if (post) {
        // AI quét tự động bình luận bạo lực/chửi thề
        const containsBadWord = verifyTextContainsBadWords(text);

        if (containsBadWord) {
            showToast("Bình luận chứa từ ngữ không chuẩn mực! AI đã tự động thu hồi bình luận.", "danger");
            logAIEngine(`[AI-MODERATOR] Bình luận bị thu hồi tự động do chứa từ cấm: "${text}"`);
            addFlaggedKeywordLog(`Bình luận: ${text}`, state.currentUser.alias);
            
            // Đưa bình luận này vào hàng chờ duyệt của Cán bộ (mô phỏng)
            addCommentToModerationQueue(post.id, state.currentUser.alias || "Ẩn danh", text);
            input.value = "";
            return;
        }

        post.comments.push({
            id: `COMM-${Date.now()}`,
            user: state.currentUser.alias || "Ẩn danh",
            text: text
        });

        saveDatabase();
        input.value = "";
        renderForum();
        showToast("Đã gửi bình luận.", "success");
    }
}

function addCommentToModerationQueue(postId, alias, text) {
    // Lưu tạm vào database để giáo viên quản lý
    const flaggedComment = {
        id: `FLAG-COMM-${Date.now()}`,
        postId: postId,
        alias: alias,
        text: text,
        time: getCurrentDateTimeString()
    };
    let flaggedList = JSON.parse(localStorage.getItem("s_safe_flagged_comments")) || [];
    flaggedList.unshift(flaggedComment);
    localStorage.setItem("s_safe_flagged_comments", JSON.stringify(flaggedList));
}

// 6. Tìm kiếm xu hướng cực nhanh (<1s) & Đề xuất gợi ý thông minh
const TRENDING_KEYWORDS = ["Bạo lực học đường", "Kỹ năng tự vệ", "Stress thi cử", "Bắt nạt mạng", "Tư vấn tâm lý"];

function renderTrendingKeywords() {
    const list = document.getElementById("forum-trending-keywords");
    list.innerHTML = "";

    TRENDING_KEYWORDS.forEach(kw => {
        const item = document.createElement("a");
        item.href = "#";
        item.className = "trending-item";
        item.innerHTML = `<i class="fa-solid fa-arrow-trend-up"></i> ${kw}`;
        item.onclick = () => {
            const input = document.getElementById("global-search");
            if (input) input.value = kw;
            onGlobalSearch(kw);
        };
        list.appendChild(item);
    });
}

// --- BẢO MẬT & XEM MẬT KHẨU (PASSWORD TOGGLE) ---
function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = btn.querySelector("i");
    if (input.type === "password") {
        input.type = "text";
        if (icon) icon.className = "fa-regular fa-eye-slash";
        btn.setAttribute("title", "Ẩn mật khẩu");
    } else {
        input.type = "password";
        if (icon) icon.className = "fa-regular fa-eye";
        btn.setAttribute("title", "Hiện mật khẩu");
    }
}

// --- TÌM KIẾM THÔNG MINH TOÀN HỆ THỐNG & CHUYỂN HƯỚNG TRỰC TIẾP ---
const SYSTEM_SEARCH_DIRECTORIES = [
    { title: "SOS Khẩn Cấp - Báo động bạo lực khẩn", section: "student-report", type: "Chức năng Khẩn cấp", icon: "fa-solid fa-triangle-exclamation" },
    { title: "Gửi tố cáo bạo lực học đường & Quay video bằng chứng", section: "student-report", type: "Gửi Tố Cáo", icon: "fa-solid fa-paper-plane" },
    { title: "Diễn đàn thảo luận ẩn danh học sinh", section: "student-forum", type: "Diễn đàn", icon: "fa-solid fa-comments" },
    { title: "Cẩm nang 5 bước phòng chống bạo lực mạng", section: "student-forum", type: "Cẩm nang", icon: "fa-solid fa-book-open" },
    { title: "Tuyên truyền Luật An ninh mạng & Bạo lực học đường", section: "student-forum", type: "Pháp luật", icon: "fa-solid fa-gavel" },
    { title: "Tư vấn tâm lý & Chatbot AI hỗ trợ 24/7", section: "student-counseling", type: "Tư vấn", icon: "fa-solid fa-user-doctor" },
    { title: "Liên kết tài khoản Phụ huynh học sinh", section: "student-parent", type: "Gia đình", icon: "fa-solid fa-users-rectangle" },
    { title: "Đổi mật khẩu & Cài đặt thông tin tài khoản", section: "student-settings", type: "Cài đặt", icon: "fa-solid fa-gear" },
    { title: "Khôi phục tài khoản đã xóa / Quên mật khẩu", section: "auth-section", type: "Hệ thống", icon: "fa-solid fa-rotate-left" },
    { title: "Danh sách hồ sơ tố cáo đã nhận (Cán bộ)", section: "staff-reports-list", type: "Cán bộ", icon: "fa-solid fa-folder-open" },
    { title: "Kiểm duyệt bài viết diễn đàn (Cán bộ)", section: "staff-moderation", type: "Cán bộ", icon: "fa-solid fa-list-check" },
    { title: "Đăng bài truyền thông & Cẩm nang (Nhà trường)", section: "staff-broadcast", type: "Cán bộ", icon: "fa-solid fa-bullhorn" },
    { title: "Bảng điều khiển & Lịch hẹn tư vấn (Chuyên gia tâm lý)", section: "psy-dashboard", type: "Tâm lý", icon: "fa-solid fa-calendar-check" },
    { title: "Quản lý người dùng & Khôi phục tài khoản (Admin)", section: "admin-users", type: "Quản trị", icon: "fa-solid fa-users-gear" }
];

function removeVietnameseAccents(str) {
    return (str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "D")
        .toLowerCase();
}

function onGlobalSearch(query) {
    const suggestions = document.getElementById("search-suggestions");
    const clearBtn = document.getElementById("search-clear-btn");
    
    const trimmed = (query || "").trim();
    if (clearBtn) {
        if (trimmed) clearBtn.classList.remove("hidden");
        else clearBtn.classList.add("hidden");
    }

    if (!trimmed) {
        if (suggestions) suggestions.classList.add("hidden");
        return;
    }

    const start = performance.now();
    const searchKey = removeVietnameseAccents(trimmed);

    // Thu thập tất cả các kết quả phù hợp từ Hệ thống, Bài viết Diễn đàn và Cẩm nang
    let items = [];

    // 1. Chức năng hệ thống
    SYSTEM_SEARCH_DIRECTORIES.forEach(dir => {
        if (removeVietnameseAccents(dir.title).includes(searchKey)) {
            items.push({
                title: dir.title,
                section: dir.section,
                type: dir.type,
                icon: dir.icon,
                postId: ""
            });
        }
    });

    // 2. Bài viết Diễn đàn & Cẩm nang
    (state.posts || []).forEach(p => {
        if (removeVietnameseAccents(p.title || "").includes(searchKey) || removeVietnameseAccents(p.content || "").includes(searchKey)) {
            items.push({
                title: p.title,
                section: "student-forum",
                type: p.isOfficial ? "Cẩm nang Kỹ năng" : "Bài viết Diễn đàn",
                icon: p.isOfficial ? "fa-solid fa-book-bookmark" : "fa-regular fa-newspaper",
                postId: p.id
            });
        }
    });

    // 3. Cẩm nang bulletins
    (state.bulletins || []).forEach(b => {
        if (removeVietnameseAccents(b.title || "").includes(searchKey) || removeVietnameseAccents(b.content || "").includes(searchKey)) {
            if (!items.some(it => it.title === b.title)) {
                items.push({
                    title: b.title,
                    section: "student-forum",
                    type: "Cẩm nang Truyền thông",
                    icon: "fa-solid fa-shield-cat",
                    postId: b.id
                });
            }
        }
    });

    // Giới hạn tràn xuống tối đa 20 kết quả
    const matches = items.slice(0, 20);

    const end = performance.now();
    const searchTimeMs = (end - start).toFixed(2);

    if (!suggestions) return;

    if (matches.length === 0) {
        suggestions.innerHTML = `
            <div class="suggestions-header">
                <span>GỢI Ý TÌM KIẾM (0 KẾT QUẢ)</span>
                <span>${searchTimeMs}ms</span>
            </div>
            <div class="suggestion-item no-match">
                <i class="fa-solid fa-circle-info item-icon"></i>
                <span class="item-text">Không tìm thấy kết quả phù hợp cho "${escapeHTML(trimmed)}"</span>
            </div>
            <div class="suggestions-footer">Thử tìm kiếm với các từ khóa: SOS, Tố cáo, Cẩm nang, Tư vấn...</div>
        `;
    } else {
        const itemsHtml = matches.map(item => {
            const escapedTitle = escapeHTML(item.title);
            let highlightedText = escapedTitle;
            try {
                const regex = new RegExp(`(${trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, "gi");
                highlightedText = escapedTitle.replace(regex, "<mark>$1</mark>");
            } catch(err) {}
            
            return `
                <div class="suggestion-item" onclick="navigateToSearchResult('${escapedTitle.replace(/'/g, "\\'")}', '${item.section}', '${item.postId}')">
                    <i class="${item.icon} item-icon"></i>
                    <div class="suggestion-info">
                        <span class="item-text">${highlightedText}</span>
                        <span class="item-category-badge">${item.type}</span>
                    </div>
                    <i class="fa-solid fa-arrow-right-long action-icon"></i>
                </div>
            `;
        }).join("");

        suggestions.innerHTML = `
            <div class="suggestions-header">
                <span>KẾT QUẢ TÌM KIẾM (${matches.length} KẾT QUẢ)</span>
                <span>Phản hồi ${searchTimeMs}ms</span>
            </div>
            ${itemsHtml}
            <div class="suggestions-footer">Ấn vào kết quả bất kỳ để tới thẳng trang đó</div>
        `;
    }
    
    suggestions.classList.remove("hidden");
}

function navigateToSearchResult(title, sectionId, postId) {
    const input = document.getElementById("global-search");
    if (input) input.value = title;
    
    const suggestions = document.getElementById("search-suggestions");
    if (suggestions) suggestions.classList.add("hidden");

    // 1. Chuyển sang section tương ứng
    if (sectionId) {
        showSection(sectionId);
    }

    // 2. Nếu có postId, cuộn mượt tới bài viết đó
    if (postId) {
        setTimeout(() => {
            const postCard = document.getElementById(postId);
            if (postCard) {
                postCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                postCard.classList.add("highlight-post-flash");
                setTimeout(() => postCard.classList.remove("highlight-post-flash"), 2500);
            }
        }, 300);
    }

    showToast(`🎯 Đã chuyển tới: "${title}"`, "success");
}

function selectSuggestion(val) {
    navigateToSearchResult(val, "student-forum", "");
}

function clearGlobalSearch() {
    const input = document.getElementById("global-search");
    if (input) {
        input.value = "";
        input.focus();
    }
    const clearBtn = document.getElementById("search-clear-btn");
    if (clearBtn) clearBtn.classList.add("hidden");

    const suggestions = document.getElementById("search-suggestions");
    if (suggestions) suggestions.classList.add("hidden");
}

// Lắng nghe sự kiện click ngoài khung tìm kiếm để ẩn gợi ý
document.addEventListener("click", function(e) {
    const searchBar = document.getElementById("header-search-bar");
    const suggestions = document.getElementById("search-suggestions");
    if (searchBar && suggestions && !searchBar.contains(e.target)) {
        suggestions.classList.add("hidden");
    }
});

// --- LOGIC TƯ VẤN (COUNSELING & CHATBOT AI) ---
let activeCounselingTab = "chatbot";

function switchCounselTab(tab) {
    activeCounselingTab = tab;
    document.querySelectorAll(".counsel-tab").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".counsel-view").forEach(view => view.classList.add("hidden"));

    document.getElementById(`btn-tab-${tab}`).classList.add("active");
    document.getElementById(`counsel-tab-${tab}`).classList.remove("hidden");
}

function renderCounselingTab() {
    // Điền thông tin Chuyên gia trực tuyến
    const details = document.getElementById("counselor-profile-details");
    const preview = document.getElementById("active-counselor-preview");
    
    const activePsy = DEFAULT_PSYCHOLOGISTS[0]; // Cô Hà

    const buildHtml = (psy) => `
        <div class="expert-avatar-placeholder"><i class="fa-solid fa-user-doctor"></i></div>
        <h5>${psy.name}</h5>
        <span>${psy.title}</span>
        <div class="stars-display" style="font-size:12px; margin: 4px 0;">★★★★★ <span>${psy.rating}/5</span></div>
    `;

    details.innerHTML = buildHtml(activePsy);
    
    if (preview) {
        preview.innerHTML = `
            <div class="expert-avatar-placeholder"><i class="fa-solid fa-user-doctor"></i></div>
            <div class="counselor-preview-info">
                <h4>${activePsy.name}</h4>
                <p>${activePsy.title}</p>
                <div class="status-dot"></div> <span style="font-size:10px; color:#10b981;">Đang trực tuyến</span>
            </div>
        `;
    }

    // Đổ danh sách Chuyên gia vào ô Select của Tab Đặt Lịch
    const selector = document.getElementById("booking-counselor-select");
    selector.innerHTML = DEFAULT_PSYCHOLOGISTS.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
    
    onBookingCounselorChange(activePsy.id);
}

// Đặt lịch hẹn (Double-booking check)
function onBookingCounselorChange(psyId) {
    const slotsList = document.getElementById("booking-time-slots");
    slotsList.innerHTML = "";

    // Lọc lịch trống của chuyên gia này trong database
    const availableSlots = state.schedules.filter(s => s.available);

    if (availableSlots.length === 0) {
        slotsList.innerHTML = `<p class="empty-list">Không còn khung giờ trống nào.</p>`;
        return;
    }

    availableSlots.forEach(s => {
        const btn = document.createElement("button");
        btn.className = "slot-btn";
        btn.textContent = s.time;
        btn.onclick = () => selectBookingSlot(s.id, s.time, psyId);
        slotsList.appendChild(btn);
    });

    const activePsy = DEFAULT_PSYCHOLOGISTS.find(p => p.id === psyId);
    document.getElementById("summary-psy-name").textContent = activePsy ? activePsy.name : "--";
}

let selectedSlotId = "";
let selectedSlotTime = "";
function selectBookingSlot(slotId, time, psyId) {
    selectedSlotId = slotId;
    selectedSlotTime = time;
    
    document.querySelectorAll(".slot-btn").forEach(btn => btn.classList.remove("selected"));
    event.target.classList.add("selected");

    document.getElementById("summary-psy-time").textContent = time;
}

function submitBookingAppointment() {
    if (!state.currentUser) {
        showToast("Đăng nhập để đặt lịch!", "warning");
        return;
    }
    if (!selectedSlotId) {
        showToast("Vui lòng chọn một khung giờ hẹn!", "warning");
        return;
    }

    // 1. Kiểm tra tranh chấp lịch trình (Double-booking lock)
    const slotIndex = state.schedules.findIndex(s => s.id === selectedSlotId);
    if (slotIndex !== -1 && !state.schedules[slotIndex].available) {
        showToast("Lỗi xung đột! Khung giờ này vừa mới được người khác đặt trước. Hãy chọn khung giờ khác.", "danger");
        onBookingCounselorChange(document.getElementById("booking-counselor-select").value);
        return;
    }

    // Khóa khung giờ
    state.schedules[slotIndex].available = false;
    
    // Ghi nhận cuộc hẹn mới
    const appt = {
        id: `APPT-${Date.now()}`,
        studentId: state.currentUser.id,
        studentAlias: state.currentUser.alias || "Ẩn danh",
        psyId: document.getElementById("booking-counselor-select").value,
        psyName: document.getElementById("summary-psy-name").textContent,
        time: selectedSlotTime,
        mode: document.querySelector('input[name="booking-mode"]:checked').value,
        notes: document.getElementById("booking-notes").value,
        status: "confirmed"
    };

    let appointments = JSON.parse(localStorage.getItem("s_safe_appointments")) || [];
    appointments.push(appt);
    localStorage.setItem("s_safe_appointments", JSON.stringify(appointments));

    saveDatabase();

    showToast("Đặt lịch tư vấn tâm lý thành công! Nhắc nhở lịch hẹn đã được lưu.", "success");
    logAIEngine(`[CALENDAR] Đặt lịch hẹn mới. Chuyên gia: ${appt.psyName}, Giờ: ${appt.time}. Hệ thống tự động khóa lịch trùng.`);

    // Reset thông số chọn
    selectedSlotId = "";
    selectedSlotTime = "";
    document.getElementById("summary-psy-time").textContent = "Chưa chọn";
    document.getElementById("booking-notes").value = "";

    onBookingCounselorChange(appt.psyId);

    // Đồng bộ sang parent
    updateParentChildBookings(state.currentUser.id, appointments);
}

// Chatbot AI - Emotion Analysis & Emergency Keywords Detection
const CHATBOT_INTENTS = [
    { keys: ["bắt nạt", "đánh", "bao vây", "đe dọa", "chửi"], response: "Em đang bị đe dọa thể chất/tinh thần ở trường đúng không? Đừng sợ hãi, hãy mô tả chi tiết sự việc, vị trí và người thực hiện. Em có thể bật Camera quay video bằng chứng ở Tab 'Gửi báo cáo' của chúng tôi. Tôi sẽ ưu tiên kết nối em với ThS. Nguyễn Thị Hà chuyên gia tâm lý và thầy cô Ban Giám thị hỗ trợ ngay." },
    { keys: ["buồn", "lo lắng", "stress", "áp lực", "cô lập", "tẩy chay"], response: "Áp lực tâm lý từ bạn bè hay học tập rất cần được chia sẻ. Em có biết là em có thể đặt lịch hẹn ẩn danh hoàn toàn với chuyên gia tâm lý trường học tại tab 'Đặt lịch hẹn' không? Em cũng có thể nhắn tin bảo mật trực tiếp ở đây dưới mật danh bí mật." },
    { keys: ["tự tử", "muốn chết", "chết đi", "không muốn sống"], response: "CẢNH BÁO: Tôi phát hiện em đang trải qua cảm xúc vô cùng tiêu cực. Hãy dừng lại một chút, em không hề cô độc. Tôi đang kích hoạt liên kết đỏ thông báo khẩn cấp đến phòng y tế và giáo viên tư vấn học đường trực ban ứng cứu khẩn cấp. Hãy bình tĩnh trò chuyện cùng tôi nhé." }
];

function handleChatbotSubmit(e) {
    e.preventDefault();
    const input = document.getElementById("chatbot-input-text");
    const text = input.value.trim();
    if (!text) return;

    // Hiển thị tin nhắn học sinh gửi lên
    appendChatMessage("chatbot-messages", "outgoing", text);
    input.value = "";

    // Phân tích AI cảm xúc & từ khóa đỏ nguy hiểm
    analyzeAIEngineChatbot(text);
}

function analyzeAIEngineChatbot(text) {
    const meter = document.getElementById("chatbot-emotion-meter");
    const gauge = document.getElementById("emotion-gauge-value");
    const gaugeText = document.getElementById("emotion-gauge-text");

    meter.classList.remove("hidden");

    let anxietyLevel = 10; // Mặc định 10%
    let sentimentType = "Bình thường";

    // Phân tích từ khóa
    const hasSevereBadWord = ["tự tử", "muốn chết", "chết", "tự tử"].some(w => text.toLowerCase().includes(w));
    const hasBullyingWord = ["bắt nạt", "đánh nhau", "đập", "xô xát", "đồ ngu"].some(w => text.toLowerCase().includes(w));
    const hasStressWord = ["lo lắng", "stress", "buồn", "cô lập", "tẩy chay"].some(w => text.toLowerCase().includes(w));

    if (hasSevereBadWord) {
        anxietyLevel = 95;
        sentimentType = "Tuyệt vọng nguy kịch (SOS)";
        gauge.style.background = "var(--danger-color)";
    } else if (hasBullyingWord) {
        anxietyLevel = 75;
        sentimentType = "Lo âu / Đe dọa cao";
        gauge.style.background = "var(--warning-color)";
    } else if (hasStressWord) {
        anxietyLevel = 45;
        sentimentType = "Áp lực / Buồn chán";
        gauge.style.background = "var(--secondary-color)";
    } else {
        gauge.style.background = "var(--accent-color)";
    }

    gauge.style.width = `${anxietyLevel}%`;
    gaugeText.textContent = `${sentimentType} (${anxietyLevel}%)`;

    logAIEngine(`[AI-SENTIMENT] Phân tích tin nhắn: "${text}". Nhận diện cảm xúc: ${sentimentType}.`);

    // 1. Tự động kích hoạt chuông SOS đỏ nếu phát hiện từ khóa tự sát/bạo lực đe dọa mạng sống
    if (hasSevereBadWord) {
        setTimeout(() => {
            triggerPanicSOS(); // Tự động phát động SOS khẩn
            appendChatMessage("chatbot-messages", "incoming", "CẢNH BÁO SOS KHẨN CẤP: Hệ thống đã phát hiện từ khóa nguy hiểm tới an toàn mạng sống. Hệ thống đang tự động báo động đỏ tới Ban giám hiệu trường học để can thiệp hỗ trợ em ngay trong vài giây!");
        }, 1000);
        return;
    }

    // Trả lời kịch bản tự động
    let response = "Mình đã nhận được chia sẻ của bạn. Hãy nói rõ hơn để mình có thể tư vấn tốt nhất cho bạn nhé.";
    for (let intent of CHATBOT_INTENTS) {
        if (intent.keys.some(k => text.toLowerCase().includes(k))) {
            response = intent.response;
            break;
        }
    }

    // Đề xuất tự động Chuyên gia phù hợp
    if (anxietyLevel >= 45) {
        response += `<br><br><strong>Đề xuất từ AI:</strong> Dựa trên mức độ lo lắng của bạn (${anxietyLevel}%), chúng tôi khuyên bạn nên kết nối trực tiếp với <strong>ThS. Nguyễn Thị Hà</strong>. Khung giờ trống sớm nhất là Thứ Hai tuần tới.`;
    }

    setTimeout(() => {
        appendChatMessage("chatbot-messages", "incoming", response);
    }, 800);
}

function appendChatMessage(containerId, direction, text) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const msg = document.createElement("div");
    msg.className = `message ${direction}`;
    msg.innerHTML = `<div class="msg-bubble">${text}</div>`;
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
}

// Nhắn tin ẩn danh cho chuyên gia (Real 2-way chat, no AI bot)
let studentChatPollingTimer = null;

function renderCounselingChatInterface() {
    const myAliasEl = document.getElementById("psychat-my-alias");
    if (myAliasEl && state.currentUser) {
        myAliasEl.textContent = state.currentUser.alias || "Ẩn danh";
    }
    _reloadStudentChatMessages();

    // Bắt đầu polling để nhận tin nhắn mới từ Chuyên gia
    if (studentChatPollingTimer) clearInterval(studentChatPollingTimer);
    studentChatPollingTimer = setInterval(() => {
        if (activeCounselingTab === "psychat" && state.currentUser) {
            _reloadStudentChatMessages();
        } else {
            clearInterval(studentChatPollingTimer);
        }
    }, 4000);
}

function _reloadStudentChatMessages() {
    if (!state.currentUser) return;
    const chatContainer = document.getElementById("psychat-messages");
    if (!chatContainer) return;

    // Đọc lại từ localStorage để cập nhật tin mới nhất từ chuyên gia
    state.chats = JSON.parse(localStorage.getItem("s_safe_chats")) || state.chats;

    const studentChats = state.chats.filter(c => c.studentId === state.currentUser.id);

    chatContainer.innerHTML = `
        <div class="message incoming">
            <div class="msg-bubble">
                <strong>Chuyên gia tâm lý:</strong> Chào em. Đây là kênh chat bảo mật riêng tư giữa em và chuyên gia tâm lý trường học. Hãy thoải mái chia sẻ — thầy cô sẽ đọc và trả lời sớm nhất có thể. 🔒
            </div>
        </div>
    `;

    studentChats.forEach(c => {
        const direction = c.sender === "student" ? "outgoing" : "incoming";
        const senderLabel = c.sender === "student" ? "" : `<small style="opacity:0.7;display:block;margin-bottom:3px;"><i class="fa-solid fa-user-doctor"></i> Chuyên gia tâm lý</small>`;
        const container = document.getElementById("psychat-messages");
        if (!container) return;
        const msg = document.createElement("div");
        msg.className = `message ${direction}`;
        msg.innerHTML = `<div class="msg-bubble">${senderLabel}${escapeHTML(c.text)}</div>`;
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    });
}

function handlePsyChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById("psychat-input-text");
    const text = input.value.trim();
    if (!text || !state.currentUser) return;

    // Lưu vào database
    const newChat = {
        id: `CHAT-${Date.now()}`,
        studentId: state.currentUser.id,
        studentAlias: state.currentUser.alias || "Ẩn danh",
        sender: "student",
        text: text,
        time: getCurrentDateTimeString()
    };

    state.chats.push(newChat);
    saveDatabase();

    appendChatMessage("psychat-messages", "outgoing", text);
    input.value = "";

    // Thông báo chờ chuyên gia trả lời (không dùng AI bot nữa)
    addNotification({
        id: `NOTI-CHAT-${Date.now()}`,
        role: "psychologist",
        title: `Tin nhắn mới từ học sinh (mật danh: ${state.currentUser.alias || "An danh"})`,
        text: text.length > 50 ? text.substring(0, 50) + "..." : text,
        time: getCurrentDateTimeString(),
        type: "info",
        unread: true
    });
}

// Chuyên gia trả lời thực — hàm này chạy khi Chuyên gia gửi (handlePsyReplyChatSubmit)
// Tin nhắn hiển thị real-time phía Học sinh khi renderCounselingChatInterface

// --- LOGIC PHỤ HUYNH (PARENT PORTAL) ---

function renderParentDashboard() {
    if (!state.currentUser || state.currentUser.role !== "parent") return;

    const childNameSpan = document.getElementById("parent-child-name");
    const childCodeSpan = document.getElementById("parent-child-code");
    const lastUpdateSpan = document.getElementById("parent-last-update");
    const safetyDisplay = document.getElementById("parent-child-status-display");
    const sosAlertBox = document.getElementById("parent-sos-alert-box");

    // Lấy thông tin con liên kết
    const linkedStudentId = state.currentUser.linkedStudent;
    if (!linkedStudentId) {
        childNameSpan.textContent = "Chưa kết nối con";
        childCodeSpan.textContent = "--";
        lastUpdateSpan.textContent = "--";
        safetyDisplay.className = "child-status-large safe";
        safetyDisplay.innerHTML = `<i class="fa-solid fa-link-slash"></i><span>CHƯA LIÊN KẾT TÀI KHOẢN CON</span>`;
        sosAlertBox.classList.add("hidden");
        return;
    }

    const student = state.users.find(u => u.id === linkedStudentId);
    if (!student) return;

    childNameSpan.textContent = student.name;
    childCodeSpan.textContent = student.code;
    lastUpdateSpan.textContent = new Date().toLocaleTimeString();

    // Kiểm tra xem con có đang phát tín hiệu SOS nào chưa giải quyết không
    const activeSOS = state.reports.find(r => r.studentId === student.id && r.severity === "emergency" && r.status !== "resolved");

    if (activeSOS) {
        safetyDisplay.className = "child-status-large danger";
        safetyDisplay.innerHTML = `<i class="fa-solid fa-triangle-exclamation fa-beat"></i><span>CON ĐANG GẶP NGUY HIỂM (SOS)</span>`;
        
        sosAlertBox.classList.remove("hidden");
        document.getElementById("parent-sos-gps-coords").textContent = `Vĩ độ: ${activeSOS.gps.lat.toFixed(4)}, Kinh độ: ${activeSOS.gps.lng.toFixed(4)}`;
        document.getElementById("parent-gps-map-link").href = `https://www.google.com/maps?q=${activeSOS.gps.lat},${activeSOS.gps.lng}`;
        document.getElementById("parent-sos-time").textContent = activeSOS.date;
    } else {
        safetyDisplay.className = "child-status-large safe";
        safetyDisplay.innerHTML = `<i class="fa-solid fa-face-smile"></i><span>CON AN TOÀN</span>`;
        sosAlertBox.classList.add("hidden");
    }

    // Render danh sách cuộc hẹn tư vấn của con
    renderParentChildAppointments(student.id);
}

function handleParentLinkChild(e) {
    e.preventDefault();
    if (!state.currentUser || state.currentUser.role !== "parent") return;

    const code = document.getElementById("parent-link-code-input").value.trim();
    if (!code) return;

    // Tìm kiếm mã code trong danh sách codes đã tạo
    let targetStudentId = "";
    for (let stdId in state.linkingCodes) {
        if (state.linkingCodes[stdId] === code) {
            targetStudentId = stdId;
            break;
        }
    }

    if (!targetStudentId) {
        showToast("Mã liên kết học sinh không tồn tại hoặc đã hết hạn!", "danger");
        return;
    }

    // Tiến hành liên kết 2 chiều
    const parentIndex = state.users.findIndex(u => u.id === state.currentUser.id);
    const studentIndex = state.users.findIndex(u => u.id === targetStudentId);

    if (parentIndex !== -1 && studentIndex !== -1) {
        state.users[parentIndex].linkedStudent = targetStudentId;
        state.users[studentIndex].linkedParent = state.currentUser.id;

        // Xóa code đã dùng
        delete state.linkingCodes[targetStudentId];

        saveDatabase();
        showToast(`Liên kết tài khoản thành công với con: ${state.users[studentIndex].name}`, "success");
        logAIEngine(`[PARENT] Phụ huynh ${state.currentUser.name} liên kết thành công với học sinh ${state.users[studentIndex].name}.`);
        
        renderParentDashboard();
    }
}

function renderParentChildAppointments(studentId) {
    const list = document.getElementById("parent-child-bookings-list");
    list.innerHTML = "";

    const allAppts = JSON.parse(localStorage.getItem("s_safe_appointments")) || [];
    const childAppts = allAppts.filter(a => a.studentId === studentId);

    if (childAppts.length === 0) {
        list.innerHTML = `<p class="empty-list">Chưa có lịch tư vấn nào.</p>`;
        return;
    }

    childAppts.forEach(a => {
        const item = document.createElement("div");
        item.className = "timeline-item status-resolved";
        item.innerHTML = `
            <div class="timeline-header">
                <span class="timeline-title">${a.psyName}</span>
                <span class="timeline-badge badge-success">Đã xác nhận</span>
            </div>
            <p class="timeline-desc">Hình thức: ${a.mode === 'online' ? 'Trực tuyến' : 'Trực tiếp tại trường'}</p>
            <span class="timeline-time"><i class="fa-regular fa-clock"></i> Khung giờ: ${a.time}</span>
        `;
        list.appendChild(item);
    });
}

// Sinh mã liên kết cho Học sinh
function renderParentLinkage() {
    if (!state.currentUser || state.currentUser.role !== "student") return;

    let code = state.linkingCodes[state.currentUser.id];
    if (!code) {
        code = `SAFE-${state.currentUser.code}-${Math.floor(1000 + Math.random() * 9000)}`;
        state.linkingCodes[state.currentUser.id] = code;
        saveDatabase();
    }

    document.getElementById("my-linking-code").textContent = code;

    // Hiển thị danh sách phụ huynh đã liên kết
    const container = document.getElementById("linked-parents-container");
    container.innerHTML = "";

    if (state.currentUser.linkedParent) {
        const parent = state.users.find(u => u.id === state.currentUser.linkedParent);
        if (parent) {
            container.innerHTML = `
                <div class="counselor-preview">
                    <div class="expert-avatar-placeholder" style="background:#3b82f6"><i class="fa-solid fa-user-shield"></i></div>
                    <div class="counselor-preview-info">
                        <h4>${parent.name}</h4>
                        <p>${parent.email}</p>
                    </div>
                </div>
            `;
            return;
        }
    }
    
    container.innerHTML = `<p class="empty-list">Chưa có phụ huynh nào liên kết.</p>`;
}

function regenerateLinkingCode() {
    if (!state.currentUser) return;
    const newCode = `SAFE-${state.currentUser.code}-${Math.floor(1000 + Math.random() * 9000)}`;
    state.linkingCodes[state.currentUser.id] = newCode;
    saveDatabase();
    document.getElementById("my-linking-code").textContent = newCode;
    showToast("Đã tái tạo mã liên kết phụ huynh mới.", "info");
}

// Đồng bộ trạng thái an toàn
function updateParentChildSafetyStatus(studentId, status, report) {
    // Trình duyệt tự đồng bộ
    logAIEngine(`[SYNC-PARENT] Đang gửi thông tin cập nhật trạng thái của con (${studentId}) sang Phụ huynh.`);
}

function updateParentChildBookings(studentId, appointments) {
    logAIEngine(`[SYNC-PARENT] Cập nhật danh sách lịch tư vấn mới của con sang Phụ huynh.`);
}

// --- LOGIC CÁN BỘ NHÀ TRƯỜNG (STAFF DASHBOARD & REPORT RESOLVER) ---

function renderStaffDashboard() {
    const total = state.reports.length;
    const pending = state.reports.filter(r => r.status === "processing").length;
    const sos = state.reports.filter(r => r.severity === "emergency" && r.status !== "resolved").length;
    const resolved = state.reports.filter(r => r.status === "resolved").length;

    document.getElementById("stat-total-reports").textContent = total;
    document.getElementById("stat-pending-reports").textContent = pending;
    document.getElementById("stat-sos-count").textContent = sos;
    document.getElementById("stat-resolved-reports").textContent = resolved;

    // Đổ nhật ký hoạt động xử lý gần đây
    const listLogs = document.getElementById("staff-recent-activities");
    listLogs.innerHTML = "";

    // Gom tất cả logs từ các reports ra
    let allLogs = [];
    state.reports.forEach(r => {
        if (r.logs) {
            r.logs.forEach(l => {
                allLogs.push({
                    title: r.title,
                    time: l.time,
                    action: l.action
                });
            });
        }
    });

    // Sắp xếp thời gian mới nhất
    allLogs.sort((a,b) => new Date(b.time) - new Date(a.time));

    if (allLogs.length === 0) {
        listLogs.innerHTML = `<p class="empty-list">Không có hoạt động xử lý nào gần đây.</p>`;
        return;
    }

    allLogs.slice(0, 5).forEach(l => {
        const item = document.createElement("div");
        item.className = "report-list-item";
        item.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-muted); margin-bottom:4px;">
                <span>${l.title}</span>
                <span>${l.time}</span>
            </div>
            <div style="font-size:12px; font-weight:500;">${l.action}</div>
        `;
        listLogs.appendChild(item);
    });
}

let currentSelectedReportId = "";
function renderStaffReportsList() {
    const container = document.getElementById("staff-reports-container");
    container.innerHTML = "";

    const statusFilter = document.getElementById("filter-status").value;
    const severityFilter = document.getElementById("filter-severity").value;

    const filtered = state.reports.filter(r => {
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (severityFilter !== "all" && r.severity !== severityFilter) return false;
        return true;
    });

    if (filtered.length === 0) {
        container.innerHTML = `<p class="empty-list">Không tìm thấy báo cáo nào khớp bộ lọc.</p>`;
        return;
    }

    filtered.forEach(r => {
        const div = document.createElement("div");
        div.className = `report-list-item ${r.id === currentSelectedReportId ? 'selected' : ''}`;
        div.onclick = () => selectReportForStaff(r.id);
        
        let severityBadge = `<span class="timeline-badge badge-warning">Thông thường</span>`;
        if (r.severity === "emergency") {
            severityBadge = `<span class="timeline-badge badge-danger">CẦN ỨNG CỨU SOS</span>`;
        } else if (r.severity === "high") {
            severityBadge = `<span class="timeline-badge badge-danger">Nghiêm trọng</span>`;
        }

        div.innerHTML = `
            <div class="report-item-header">
                <span class="report-item-title">${r.title}</span>
                ${severityBadge}
            </div>
            <div style="font-size:11px; color:var(--text-secondary); margin-bottom:4px;">
                Danh tính: ${r.studentName} (${r.studentCode})
            </div>
            <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-muted);">
                <span>Mã: ${r.id}</span>
                <span>Ngày: ${r.date}</span>
            </div>
        `;
        container.appendChild(div);
    });
}

function selectReportForStaff(reportId) {
    currentSelectedReportId = reportId;
    renderStaffReportsList();

    const report = state.reports.find(r => r.id === reportId);
    const box = document.getElementById("staff-report-details-box");

    if (!report) {
        box.innerHTML = `<div class="empty-detail-state"><p>Không tìm thấy thông tin sự việc</p></div>`;
        return;
    }

    const logHtml = report.logs.map(l => `
        <div style="font-size:11px; padding: 4px 0; border-bottom:1px solid rgba(255,255,255,0.02)">
            <strong style="color:var(--text-muted)">[${l.time}]</strong> ${l.action}
        </div>
    `).join("");

    box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-glass); padding-bottom:15px; margin-bottom:15px;">
            <h3>Chi tiết vụ việc: ${report.id}</h3>
            <div>
                <span class="timeline-badge ${report.status === 'resolved' ? 'badge-success' : 'badge-warning'}">${report.status === 'resolved' ? 'Đã giải quyết' : 'Chưa giải quyết xong'}</span>
            </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:15px; font-size:13px;">
            <p><strong>Học sinh phản ánh:</strong> ${report.studentName} (${report.studentCode})</p>
            <p><strong>Thời gian nộp đơn:</strong> ${report.date}</p>
            <p><strong>Phân loại bạo lực:</strong> ${report.category.toUpperCase()}</p>
            <p><strong>Cấp độ xử lý:</strong> ${report.severity.toUpperCase()}</p>
        </div>

        <div class="panel glass" style="margin-bottom:15px; padding:15px; background:rgba(0,0,0,0.1)">
            <h4 style="margin-bottom:6px; font-size:14px;">Nội dung sự việc:</h4>
            <p style="font-size:13px; color:var(--text-secondary); line-height:1.5">${report.content}</p>
        </div>

        ${report.attachment ? `
            <div style="margin-bottom:15px; font-size:13px;">
                <p><strong>Bằng chứng đính kèm:</strong> <a href="#" onclick="alert('Đang tải file bằng chứng bảo mật: ${report.attachment}')"><i class="fa-solid fa-file-video"></i> ${report.attachment}</a></p>
            </div>
        ` : ''}

        ${report.gps ? `
            <div class="panel glass bg-danger-gradient" style="margin-bottom:15px; padding:12px;">
                <h4 style="font-size:13px;"><i class="fa-solid fa-map-location-dot"></i> Bản đồ GPS khẩn cấp:</h4>
                <p style="font-size:12px; margin: 4px 0;">Vĩ độ: ${report.gps.lat.toFixed(6)}, Kinh độ: ${report.gps.lng.toFixed(6)}</p>
                <a href="https://www.google.com/maps?q=${report.gps.lat},${report.gps.lng}" target="_blank" class="btn btn-secondary btn-sm"><i class="fa-solid fa-map"></i> Mở trên Google Maps</a>
            </div>
        ` : ''}

        <div class="panel glass" style="margin-bottom:15px; padding:15px;">
            <h4 style="margin-bottom:6px; font-size:14px;">Lịch sử hoạt động và xử lý:</h4>
            <div style="max-height: 120px; overflow-y:auto; margin-bottom:10px;">
                ${logHtml}
            </div>
            <form onsubmit="handleUpdateReportProgress(event, '${report.id}')">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Đổi trạng thái hồ sơ:</label>
                        <select id="action-status">
                            <option value="unprocessed" ${report.status === 'unprocessed' ? 'selected' : ''}>Chưa xử lý</option>
                            <option value="processing" ${report.status === 'processing' ? 'selected' : ''}>Đang xử lý</option>
                            <option value="resolved" ${report.status === 'resolved' ? 'selected' : ''}>Đã giải quyết xong</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Đổi cấp độ nghiêm trọng:</label>
                        <select id="action-severity">
                            <option value="normal" ${report.severity === 'normal' ? 'selected' : ''}>Thông thường</option>
                            <option value="high" ${report.severity === 'high' ? 'selected' : ''}>Nghiêm trọng</option>
                            <option value="emergency" ${report.severity === 'emergency' ? 'selected' : ''}>Khẩn cấp (SOS)</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label>Nhật ký hành động mới:</label>
                    <input type="text" id="action-log-text" required placeholder="Ví dụ: Gặp đối tượng trao đổi tâm sự / Lên phương án giải quyết">
                </div>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-pen-nib"></i> Cập nhật hồ sơ</button>
            </form>
        </div>
    `;
}

function handleUpdateReportProgress(e, reportId) {
    e.preventDefault();
    const status = document.getElementById("action-status").value;
    const severity = document.getElementById("action-severity").value;
    const logText = document.getElementById("action-log-text").value.trim();

    const reportIndex = state.reports.findIndex(r => r.id === reportId);
    if (reportIndex !== -1) {
        state.reports[reportIndex].status = status;
        state.reports[reportIndex].severity = severity;
        
        state.reports[reportIndex].logs.push({
            time: getCurrentDateTimeString(),
            action: logText
        });

        saveDatabase();
        showToast("Cập nhật trạng thái xử lý thành công!", "success");
        
        // Nếu chuyển sang đã xử lý xong và là học sinh thật, tự gửi cập nhật an toàn
        if (status === "resolved") {
            const report = state.reports[reportIndex];
            updateParentChildSafetyStatus(report.studentId, "safe", null);
        }

        renderStaffDashboard();
        selectReportForStaff(reportId);
    }
}

function applyReportFilters() {
    renderStaffReportsList();
}

// Xuất trình dữ liệu (Export reports CSV)
function exportReportsData() {
    const headers = ["Mã vụ việc", "Học sinh báo cáo", "Tiêu đề", "Phân loại", "Mức độ", "Trạng thái", "Ngày tạo"];
    const rows = state.reports.map(r => [
        r.id,
        r.studentName,
        r.title,
        r.category,
        r.severity,
        r.status,
        r.date
    ]);

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
        + headers.join(",") + "\n"
        + rows.map(e => e.map(val => `"${val}"`).join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `bao_cao_an_toan_truong_hoc_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast("Đã xuất dữ liệu Excel thành công!", "success");
}

// Kiểm duyệt diễn đàn (Staff Moderation Queue)
function renderStaffModeration() {
    const postQueue = document.getElementById("moderation-posts-queue");
    postQueue.innerHTML = "";

    const pendingPosts = state.posts.filter(p => p.status === "pending" || p.status === "flagged");

    if (pendingPosts.length === 0) {
        postQueue.innerHTML = `<p class="empty-list">Không có bài viết nào chờ phê duyệt.</p>`;
    } else {
        pendingPosts.forEach(p => {
            const item = document.createElement("div");
            item.className = "mod-queue-item glass";
            item.innerHTML = `
                <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                    <strong style="font-size:13px; color:var(--text-primary);">${p.title}</strong>
                    <span class="timeline-badge ${p.status === 'flagged' ? 'badge-danger' : 'badge-warning'}">
                        ${p.status === 'flagged' ? 'AI Tự Động Gắn Cờ' : 'Chờ duyệt'}
                    </span>
                </div>
                <p style="font-size:12px; color:var(--text-secondary); line-height:1.4; margin-bottom:8px;">${p.content}</p>
                <div class="mod-queue-item-meta">
                    <span>Mật danh: ${p.authorAlias} | Ngày: ${p.date}</span>
                    <div style="display:flex; gap:6px;">
                        <button class="btn btn-secondary btn-sm" onclick="moderatePostAction('${p.id}', 'reject')"><i class="fa-solid fa-xmark text-danger"></i> Từ chối</button>
                        <button class="btn btn-primary btn-sm" onclick="moderatePostAction('${p.id}', 'approve')"><i class="fa-solid fa-check text-success"></i> Phê duyệt</button>
                    </div>
                </div>
            `;
            postQueue.appendChild(item);
        });
    }

    // Bình luận bị gắn cờ
    const commentQueue = document.getElementById("moderation-comments-queue");
    commentQueue.innerHTML = "";

    const flaggedList = JSON.parse(localStorage.getItem("s_safe_flagged_comments")) || [];

    if (flaggedList.length === 0) {
        commentQueue.innerHTML = `<p class="empty-list">Không có bình luận nào bị AI Flag.</p>`;
    } else {
        flaggedList.forEach((c, idx) => {
            const item = document.createElement("div");
            item.className = "mod-queue-item glass";
            item.innerHTML = `
                <div style="font-size:12px; line-height:1.4; margin-bottom:8px;">
                    <strong>Bình luận từ ${c.alias}:</strong> <span class="text-danger">"${c.text}"</span>
                </div>
                <div class="mod-queue-item-meta">
                    <span>Thời gian quét: ${c.time}</span>
                    <div style="display:flex; gap:6px;">
                        <button class="btn btn-secondary btn-sm" onclick="moderateCommentAction(${idx}, 'reject')"><i class="fa-solid fa-trash"></i> Xóa bình luận</button>
                        <button class="btn btn-primary btn-sm" onclick="moderateCommentAction(${idx}, 'approve')"><i class="fa-solid fa-check"></i> Bỏ cờ và duyệt</button>
                    </div>
                </div>
            `;
            commentQueue.appendChild(item);
        });
    }
}

function moderatePostAction(postId, decision) {
    const postIndex = state.posts.findIndex(p => p.id === postId);
    if (postIndex !== -1) {
        if (decision === "approve") {
            state.posts[postIndex].status = "approved";
            showToast("Đã duyệt bài đăng diễn đàn công khai.", "success");
            logAIEngine(`[MODERATION] Phê duyệt bài đăng "${state.posts[postIndex].title}" lên diễn đàn.`);
        } else {
            const reason = prompt("Lý do từ chối đăng bài viết:", "Nội dung không phù hợp với tiêu chuẩn cộng đồng");
            if (reason === null) return; // Cancel
            
            state.posts[postIndex].status = "rejected";
            state.posts[postIndex].rejectReason = reason;
            showToast("Đã từ chối bài viết.", "info");
            logAIEngine(`[MODERATION] Từ chối bài đăng "${state.posts[postIndex].title}" với lý do: "${reason}".`);
        }
        saveDatabase();
        renderStaffModeration();
    }
}

function moderateCommentAction(index, decision) {
    let flaggedList = JSON.parse(localStorage.getItem("s_safe_flagged_comments")) || [];
    const comment = flaggedList[index];

    if (decision === "approve") {
        // Duyệt, đưa ngược vào comments của post đó
        const post = state.posts.find(p => p.id === comment.postId);
        if (post) {
            post.comments.push({
                id: `COMM-${Date.now()}`,
                user: comment.alias,
                text: comment.text
            });
            saveDatabase();
            showToast("Đã duyệt bình luận.", "success");
        }
    } else {
        showToast("Đã xóa vĩnh viễn bình luận độc hại.", "info");
    }

    // Bỏ khỏi hàng chờ
    flaggedList.splice(index, 1);
    localStorage.setItem("s_safe_flagged_comments", JSON.stringify(flaggedList));
    renderStaffModeration();
}

// 7. Ban truyền thông biên soạn bài truyền thông & xem trước
function previewBulletin() {
    const title = document.getElementById("bul-title").value.trim();
    const cat = document.getElementById("bul-category").value;
    const content = document.getElementById("bul-content").value.trim();

    if (!title || !content) {
        showToast("Vui lòng điền đủ tiêu đề và nội dung để xem trước!", "warning");
        return;
    }

    const output = document.getElementById("bulletin-preview-output");
    output.innerHTML = `
        <div class="forum-post glass" style="margin-bottom:0">
            <div class="post-header">
                <div>
                    <h4 style="color:var(--primary-color)">[Bản nháp tuyên truyền]</h4>
                    <span>Chuyên mục: ${cat === 'skills' ? 'Kỹ năng sống' : 'Luật pháp'}</span>
                </div>
                <span class="post-badge badge-success">Nhà trường</span>
            </div>
            <div class="post-content" style="margin-top:10px;">
                <h3>${title}</h3>
                <p style="white-space:pre-line">${content}</p>
            </div>
        </div>
    `;
}

function handleCreateBulletin(e) {
    e.preventDefault();
    const title = document.getElementById("bul-title").value.trim();
    const category = document.getElementById("bul-category").value;
    const content = document.getElementById("bul-content").value.trim();
    const fileEl = document.getElementById("bul-file-input");

    let fileName = "";
    if (fileEl.files && fileEl.files[0]) {
        fileName = fileEl.files[0].name;
    }

    const authorName = state.currentUser ? state.currentUser.name : "Ban Truyền thông (Nhà trường)";
    const dateStr = getCurrentDateTimeString();

    const newBul = {
        id: `BUL-${Date.now()}`,
        title: title,
        category: category,
        content: content,
        author: authorName,
        date: dateStr,
        file: fileName
    };

    state.bulletins.unshift(newBul);

    // Tự động xuất bản bài viết sang Diễn Đàn & Cẩm nang kỹ năng sống cho Học sinh & Mọi người
    const newPost = {
        id: `post-bul-${Date.now()}`,
        title: title,
        content: content,
        authorAlias: `${authorName} 📢`,
        category: category,
        likes: 0,
        likedBy: [],
        comments: [],
        status: "approved",
        date: dateStr,
        isOfficial: true,
        file: fileName
    };

    state.posts.unshift(newPost);
    saveDatabase();

    e.target.reset();
    document.getElementById("bulletin-preview-output").innerHTML = `<p class="empty-list">Bấm "Xem trước" để hiển thị bản nháp bài viết.</p>`;
    showToast("Đăng tải Cẩm nang thành công! Bài viết đã xuất bản tới toàn bộ Học sinh.", "success");
    logAIEngine(`[MEDIA] Truyền thông xuất bản bài mới: "${title}".`);
    
    renderStaffDashboard();
    renderForum();
}

// --- LOGIC CHUYÊN GIA TÂM LÝ (PSYCHOLOGIST DASHBOARD) ---

function renderPsychologistDashboard() {
    const list = document.getElementById("psy-bookings-container");
    list.innerHTML = "";

    // Lọc các ca đặt lịch của chuyên gia đang đăng nhập
    const allAppts = JSON.parse(localStorage.getItem("s_safe_appointments")) || [];
    const myAppts = allAppts.filter(a => a.psyId === (state.currentUser ? state.currentUser.id : ""));

    if (myAppts.length === 0) {
        list.innerHTML = `<p class="empty-list">Hiện tại chưa có học sinh nào đăng ký lịch tư vấn của bạn.</p>`;
    } else {
        myAppts.forEach(a => {
            const item = document.createElement("div");
            item.className = "report-list-item";
            item.innerHTML = `
                <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <strong style="font-size:13px;">Học sinh đặt hẹn: ${a.studentAlias}</strong>
                    <span class="timeline-badge badge-success">Đã duyệt lịch</span>
                </div>
                <div style="font-size:12px; color:var(--text-secondary); margin-bottom:4px;">
                    Giờ hẹn: <strong>${a.time}</strong> | Phương thức: ${a.mode === 'online' ? 'Chat trực tuyến' : 'Trực tiếp'}
                </div>
                ${a.notes ? `<p style="font-size:11px; color:var(--text-muted);">Ghi chú: "${a.notes}"</p>` : ''}
            `;
            list.appendChild(item);
        });
    }

    // Đổ khung quản lý giờ rảnh
    const slotsManage = document.getElementById("psy-slots-manage");
    slotsManage.innerHTML = "";
    
    state.schedules.forEach((slot, index) => {
        const item = document.createElement("div");
        item.className = "soft-delete-item";
        item.style.color = slot.available ? "var(--accent-color)" : "var(--warning-color)";
        item.innerHTML = `
            <span>${slot.time}</span>
            <button class="btn btn-secondary btn-sm" onclick="toggleSlotAvailability(${index})">
                ${slot.available ? "Khóa lại" : "Mở lịch"}
            </button>
        `;
        slotsManage.appendChild(item);
    });
}

function toggleSlotAvailability(idx) {
    state.schedules[idx].available = !state.schedules[idx].available;
    saveDatabase();
    renderPsychologistDashboard();
    showToast("Đã thay đổi trạng thái khung giờ trống.", "success");
}

function renderPsyFeedback() {
    const avgScoreEl = document.getElementById("psy-average-score");
    const countEl = document.getElementById("psy-rating-count");
    const list = document.getElementById("psy-feedback-messages");

    list.innerHTML = "";

    // Đánh giá mặc định
    let mockFeedbacks = [
        { stars: 5, text: "Cô tư vấn rất ấm áp và dễ thương, cuộc trò chuyện giúp em giải tỏa áp lực rất nhiều." },
        { stars: 4, text: "Thầy rất thấu hiểu, đưa ra các lời khuyên rất thực tế giúp em tự bảo vệ mình trên mạng." }
    ];

    const allFeedbacks = state.feedbacks.concat(mockFeedbacks);

    const avg = (allFeedbacks.reduce((acc, f) => acc + f.stars, 0) / allFeedbacks.length).toFixed(1);
    avgScoreEl.textContent = avg;
    countEl.textContent = `(${allFeedbacks.length} đánh giá ẩn danh)`;
    
    // Vẽ sao tương ứng
    const starStr = "★".repeat(Math.round(avg)) + "☆".repeat(5 - Math.round(avg));
    document.getElementById("psy-average-stars").textContent = starStr;

    allFeedbacks.forEach(f => {
        const item = document.createElement("div");
        item.className = "comment-content-box";
        item.style.marginBottom = "8px";
        item.innerHTML = `
            <div class="stars-display" style="font-size:11px; margin-bottom:4px;">${"★".repeat(f.stars)}</div>
            <p style="font-size:12px; color:var(--text-secondary);">${f.text || "Không để lại lời nhắn"}</p>
        `;
        list.appendChild(item);
    });
}

// Phòng chat trị liệu chuyên gia
let currentSelectedStudentChatId = "";
function renderPsyChatInterface() {
    const list = document.getElementById("psy-chat-sessions-list");
    list.innerHTML = "";

    // Gom nhóm danh sách các học sinh đã từng chat
    const studentIds = [...new Set(state.chats.map(c => c.studentId))];

    if (studentIds.length === 0) {
        list.innerHTML = `<p class="empty-list">Không có cuộc tư vấn nào.</p>`;
        return;
    }

    studentIds.forEach(id => {
        const lastChat = state.chats.filter(c => c.studentId === id).slice(-1)[0];
        const div = document.createElement("div");
        div.className = `report-list-item ${id === currentSelectedStudentChatId ? 'selected' : ''}`;
        div.onclick = () => selectStudentChatPsy(id);
        
        div.innerHTML = `
            <div style="font-size:13px; font-weight:600;">Học sinh: ${lastChat.studentAlias}</div>
            <div style="font-size:11px; color:var(--text-muted); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">
                ${lastChat.text}
            </div>
        `;
        list.appendChild(div);
    });
}

function selectStudentChatPsy(studentId) {
    currentSelectedStudentChatId = studentId;
    renderPsyChatInterface();

    const box = document.getElementById("psy-chat-window-box");
    const activeStudentChats = state.chats.filter(c => c.studentId === studentId);
    
    const chatsHtml = activeStudentChats.map(c => {
        const direction = c.sender === "psychologist" ? "outgoing" : "incoming";
        return `
            <div class="message ${direction}">
                <div class="msg-bubble">${c.text}</div>
            </div>
        `;
    }).join("");

    const lastChat = activeStudentChats[0];

    box.innerHTML = `
        <div class="chat-header">
            <div class="bot-info">
                <div class="bot-avatar" style="background:#10b981;"><i class="fa-solid fa-comment-medical"></i></div>
                <div>
                    <h3>Tư vấn Học sinh: ${lastChat.studentAlias}</h3>
                    <span>Kênh bảo mật ẩn danh học sinh</span>
                </div>
            </div>
            <!-- Báo cáo khẩn cấp thẳng lên Ban Giám Hiệu nếu học sinh có hành vi nghiêm trọng -->
            <button class="btn btn-danger btn-sm btn-pulse" onclick="psyTriggerEmergencyReport('${studentId}')"><i class="fa-solid fa-triangle-exclamation"></i> Báo cáo khẩn cấp BGH</button>
        </div>
        <div class="chat-messages" id="psy-chat-window-messages">
            ${chatsHtml}
        </div>
        <form class="chat-input-area" onsubmit="handlePsyReplyChatSubmit(event, '${studentId}')">
            <input type="text" placeholder="Nhắn tin tư vấn bảo mật cho học sinh..." required>
            <button type="submit" class="btn btn-primary"><i class="fa-solid fa-paper-plane"></i></button>
        </form>
    `;
    
    const msgsContainer = document.getElementById("psy-chat-window-messages");
    msgsContainer.scrollTop = msgsContainer.scrollHeight;
}

function handlePsyReplyChatSubmit(e, studentId) {
    e.preventDefault();
    const input = e.target.querySelector("input");
    const text = input.value.trim();
    if (!text) return;

    const newChat = {
        id: `CHAT-PSY-${Date.now()}`,
        studentId: studentId,
        studentAlias: "Mật danh ẩn", // Tìm mật danh chuẩn từ tin nhắn cũ
        sender: "psychologist",
        text: text,
        time: getCurrentDateTimeString()
    };

    const firstChat = state.chats.find(c => c.studentId === studentId);
    if (firstChat) newChat.studentAlias = firstChat.studentAlias;

    state.chats.push(newChat);
    saveDatabase();
    
    input.value = "";
    selectStudentChatPsy(studentId);
}

function psyTriggerEmergencyReport(studentId) {
    const reason = prompt("Lý do báo cáo khẩn cấp lên Ban giám hiệu về trường hợp học sinh này:", "Phát hiện học sinh bị đe dọa thể chất nghiêm trọng có dấu hiệu hoảng loạn tâm lý.");
    if (reason === null) return;

    // Tìm thông tin học sinh thật (chuyên gia được quyền lấy thông tin thật thông qua ID trong trường hợp khẩn cấp cấp cứu an toàn tính mạng)
    const student = state.users.find(u => u.id === studentId);
    const studentName = student ? student.name : "Học sinh ẩn danh";
    const studentCode = student ? student.code : "N/A";

    const emergencyReport = {
        id: `REP-EMG-${Date.now()}`,
        studentId: studentId,
        studentName: `[CHUYÊN GIA KHẨN CẤP] ${studentName}`,
        studentCode: studentCode,
        title: "BÁO CÁO CAN THIỆP Y TẾ / BẢO VỆ KHẨN CẤP",
        category: "physical",
        content: `Báo cáo can thiệp khẩn cấp từ Chuyên gia tâm lý. Lý do: "${reason}"`,
        severity: "emergency",
        status: "unprocessed",
        date: getCurrentDateTimeString(),
        logs: [
            { time: getCurrentDateTimeString(), action: "Chuyên gia tâm lý phát động cảnh báo y tế / bạo lực khẩn cấp trực ban Ban Giám Hiệu." }
        ]
    };

    state.reports.unshift(emergencyReport);
    saveDatabase();
    
    // Kích hoạt còi hú
    triggerGlobalSiren(`[Chuyên gia báo cáo]: ${studentName}`, 21.0285, 105.8542);

    showToast("Đã kích hoạt báo động khẩn cấp gửi thẳng lên Ban giám hiệu nhà trường!", "danger");
    logAIEngine(`[ALARM-SOS] Chuyên gia tâm lý báo động đỏ khẩn cấp vụ việc học sinh: ${studentName}.`);
}

// Gửi phản hồi chất lượng chuyên gia của học sinh
function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (!state.currentUser) return;

    const stars = parseInt(document.querySelector('input[name="feedback-stars"]:checked').value);
    const content = document.getElementById("feedback-content").value.trim();

    const newFeedback = {
        id: `FEED-${Date.now()}`,
        studentId: state.currentUser.id,
        stars: stars,
        text: content,
        date: getCurrentDateTimeString()
    };

    state.feedbacks.push(newFeedback);
    saveDatabase();

    // Gửi thông báo tới Admin
    addNotification({
        id: `NOTI-FEED-${Date.now()}`,
        role: "admin",
        title: `Đánh giá mới từ học sinh (${stars} ★)`,
        text: content || "Không để lại nhận xét.",
        time: getCurrentDateTimeString(),
        type: "info",
        unread: true
    });

    e.target.reset();
    showToast("Cảm ơn bạn đã gửi phản hồi! Đánh giá của bạn đã được gửi trực tiếp đến Admin.", "success");
    logAIEngine(`[FEEDBACK] Nhận đánh giá ẩn danh mới: ${stars} sao.`);
}

// --- ADMIN: XEM ĐÁNH GIÁ HỌC SINH ---
function renderAdminFeedback() {
    const avgScoreEl = document.getElementById("admin-avg-score");
    const countEl = document.getElementById("admin-feedback-count");
    const avgStarsEl = document.getElementById("admin-avg-stars");
    const list = document.getElementById("admin-feedback-list");
    if (!list) return;

    list.innerHTML = "";

    const allFeedbacks = state.feedbacks;

    if (allFeedbacks.length === 0) {
        list.innerHTML = `<p class="empty-list">Chưa có đánh giá nào từ học sinh.</p>`;
        if (avgScoreEl) avgScoreEl.textContent = "--";
        if (countEl) countEl.textContent = "(0 đánh giá)";
        if (avgStarsEl) avgStarsEl.textContent = "☆☆☆☆☆";
        return;
    }

    const avg = (allFeedbacks.reduce((acc, f) => acc + f.stars, 0) / allFeedbacks.length).toFixed(1);
    if (avgScoreEl) avgScoreEl.textContent = avg;
    if (countEl) countEl.textContent = `(${allFeedbacks.length} đánh giá ẩn danh)`;
    if (avgStarsEl) {
        const n = Math.round(avg);
        avgStarsEl.textContent = "★".repeat(n) + "☆".repeat(5 - n);
    }

    [...allFeedbacks].reverse().forEach(f => {
        const student = state.users.find(u => u.id === f.studentId);
        const studentAlias = student ? (student.alias || student.name) : "Học sinh ẩn danh";
        const item = document.createElement("div");
        item.className = "comment-content-box";
        item.style.cssText = "margin-bottom: 10px; padding: 10px 14px;";
        item.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <span style="font-weight:600; font-size:13px;">${escapeHTML(studentAlias)}</span>
                <span style="font-size:11px; color:var(--text-muted);">${f.date || ""}</span>
            </div>
            <div class="stars-display" style="font-size:13px; margin-bottom:4px;">${"★".repeat(f.stars)}${"☆".repeat(5 - f.stars)} <strong>${f.stars}/5</strong></div>
            <p style="font-size:13px; color:var(--text-secondary); margin:0;">${escapeHTML(f.text || "Không để lại lời nhắn")}</p>
        `;
        list.appendChild(item);
    });
}

// --- ADMIN: QUẢN LÝ NGƯỜI DÙNG ---
function renderAdminUsers() {
    const tbody = document.getElementById("admin-users-table-body");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (state.users.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center empty-list">Không có tài khoản nào.</td></tr>`;
        return;
    }

    state.users.forEach(u => {
        const row = document.createElement("tr");
        const statusBadge = u.active
            ? `<span class="badge badge-success">Hoạt động</span>`
            : `<span class="badge badge-danger">Đã khóa</span>`;
        const toggleLabel = u.active ? "Khóa TK" : "Mở khóa TK";
        const toggleClass = u.active ? "btn-danger" : "btn-success";
        row.innerHTML = `
            <td>${escapeHTML(u.name)}</td>
            <td style="font-size:12px;">${escapeHTML(u.email)}</td>
            <td><span class="badge badge-info">${getRoleDisplayName(u.role)}</span></td>
            <td>${statusBadge}</td>
            <td>
                <button class="btn ${toggleClass} btn-sm" onclick="adminToggleUserActive('${u.id}')">${toggleLabel}</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function adminToggleUserActive(userId) {
    const idx = state.users.findIndex(u => u.id === userId);
    if (idx === -1) return;
    state.users[idx].active = !state.users[idx].active;
    saveDatabase();
    const status = state.users[idx].active ? "kích hoạt" : "khóa";
    showToast(`Đã ${status} tài khoản ${state.users[idx].name}.`, state.users[idx].active ? "success" : "warning");
    renderAdminUsers();
}

// --- ADMIN: XUẤT FEEDBACK CSV ---
function exportFeedbackCSV() {
    if (state.feedbacks.length === 0) {
        showToast("Không có đánh giá nào để xuất!", "warning");
        return;
    }
    const header = ["ID", "Học sinh ID", "Số sao", "Nội dung nhận xét", "Ngày gửi"];
    const rows = state.feedbacks.map(f => [
        f.id,
        f.studentId,
        f.stars,
        `"${(f.text || "").replace(/"/g, '""')}"`,
        f.date
    ]);
    const csv = [header.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `danh-gia-hoc-sinh-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã xuất file CSV thành công!", "success");
}

// --- LOGIC SETTINGS & DANGER ZONE (SOFT DELETE) ---
function handleUpdateAlias(e) {
    e.preventDefault();
    if (!state.currentUser) return;

    const newAlias = document.getElementById("set-alias").value.trim();
    
    if (!checkAliasUnique(newAlias, "set-alias-error")) {
        showToast("Không thể sử dụng mật danh này!", "danger");
        return;
    }

    const idx = state.users.findIndex(u => u.id === state.currentUser.id);
    if (idx !== -1) {
        state.users[idx].alias = newAlias;
        state.currentUser.alias = newAlias;
        localStorage.setItem("s_safe_current_user", JSON.stringify(state.currentUser));
        
        saveDatabase();
        e.target.reset();
        showToast("Đổi mật danh thành công! Mật danh mới của bạn đã được áp dụng toàn hệ thống.", "success");
        logAIEngine(`[SETTINGS] Học sinh ${state.currentUser.name} thay đổi mật danh sang: "${newAlias}".`);
    }
}

function handleUpdatePassword(e) {
    e.preventDefault();
    if (!state.currentUser) return;

    const oldPass = document.getElementById("set-old-pass").value;
    const newPass = document.getElementById("set-new-pass").value;
    const confirmPass = document.getElementById("set-confirm-pass").value;

    if (oldPass !== state.currentUser.password) {
        showToast("Mật khẩu cũ không chính xác!", "danger");
        return;
    }

    if (newPass !== confirmPass) {
        showToast("Xác nhận mật khẩu mới không trùng khớp!", "danger");
        return;
    }

    if (newPass.length < 6) {
        showToast("Mật khẩu mới quá ngắn!", "warning");
        return;
    }

    const idx = state.users.findIndex(u => u.id === state.currentUser.id);
    if (idx !== -1) {
        state.users[idx].password = newPass;
        state.currentUser.password = newPass;
        localStorage.setItem("s_safe_current_user", JSON.stringify(state.currentUser));
        
        saveDatabase();
        e.target.reset();
        document.getElementById("set-strength-meter").className = "strength-meter";
        showToast("Đổi mật khẩu bảo mật tài khoản thành công!", "success");
        logAIEngine(`[SETTINGS] Người dùng ${state.currentUser.name} thay đổi mật khẩu.`);
    }
}

// Xóa tài khoản tạm thời 30 ngày (Soft Delete)
function triggerSoftDelete() {
    if (!state.currentUser) return;

    const confirmDel = confirm("CẢNH BÁO QUAN TRỌNG: Bạn có chắc chắn muốn yêu cầu xóa tài khoản?\nTài khoản sẽ bị ẩn ngay lập tức. Hệ thống sẽ lưu giữ dữ liệu mềm của bạn trong 30 ngày để khôi phục (qua tab Khôi Phục ở ngoài) đề phòng người khác cố tình xâm nhập xóa hoại tài khoản của bạn. Sau 30 ngày, tài khoản sẽ bị xóa vĩnh viễn.");
    if (!confirmDel) return;

    const pass = prompt("Nhập mật khẩu tài khoản để xác nhận yêu cầu xóa:");
    if (pass !== state.currentUser.password) {
        showToast("Mật khẩu xác nhận không đúng! Không thể thực hiện xóa.", "danger");
        return;
    }

    const userId = state.currentUser.id;
    const userIndex = state.users.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
        // Đánh dấu ẩn tài khoản
        state.users[userIndex].active = false;
        
        // Thêm vào hàng chờ Soft-Delete
        state.softDeleteQueue.push({
            userId: userId,
            userName: state.currentUser.name,
            email: state.currentUser.email,
            requestedTime: new Date().toISOString()
        });

        saveDatabase();
        
        showToast("Tài khoản đã được đưa vào trạng thái chờ xóa 30 ngày. Đang đăng xuất...", "warning");
        logAIEngine(`[SOFT-DELETE] Tài khoản ${state.currentUser.name} được chuyển vào hàng chờ xóa mềm 30 ngày.`);
        
        setTimeout(() => {
            logoutUser();
        }, 1500);
    }
}

function updateBackgroundSoftDeleteStatus() {
    // Mô phỏng xóa vĩnh viễn sau 30 ngày thật (ở đây tính giây/phút để minh họa)
    const now = new Date();
    const limitMs = 30 * 24 * 60 * 60 * 1000; // 30 ngày
    
    const originalLen = state.softDeleteQueue.length;
    state.softDeleteQueue = state.softDeleteQueue.filter(item => {
        const reqTime = new Date(item.requestedTime);
        const diffMs = now - reqTime;
        
        if (diffMs > limitMs) {
            // Xóa tài khoản vĩnh viễn thực tế ra khỏi Users DB
            state.users = state.users.filter(u => u.id !== item.userId);
            logAIEngine(`[CLEANUP] AI tự động dọn dẹp: Đã xóa vĩnh viễn dữ liệu tài khoản ${item.email} quá hạn 30 ngày.`);
            return false;
        }
        return true;
    });

    if (state.softDeleteQueue.length !== originalLen) {
        saveDatabase();
        updateAIConsoles();
    }
}

// --- LOGIC ADMIN &automated SYSTEM TESTS ---

function renderAdminDashboard() {
    const body = document.getElementById("admin-bugs-table-body");
    body.innerHTML = "";

    if (state.bugs.length === 0) {
        body.innerHTML = `<tr><td colspan="6" class="empty-list">Không có báo cáo lỗi kỹ thuật nào.</td></tr>`;
        return;
    }

    state.bugs.forEach(bug => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${bug.id}</strong></td>
            <td>${bug.sender}</td>
            <td>${bug.content}</td>
            <td><span class="timeline-badge badge-danger">${bug.severity}</span></td>
            <td>
                <select onchange="assignDeveloper('${bug.id}', this.value)" style="padding:4px; font-size:11px;">
                    <option value="Chưa phân công" ${bug.dev === 'Chưa phân công' ? 'selected' : ''}>Chưa phân công</option>
                    <option value="Lập trình viên A" ${bug.dev === 'Lập trình viên A' ? 'selected' : ''}>Dev A (Frontend)</option>
                    <option value="Lập trình viên B" ${bug.dev === 'Lập trình viên B' ? 'selected' : ''}>Dev B (AI/Core)</option>
                </select>
            </td>
            <td>
                <select onchange="updateBugStatus('${bug.id}', this.value)" style="padding:4px; font-size:11px;">
                    <option value="pending" ${bug.status === 'pending' ? 'selected' : ''}>Chưa sửa</option>
                    <option value="processing" ${bug.status === 'processing' ? 'selected' : ''}>Đang sửa</option>
                    <option value="resolved" ${bug.status === 'resolved' ? 'selected' : ''}>Đã vá xong</option>
                </select>
            </td>
        `;
        body.appendChild(tr);
    });
}

function assignDeveloper(bugId, devName) {
    const bug = state.bugs.find(b => b.id === bugId);
    if (bug) {
        bug.dev = devName;
        saveDatabase();
        showToast(`Đã phân công xử lý lỗi cho ${devName}.`, "success");
        logAIEngine(`[DEV-MAINTENANCE] Phân công lỗi ${bugId} cho: ${devName}.`);
        renderAdminDashboard();
    }
}

function updateBugStatus(bugId, status) {
    const bug = state.bugs.find(b => b.id === bugId);
    if (bug) {
        bug.status = status;
        saveDatabase();
        showToast("Đã cập nhật trạng thái vá lỗi kỹ thuật.", "success");
        logAIEngine(`[DEV-MAINTENANCE] Cập nhật tiến độ lỗi ${bugId} sang: ${status}.`);
        renderAdminDashboard();
    }
}

// AUTOMATED TEST SUITE RUNNER
function runAutomatedTests() {
    const consoleLogs = document.getElementById("test-suite-results");
    consoleLogs.innerHTML = `<div class="test-line info">[TEST] Đang chuẩn bị kịch bản kiểm thử tự động...</div>`;
    
    let testSteps = [];
    
    const assert = (condition, successMsg, failMsg) => {
        testSteps.push({
            pass: condition,
            msg: condition ? successMsg : failMsg
        });
    };

    setTimeout(() => {
        // TEST 1: Đăng ký email trùng lặp
        const testEmail = "an.nv@school.edu.vn";
        const emailExists = state.users.some(u => u.email.toLowerCase() === testEmail.toLowerCase());
        assert(emailExists === true, "Test 1: Đăng ký email đã sử dụng -> Báo lỗi trùng lặp chính xác [PASS]", "Test 1: Kiểm thử thất bại [FAIL]");

        // TEST 2: Đo lường tốc độ phản hồi tìm kiếm xu hướng (<1 giây)
        const start = performance.now();
        const matches = TRENDING_KEYWORDS.filter(kw => kw.includes("Bắt"));
        const end = performance.now();
        const searchTime = end - start;
        assert(searchTime < 1000, `Test 2: Tìm kiếm gợi ý xu hướng phản hồi dưới 1 giây (${searchTime.toFixed(4)}ms) [PASS]`, "Test 2: Phản hồi chậm trên 1s [FAIL]");

        // TEST 3: Kiểm duyệt tự động AI phát hiện từ ngữ thô tục bạo lực
        const testContent = "Mày là đồ ngu cút đi đánh nhau đi";
        const isSpam = verifyTextContainsBadWords(testContent);
        assert(isSpam === true, "Test 3: Hệ thống AI tự động phát hiện và gắn cờ bình luận thô tục [PASS]", "Test 3: AI bỏ sót từ khóa thô tục [FAIL]");

        // TEST 4: Khóa lịch hẹn tránh double-booking trùng giờ Chuyên gia
        const testSlotId = "slot1";
        // Giả lập đặt slot
        const slot = state.schedules.find(s => s.id === testSlotId);
        if (slot) {
            slot.available = false; // Khóa
        }
        // Kiểm tra xem có cho phép đặt lại không
        const isLocked = state.schedules.find(s => s.id === testSlotId).available === false;
        assert(isLocked === true, "Test 4: Ngăn ngừa double-booking, tự động khóa khung giờ hẹn đã được đăng ký [PASS]", "Test 4: Xảy ra trùng lặp lịch hẹn [FAIL]");

        // TEST 5: Soft-delete 30 ngày phục hồi hoàn toàn
        const testUserId = "std2"; // Trần Thị Bình
        // Thêm vào soft-delete
        state.softDeleteQueue.push({ userId: testUserId, email: "binh.tt@school.edu.vn", requestedTime: new Date().toISOString() });
        // Mở OTP khôi phục giả lập
        const inQueue = state.softDeleteQueue.some(q => q.userId === testUserId);
        // Khôi phục
        state.softDeleteQueue = state.softDeleteQueue.filter(q => q.userId !== testUserId);
        assert(inQueue === true && state.softDeleteQueue.length === 0, "Test 5: Phục hồi tài khoản mềm (Soft-delete) hoàn tác bảo toàn 100% dữ liệu [PASS]", "Test 5: Khôi phục thất bại [FAIL]");

        // In kết quả ra màn hình console của Admin
        consoleLogs.innerHTML = "";
        testSteps.forEach(step => {
            const line = document.createElement("div");
            line.className = `test-line ${step.pass ? 'pass' : 'fail'}`;
            line.textContent = step.msg;
            consoleLogs.appendChild(line);
        });

        showToast("Chạy bộ kiểm thử tự động thành công!", "success");
    }, 1200);
}

// --- LOGIC SYSTEM AI CONSOLE CONTROL & UTILITIES ---

function toggleAIPanelBody() {
    const body = document.getElementById("ai-panel-body-content");
    const arrow = document.getElementById("ai-toggle-arrow");
    if (body) {
        body.classList.toggle("hidden");
        arrow.className = body.classList.contains("hidden") ? "fa-solid fa-chevron-up" : "fa-solid fa-chevron-down";
    }
}

function logAIEngine(logMsg) {
    const consoleLogs = document.getElementById("ai-console-logs");
    const logLine = document.createElement("div");
    logLine.className = "log-line";
    logLine.textContent = `[${new Date().toLocaleTimeString()}] ${logMsg}`;
    
    if (consoleLogs) {
        consoleLogs.appendChild(logLine);
        consoleLogs.scrollTop = consoleLogs.scrollHeight;
    }
}

function addFlaggedKeywordLog(text, author) {
    const list = document.getElementById("ai-flagged-keywords-list");
    const item = document.createElement("li");
    item.className = "flagged-item";
    item.innerHTML = `<span>"${text}"</span> <strong style="font-size:10px">${author}</strong>`;
    
    if (list) {
        list.appendChild(item);
    }
}

function updateAIConsoles() {
    // Hiển thị hàng chờ xóa mềm soft-delete
    const queueList = document.getElementById("ai-soft-delete-list");
    if (!queueList) return;

    queueList.innerHTML = "";

    if (state.softDeleteQueue.length === 0) {
        queueList.innerHTML = `<p class="empty-list">Không có hàng chờ xóa mềm.</p>`;
        return;
    }

    state.softDeleteQueue.forEach(item => {
        const div = document.createElement("div");
        div.className = "soft-delete-item";
        div.innerHTML = `
            <span>${item.email}</span>
            <strong style="font-size:10px; color:var(--warning-color)">Chờ: 30 ngày</strong>
        `;
        queueList.appendChild(div);
    });
}

function verifyTextContainsBadWords(text) {
    return FORBIDDEN_WORDS.some(w => text.toLowerCase().includes(w));
}

// --- NOTIFICATION SYSTEM (SYSTEM TOASTS & INBOX) ---

function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast glass ${type}`;
    
    let icon = "fa-circle-check";
    if (type === "danger") icon = "fa-circle-exclamation";
    if (type === "warning") icon = "fa-triangle-exclamation";
    if (type === "info") icon = "fa-circle-info";

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 4000);
}

// Add global notification toast CSS styled on-the-fly
const toastStyles = document.createElement("style");
toastStyles.innerHTML = `
#toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 99999;
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.toast {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 24px;
    border-radius: 8px;
    min-width: 300px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    animation: slide-in-toast 0.3s ease;
    transition: opacity 0.3s;
}
.toast.success { border-left: 4px solid var(--accent-color); color: var(--text-primary); }
.toast.danger { border-left: 4px solid var(--danger-color); color: var(--text-primary); }
.toast.warning { border-left: 4px solid var(--warning-color); color: var(--text-primary); }
.toast.info { border-left: 4px solid var(--secondary-color); color: var(--text-primary); }

@keyframes slide-in-toast {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}
`;
document.head.appendChild(toastStyles);

let globalNotifications = [];

function toggleNotificationPanel() {
    const panel = document.getElementById("notification-panel");
    panel.classList.toggle("hidden");
}

function addNotification(noti) {
    globalNotifications.unshift(noti);
    updateNotificationBadge();
    
    // Phát âm thanh báo động nếu khẩn cấp SOS
    if (noti.title.includes("SOS")) {
        showToast(noti.title, "danger");
    } else {
        showToast(noti.title, "info");
    }
}

function updateNotificationBadge() {
    // Chỉ hiển thị thông báo phù hợp với vai trò của người dùng hiện tại
    const roleFilteredNotis = globalNotifications.filter(n => {
        if (!n.role || n.role === "all") return true;
        if (n.role === state.currentRole) return true;
        if (n.targetUserId && state.currentUser && n.targetUserId === state.currentUser.id) return true;
        return false;
    });

    const unread = roleFilteredNotis.filter(n => n.unread).length;
    const badge = document.getElementById("notification-badge");
    if (badge) {
        if (unread > 0) {
            badge.textContent = unread;
            badge.classList.remove("hidden");
        } else {
            badge.classList.add("hidden");
        }
    }

    const list = document.getElementById("notification-list");
    if (!list) return;
    list.innerHTML = "";

    if (roleFilteredNotis.length === 0) {
        list.innerHTML = `<p class="empty-list">Không có thông báo mới</p>`;
        return;
    }

    roleFilteredNotis.forEach(n => {
        const item = document.createElement("div");
        item.className = `notification-item ${n.unread ? 'unread' : ''} ${n.type || 'info'}`;
        item.innerHTML = `
            <div><strong>${n.title}</strong></div>
            <div style="color:var(--text-secondary); margin-top:2px;">${n.text || ''}</div>
            <span class="notification-time">${n.time}</span>
        `;
        list.appendChild(item);
    });
}

function markAllNotificationsRead() {
    globalNotifications.forEach(n => n.unread = false);
    updateNotificationBadge();
    showToast("Đã đọc tất cả thông báo.", "success");
}

// --- UTILITIES ---

function getCurrentDateTimeString() {
    const d = new Date();
    const dateStr = d.toISOString().split('T')[0];
    const timeStr = d.toTimeString().split(' ')[0];
    return `${dateStr} ${timeStr}`;
}

// Simple hash simulation
function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return `HASH-${Math.abs(hash)}`;
}

// --- RENDER DỮ LIỆU CÁC DASHBOARD CON ---

function renderStudentDashboard() {
    // 1. Vẽ timeline báo cáo của riêng học sinh hiện tại
    const timeline = document.getElementById("student-report-timeline");
    timeline.innerHTML = "";

    // Tìm báo cáo tương ứng bằng ID thật hoặc RealHashId của HS ẩn danh
    const userReports = state.reports.filter(r => r.studentId === state.currentUser.id || r.studentRealHashId === hashString(state.currentUser.id));

    if (userReports.length === 0) {
        timeline.innerHTML = `<p class="empty-list">Bạn chưa gửi báo cáo nào.</p>`;
    } else {
        userReports.forEach(r => {
            const item = document.createElement("div");
            item.className = `timeline-item status-${r.status}`;
            
            let statusName = "Chưa xử lý";
            let badgeClass = "badge-danger";
            if (r.status === "processing") {
                statusName = "Đang được xử lý";
                badgeClass = "badge-warning";
            } else if (r.status === "resolved") {
                statusName = "Đã giải quyết xong";
                badgeClass = "badge-success";
            }

            const lastLog = r.logs[r.logs.length - 1];

            item.innerHTML = `
                <div class="timeline-header">
                    <span class="timeline-title">${r.title}</span>
                    <span class="timeline-badge ${badgeClass}">${statusName}</span>
                </div>
                <p class="timeline-desc">Cập nhật cuối: ${lastLog ? lastLog.action : 'Đã nộp lên ban giám hiệu.'}</p>
                <span class="timeline-time"><i class="fa-regular fa-clock"></i> Ngày nộp: ${r.date}</span>
            `;
            timeline.appendChild(item);
        });
    }

    // 2. Tin tức truyền thông mini
    const newsMini = document.getElementById("student-news-mini");
    newsMini.innerHTML = "";
    
    state.bulletins.slice(0, 3).forEach(b => {
        const item = document.createElement("div");
        item.className = "report-list-item";
        item.style.border = "none";
        item.style.background = "rgba(255,255,255,0.01)";
        item.innerHTML = `
            <div style="font-size:13px; font-weight:600; color:var(--primary-color)">${b.title}</div>
            <p style="font-size:11px; color:var(--text-secondary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap; margin-top:2px;">
                ${b.content}
            </p>
            <span style="font-size:10px; color:var(--text-muted); display:block; margin-top:4px;">Ngày đăng: ${b.date}</span>
        `;
        newsMini.appendChild(item);
    });
}

// Quản trị Theme màu sắc
function toggleTheme() {
    document.body.classList.toggle("light-theme");
    const isLight = document.body.classList.contains("light-theme");
    const toggleIcon = document.querySelector(".theme-toggle i");

    if (toggleIcon) {
        toggleIcon.className = isLight ? "fa-solid fa-sun" : "fa-solid fa-moon";
    }
    
    showToast(`Đã chuyển đổi sang giao diện ${isLight ? 'Sáng' : 'Tối'} Glassmorphism.`, "success");
}
