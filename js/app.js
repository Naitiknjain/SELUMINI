const SUPABASE_URL = "https://wyijonupybzdafphuuyi.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind5aWpvbnVweWJ6ZGFmcGh1dXlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyMjkwMzgsImV4cCI6MjA5MDgwNTAzOH0.0_60-YM99ZINZrOtej37sGHxI809xwM2aul-GT1mr3M";

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);

const ADMIN_SECRET_CODE = "SELUMINI_ADMIN_2026";

let selectedRole = "";
let currentUser = null;
let alumni = [];
let filteredRecipients = [];
let allEvents = [];
let allResources = [];

/* ================= PARTICLES ================= */
function spawnParticles() {
    const container = document.getElementById("particles");
    if (!container) return;

    container.innerHTML = "";
    for (let i = 0; i < 30; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        p.style.left = Math.random() * 100 + "vw";
        p.style.animationDuration = (8 + Math.random() * 15) + "s";
        p.style.animationDelay = (Math.random() * 15) + "s";
        const size = 1 + Math.random() * 2;
        p.style.width = size + "px";
        p.style.height = size + "px";
        p.style.opacity = (0.2 + Math.random() * 0.4).toString();
        container.appendChild(p);
    }
}
spawnParticles();

/* ================= BASIC UI ================= */
function selectRole(role) {
    selectedRole = role;
    document.getElementById("selected-role-badge").innerText = role;
    document.getElementById("role-screen").style.display = "none";
    document.getElementById("auth-screen").style.display = "flex";
}

function goBackToRole() {
    document.getElementById("auth-screen").style.display = "none";
    document.getElementById("role-screen").style.display = "flex";
}

function togglePass() {
    const input = document.getElementById("login-password");
    const icon = document.getElementById("eye-icon");
    if (input.type === "password") {
        input.type = "text";
        icon.className = "fas fa-eye-slash";
    } else {
        input.type = "password";
        icon.className = "fas fa-eye";
    }
}

function openSignupModal() {
    document.getElementById("signup-modal").style.display = "flex";
}

function closeSignupModal() {
    document.getElementById("signup-modal").style.display = "none";
}

function openModal(title, body) {
    document.getElementById("m-title").innerText = title;
    document.getElementById("m-body").innerText = body;
    document.getElementById("modal").style.display = "flex";
}

function closeModal() {
    document.getElementById("modal").style.display = "none";
}

function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    const icon = document.getElementById("toast-icon");
    const msg = document.getElementById("toast-msg");

    msg.innerText = message;

    if (type === "error") {
        toast.style.background = "rgba(244,63,94,0.15)";
        toast.style.border = "1px solid rgba(244,63,94,0.35)";
        icon.className = "fas fa-circle-exclamation";
    } else {
        toast.style.background = "rgba(16,185,129,0.15)";
        toast.style.border = "1px solid rgba(16,185,129,0.35)";
        icon.className = "fas fa-circle-check";
    }

    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

function nav(sectionId, el) {
    console.log("NAV CALLED:", sectionId);

    const sections = document.querySelectorAll(".section");

    sections.forEach(sec => {
        sec.classList.remove("active");
    });

    const target = document.getElementById(sectionId);

    if (!target) {
        console.error("Section NOT FOUND:", sectionId);
        return;
    }

    target.classList.add("active");

    // highlight nav
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    if (el) el.classList.add("active");
}

function isAuthorizedUser() {
    return currentUser && currentUser.role === "admin";
}

/* ================= AUTH ================= */
async function signupUser() {
    const name = document.getElementById("signup-name").value.trim();
    const password = document.getElementById("signup-password").value.trim();
    const role = document.getElementById("signup-role").value;
    const adminCode = document.getElementById("signup-admin-code").value.trim();
    const email = document.getElementById("signup-college-email").value.trim().toLowerCase();

    if (!otpVerified) {
        showToast("Please verify OTP first", "error");
        return;
    }

    if (!name || !email || !password || !role) {
        showToast("Please fill all signup fields", "error");
        return;
    }

    if (role === "admin" && adminCode !== ADMIN_SECRET_CODE) {
        showToast("Invalid admin secret code", "error");
        return;
    }

    const { error } = await supabaseClient
        .from("users")
        .insert([{
            name,
            email,
            password,
            role
        }]);

    if (error) {
        console.error("SIGNUP ERROR:", error);
        showToast(error.message.includes("duplicate") ? "Email already registered" : "Signup failed", "error");
        return;
    }

    otpVerified = false;
    generatedOTP = null;
    document.getElementById("signup-otp").value = "";
    document.getElementById("signup-college-email").value = "";
    document.getElementById("signup-name").value = "";
    document.getElementById("signup-password").value = "";
    document.getElementById("signup-admin-code").value = "";

    closeSignupModal();
    showToast("Account created successfully");
    document.getElementById("login-email").value = email;
    document.getElementById("login-password").value = "";
}

let generatedOTP = null;
let otpVerified = false;
let forgotPasswordOTPVerified = false;
let forgotPasswordTargetEmail = "";

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function sendOTP() {
    const email = document.getElementById("signup-college-email").value.trim();

    if (!email) {
        showToast("Enter college email first", "error");
        return;
    }

    if (!email.toLowerCase().endsWith("@gst.sies.edu.in")) {
        showToast("Use valid college email", "error");
        return;
    }

    if (generatedOTP && !otpVerified) {
    showToast("OTP already sent. Check your email.", "error");
    return;
    }

    generatedOTP = generateOTP().trim();
    otpVerified = false;

    emailjs.send("service_u4l8lum", "template_znvmcdk", {
        to_email: email,
        otp: generatedOTP
    }).then(() => {
        showToast("OTP sent successfully");
    }).catch((err) => {
        console.error(err);
        showToast("Failed to send OTP", "error");
    });
}

function verifyOTP() {
    const userOTP = document.getElementById("signup-otp").value.trim();

    if (!generatedOTP) {
        showToast("Send OTP first", "error");
        return;
    }

    // 🔥 FIX: force clean comparison
    if (String(userOTP).trim() === String(generatedOTP).trim()) {
        otpVerified = true;
        showToast("OTP verified successfully");
    } else {
        console.log("EXPECTED:", generatedOTP);
        console.log("ENTERED:", userOTP);
        otpVerified = false;
        showToast("Invalid OTP", "error");
    }
}

async function loginUser() {
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const password = document.getElementById("login-password").value.trim();

    if (!email || !password) {
        showToast("Enter email and password", "error");
        return;
    }

    const { data: userData, error: userError } = await supabaseClient
        .from("users")
        .select("*")
        .eq("email", email)
        .eq("password", password)
        .single();

    if (userError || !userData) {
        console.error("LOGIN ERROR:", userError);
        showToast("Invalid credentials", "error");
        return;
    }

    currentUser = userData;
    localStorage.setItem("currentUser", JSON.stringify(currentUser));

    showToast("Login successful!");

    document.getElementById("auth-screen").style.display = "none";
    document.getElementById("main-layout").style.display = "block";

    buildUserChip();
    buildAdminNav();
    fillProfileForm();
    await initApp();

    nav("dashboard", document.querySelectorAll(".nav-item")[0]);
}

function openForgotPasswordModal() {
    document.getElementById("fp-email").value = document.getElementById("login-email").value.trim().toLowerCase();
    document.getElementById("fp-otp").value = "";
    document.getElementById("fp-new-password").value = "";
    document.getElementById("fp-confirm-password").value = "";
    document.getElementById("fp-password-box").style.display = "none";
    forgotPasswordOTPVerified = false;
    forgotPasswordTargetEmail = "";
    document.getElementById("forgot-password-modal").style.display = "flex";
}

function closeForgotPasswordModal() {
    document.getElementById("forgot-password-modal").style.display = "none";
}

async function sendForgotPasswordOTP() {
    const collegeEmail = document.getElementById("fp-email").value.trim().toLowerCase();

    if (!collegeEmail) {
        showToast("Enter your college email first", "error");
        return;
    }

    const { data: user, error } = await supabaseClient
        .from("users")
        .select("*")
        .eq("email", collegeEmail)
        .single();

    if (error || !user) {
        showToast("User not found", "error");
        return;
    }

    const targetEmail = (user.personal_email || user.email || "").trim().toLowerCase();

    if (!targetEmail) {
        showToast("No email available for reset", "error");
        return;
    }

    const otp = generateOTP();
    forgotPasswordTargetEmail = collegeEmail;

    const { error: updateError } = await supabaseClient
        .from("users")
        .update({
            reset_otp: otp,
            reset_otp_verified: false
        })
        .eq("email", collegeEmail);

    if (updateError) {
        console.error("FORGOT OTP SAVE ERROR:", updateError);
        showToast("Failed to generate OTP", "error");
        return;
    }

    try {
        await emailjs.send("service_u4l8lum", "template_znvmcdk", {
            to_email: targetEmail,
            otp: otp,
            message: `Your password reset OTP is: ${otp}`
        });

        showToast(`OTP sent to ${targetEmail}`);
    } catch (err) {
        console.error("FORGOT OTP EMAIL ERROR:", err);
        showToast("Failed to send OTP", "error");
    }
}

async function verifyForgotPasswordOTP() {
    const collegeEmail = document.getElementById("fp-email").value.trim().toLowerCase();
    const enteredOTP = document.getElementById("fp-otp").value.trim();

    if (!collegeEmail || !enteredOTP) {
        showToast("Enter email and OTP", "error");
        return;
    }

    const { data: user, error } = await supabaseClient
        .from("users")
        .select("reset_otp")
        .eq("email", collegeEmail)
        .single();

    if (error || !user) {
        showToast("User not found", "error");
        return;
    }

    if (String(user.reset_otp || "").trim() !== enteredOTP) {
        showToast("Invalid OTP", "error");
        return;
    }

    const { error: markError } = await supabaseClient
        .from("users")
        .update({ reset_otp_verified: true })
        .eq("email", collegeEmail);

    if (markError) {
        console.error("OTP VERIFY UPDATE ERROR:", markError);
        showToast("OTP verification failed", "error");
        return;
    }

    forgotPasswordOTPVerified = true;
    forgotPasswordTargetEmail = collegeEmail;
    document.getElementById("fp-password-box").style.display = "block";
    showToast("OTP verified successfully");
}

async function updateForgotPassword() {
    const newPassword = document.getElementById("fp-new-password").value.trim();
    const confirmPassword = document.getElementById("fp-confirm-password").value.trim();
    const collegeEmail = document.getElementById("fp-email").value.trim().toLowerCase();

    if (!forgotPasswordOTPVerified) {
        showToast("Verify OTP first", "error");
        return;
    }

    if (!newPassword || !confirmPassword) {
        showToast("Enter both password fields", "error");
        return;
    }

    if (newPassword.length < 4) {
        showToast("Password must be at least 4 characters", "error");
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast("Passwords do not match", "error");
        return;
    }

    const { error } = await supabaseClient
        .from("users")
        .update({
            password: newPassword,
            reset_otp: null,
            reset_otp_verified: false
        })
        .eq("email", collegeEmail);

    if (error) {
        console.error("PASSWORD UPDATE ERROR:", error);
        showToast("Failed to update password", "error");
        return;
    }

    closeForgotPasswordModal();
    document.getElementById("login-email").value = collegeEmail;
    document.getElementById("login-password").value = "";

    showToast("Password updated successfully");
}

function logoutUser() {
    currentUser = null;
    selectedRole = "";  
    alumni = [];
    filteredRecipients = [];
    allEvents = [];
    allResources = [];

    document.getElementById("main-layout").style.display = "none";
    document.getElementById("auth-screen").style.display = "none";
    document.getElementById("role-screen").style.display = "flex";

    document.getElementById("login-email").value = "";
    document.getElementById("login-password").value = "";
    document.getElementById("selected-role-badge").innerText = "Alumni";
    nav("dashboard", document.querySelectorAll(".nav-item")[0]);
}

/* ================= USER CHIP / ADMIN NAV ================= */
function buildUserChip() {
    if (!currentUser) return;

    const initials = currentUser.name
        .split(" ")
        .map(w => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    const roleTag = currentUser.role === "admin"
        ? `<div style="font-size:0.6rem;font-weight:800;color:#f59e0b;letter-spacing:0.07em;text-transform:uppercase;margin-top:3px;">⚡ Admin Access</div>`
        : `<div class="user-status"><span class="status-dot"></span>Online</div>`;

    document.getElementById("user-chip-wrap").innerHTML = `
        <div class="user-chip">
            <div class="user-avatar">${initials}</div>
            <div>
                <div class="user-name">${currentUser.name}</div>
                ${roleTag}
            </div>
        </div>
    `;
}

function buildAdminNav() {
    const slot = document.getElementById("admin-nav-slot");
    if (!isAuthorizedUser()) {
        slot.innerHTML = "";
        return;
    }

    slot.innerHTML = `
        <div class="nav-section-label">Admin</div>
        <div class="nav-item" id="nav-admin-email" onclick="renderAdminEmailSection(); nav('admin-email', this)">
            <i class="fas fa-envelope-open-text"></i>
            Mass Email
            <span class="nav-admin-badge">Admin</span>
        </div>
    `;
}

/* ================= INIT ================= */
async function initApp() {
    await Promise.all([
        fetchAlumni(),
        loadEvents(),
        loadResources()
    ]);

    renderDirectory();
    renderActivity();
    renderTopLocs();
    updateStats();
    updateProfileStatus();
    animateStrengthBar();

    if (isAuthorizedUser()) {
    renderAdminEmailSection();
    }

    document.getElementById("event-admin-tools").style.display = isAuthorizedUser() ? "block" : "none";
    document.getElementById("resource-admin-tools").style.display = isAuthorizedUser() ? "block" : "none";
}

/* ================= USERS ================= */
async function fetchAlumni() {
    const { data, error } = await supabaseClient
        .from("users")
        .select("*")
        .eq("role", "alumni")
        .order("created_at", { ascending: false });

    if (error) {
        showToast("Could not load alumni", "error");
        return;
    }

    alumni = data || [];
}

function updateStats() {
    document.getElementById("stat-total").innerText = alumni.length;
    document.getElementById("stat-cos").innerText =
        new Set(alumni.map(a => (a.company || "").trim()).filter(Boolean)).size;
    document.getElementById("stat-roles").innerText =
        new Set(alumni.map(a => (a.job_role || "").trim()).filter(Boolean)).size;
}

function renderActivity() {
    const feed = document.getElementById("activity-feed");
    const items = [];

    if (currentUser?.role === "admin") {
        items.push(`✅ <strong>${alumni.length}</strong> alumni profiles are currently available for filtering.`);
        items.push(`📧 Use the <strong>Mass Email</strong> section to target alumni by role, batch, or department.`);
    } else {
        items.push(`📝 Keep your profile updated so admins can reach the right alumni at the right time.`);
        items.push(`🔔 Add your latest job role, company, and LinkedIn URL in <strong>My Profile</strong>.`);
    }

    const recent = alumni.slice(0, 3).map(a =>
        `🌍 <strong>${a.name}</strong> is listed as <strong>${a.job_role || "Role not set"}</strong>.`
    );

    const finalItems = [...items, ...recent];

    feed.innerHTML = finalItems.map((item, i) => `
        <div class="activity-item" style="animation-delay:${i * 0.08}s;">${item}</div>
    `).join("");
}

function renderTopLocs() {
    const target = document.getElementById("top-locs");
    if (!target) return;

    const count = {};
    alumni.forEach(a => {
        const loc = a.location || "Unknown";
        count[loc] = (count[loc] || 0) + 1;
    });

    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (!top.length) {
        target.innerHTML = `<p style="color:var(--text-dim); font-size:0.8rem;">No location data yet.</p>`;
        return;
    }

    const max = top[0][1];

    target.innerHTML = top.map(([loc, n]) => `
        <div style="margin-bottom:0.6rem;">
            <div style="display:flex; justify-content:space-between; font-size:0.75rem; margin-bottom:0.3rem;">
                <span style="color:var(--text-dim);">${loc}</span>
                <span style="color:var(--primary-light);">${n}</span>
            </div>
            <div style="height:6px; background:rgba(255,255,255,0.05); border-radius:999px; overflow:hidden;">
                <div style="width:${(n / max) * 100}%; height:100%; background:linear-gradient(90deg, var(--primary), #8b5cf6);"></div>
            </div>
        </div>
    `).join("");
}

function renderDirectory() {
    const container = document.getElementById("alumni-container");
    const query = (document.getElementById("search")?.value || "").toLowerCase().trim();
    const dept = (document.getElementById("filter-dept")?.value || "").toLowerCase().trim();
    const batch = (document.getElementById("filter-batch")?.value || "").toLowerCase().trim();
    const role = (document.getElementById("filter-role")?.value || "").toLowerCase().trim();
    const countText = document.getElementById("dir-count");

    const filtered = alumni.filter(a => {
    const searchable = [
        a.name,
        a.job_role,
        a.company,
        a.location,
        a.department,
        a.batch
    ].map(v => (v || "").toLowerCase());

    const matchesSearch = searchable.some(v => v.includes(query));
    const matchesDept = !dept || (a.department || "").toLowerCase().includes(dept);
    const matchesBatch = !batch || (a.batch || "").toLowerCase().includes(batch);
    const matchesRole = !role || (a.job_role || "").toLowerCase().includes(role);

    return matchesSearch && matchesDept && matchesBatch && matchesRole;
    });

    countText.innerText = `${filtered.length} alumni shown`;

    if (!filtered.length) {
        container.innerHTML = `
            <div class="dash-card" style="grid-column:1/-1;">
                <h3>No alumni found</h3>
                <p style="color:var(--text-dim);">Try another search term.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(a => `
        <div class="alumni-card">
            <div class="card-header">
                <div class="card-name">${a.name || "Unnamed"}</div>
                <span class="tag">Class of ${a.batch || "N/A"}</span>
            </div>
            <div class="card-role">${a.job_role || "Role not set"}</div>
            <div class="card-co">${a.company || "Company not set"}</div>
            <div class="card-loc"><i class="fas fa-location-dot"></i> ${a.location || "Location not set"}</div>
            <div class="card-actions">
                <button class="btn btn-p" style="flex:1;" onclick='openAlumniDetails(${JSON.stringify({
                        name: a.name || "",
                        email: a.email || "",
                        personal_email: a.personal_email || "",   // 🔥 ADD THIS LINE
                        role: a.job_role || "Not set",
                        company: a.company || "Not set",
                        location: a.location || "Not set",
                        batch: a.batch || "N/A",
                        department: a.department || "Not set",
                        linkedin: a.linkedin_url || ""
                    })})'>
                    <i class="fas fa-id-card"></i> View
                </button>
            </div>
        </div>
    `).join("");
}

function openAlumniDetails(data) {
    const body = [
    `College Email: ${data.email}`,
    `Personal Email: ${data.personal_email || "Not added"}`,
    `Role: ${data.role}`,
    `Company: ${data.company}`,
    `Location: ${data.location}`,
    `Batch: ${data.batch}`,
    `Department: ${data.department}`,
    `LinkedIn: ${data.linkedin || "Not added"}`
    ].join("\n");

    openModal(data.name, body);
}

function toggleProfileForm() {
    const alumniForm = document.getElementById("alumni-profile-form");
    const adminForm = document.getElementById("admin-profile-form");

    if (!alumniForm || !adminForm || !currentUser) return;

    if (currentUser.role === "admin") {
        adminForm.style.display = "block";
        alumniForm.style.display = "none";
    } else {
        adminForm.style.display = "none";
        alumniForm.style.display = "block";
    }
}

/* ================= PROFILE ================= */
function fillProfileForm() {
    if (!currentUser) return;

    toggleProfileForm();

    // ADMIN FORM
    if (currentUser.role === "admin") {
        document.getElementById("admin-name").value = currentUser.name || "";
        document.getElementById("admin-official-email").value = currentUser.personal_email || currentUser.email || "";
        document.getElementById("admin-phone").value = currentUser.phone || "";
        document.getElementById("admin-designation").value = currentUser.designation || "";
        document.getElementById("admin-linkedin").value = currentUser.linkedin_url || "";
        return;
    }

    // ALUMNI FORM
    document.getElementById("p-name").value = currentUser.name || "";
    document.getElementById("p-college-email").value = currentUser.email || "";
    document.getElementById("p-personal-email").value = currentUser.personal_email || "";
    document.getElementById("p-department").value = currentUser.department || "";
    document.getElementById("p-batch").value = currentUser.batch || "";
    document.getElementById("p-company").value = currentUser.company || "";
    document.getElementById("p-location").value = currentUser.location || "";
    document.getElementById("p-linkedin").value = currentUser.linkedin_url || "";

    const knownRoles = [
        "Software Engineer",
        "Data Scientist",
        "Product Manager",
        "Backend Engineer",
        "Frontend Developer",
        "DevOps Engineer",
        "Machine Learning Engineer",
        "Cybersecurity Analyst",
        "Student",
        "Unemployed",
        "Other"
    ];

    const currentRoleValue = currentUser.job_role || "";
    const roleSelect = document.getElementById("job-role-select");
    const customRole = document.getElementById("custom-role");

    if (knownRoles.includes(currentRoleValue)) {
        roleSelect.value = currentRoleValue;
        customRole.style.display = "none";
        customRole.value = "";
    } else if (currentRoleValue) {
        roleSelect.value = "Other";
        customRole.style.display = "block";
        customRole.value = currentRoleValue;
    } else {
        roleSelect.value = "";
        customRole.style.display = "none";
        customRole.value = "";
    }
}

function toggleCustomRole() {
    const val = document.getElementById("job-role-select").value;
    document.getElementById("custom-role").style.display = val === "Other" ? "block" : "none";
}

async function updateProfile() {
    if (!currentUser) return;

    let jobRole = document.getElementById("job-role-select").value;
    if (jobRole === "Other") {
        jobRole = document.getElementById("custom-role").value.trim();
    }

    const payload = {
        name: document.getElementById("p-name").value.trim(),
        department: document.getElementById("p-department").value.trim(),
        batch: document.getElementById("p-batch").value.trim(),
        job_role: jobRole,
        company: document.getElementById("p-company").value.trim(),
        location: document.getElementById("p-location").value.trim(),
        linkedin_url: document.getElementById("p-linkedin").value.trim(),
        personal_email: document.getElementById("p-personal-email").value.trim()
    };

    const { data, error } = await supabaseClient
        .from("users")
        .update(payload)
        .eq("id", currentUser.id)
        .select()
        .single();

    if (error) {
        console.error("PROFILE UPDATE ERROR:", error);
        showToast("Profile update failed", "error");
        return;
    }

    currentUser = data;
    showToast("Profile updated successfully");

    await fetchAlumni();
    renderDirectory();
    updateStats();
    renderActivity();
    renderTopLocs();
    updateProfileStatus();
    animateStrengthBar();
}

function updateProfileStatus() {
    if (!currentUser) return;

    let fields = {};

    if (currentUser.role === "admin") {
        fields = {
            Name: currentUser.name,
            OfficialEmail: currentUser.personal_email || currentUser.email,
            Phone: currentUser.phone,
            Designation: currentUser.designation,
            LinkedIn: currentUser.linkedin_url
        };
    } else {
        fields = {
            Name: currentUser.name,
            Department: currentUser.department,
            Batch: currentUser.batch,
            Job: currentUser.job_role,
            Company: currentUser.company,
            Location: currentUser.location,
            LinkedIn: currentUser.linkedin_url,
            PersonalEmail: currentUser.personal_email
        };
    }

    const total = Object.keys(fields).length;

    const missing = Object.entries(fields)
        .filter(([_, value]) => !value || String(value).trim() === "")
        .map(([key]) => key);

    const filled = total - missing.length;
    const percent = Math.round((filled / total) * 100);

    document.getElementById("profile-status-text").innerText =
        percent === 100 ? "Complete ✅" : `${percent}% Complete`;

    document.getElementById("last-updated-text").innerText =
        new Date().toLocaleDateString();

    const missingBox = document.getElementById("missing-fields");

    if (missingBox) {
        if (missing.length === 0) {
            missingBox.innerHTML = `<span style="color:#10b981;">All fields completed 🎉</span>`;
        } else {
            missingBox.innerHTML = `
                <span style="color:#f43f5e;">Missing:</span>
                ${missing.join(", ")}
            `;
        }
    }
}

function animateStrengthBar() {
    const total = alumni.length || 1;

    function isMeaningful(value) {
        if (!value) return false;

        const v = String(value).trim().toLowerCase();

        const invalidValues = [
            "",
            "na",
            "n/a",
            "null",
            "none",
            "not set",
            "unknown",
            "-"
        ];

        return !invalidValues.includes(v);
    }

    const updated = alumni.filter(a => {
        return (
            isMeaningful(a.name) &&
            isMeaningful(a.department) &&
            isMeaningful(a.batch) &&
            isMeaningful(a.job_role) &&
            isMeaningful(a.company) &&
            isMeaningful(a.location) &&
            isMeaningful(a.linkedin_url) &&
            isMeaningful(a.personal_email)
        );
    }).length;

    const pct = Math.min(100, Math.round((updated / total) * 100));

    document.getElementById("strength-bar").style.width = pct + "%";

    const text = document.getElementById("network-strength-text");
    if (text) {
        text.innerText = `${updated}/${total} profiles complete (${pct}%)`;
    }
}

/* ================= EVENTS ================= */
async function publishEvent() {
    if (!currentUser || currentUser.role !== "admin") {
    showToast("Only admins can publish events", "error");
    return;
    }

    const title = document.getElementById("event-title").value.trim();
    const date = document.getElementById("event-date").value.trim();
    const description = document.getElementById("event-desc").value.trim();

    if (!title || !date || !description) {
        showToast("Please fill all event fields", "error");
        return;
    }

    const { error } = await supabaseClient
        .from("events")
        .insert([{
            title,
            date,
            description,
            created_by: currentUser.id
        }]);

    if (error) {
    console.error("EVENT CREATE ERROR:", error);
    showToast("Could not create event", "error");
    return;
    }

    document.getElementById("event-title").value = "";
    document.getElementById("event-date").value = "";
    document.getElementById("event-desc").value = "";
    showToast("Event published");
    await loadEvents();
}

async function deleteEvent(id) {
    const confirmDelete = confirm("Are you sure you want to delete this event?");
    if (!confirmDelete) return;

    const { error } = await supabaseClient
        .from("events")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("DELETE EVENT ERROR:", error);
        showToast("Failed to delete event", "error");
        return;
    }

    showToast("Event deleted successfully");
    await loadEvents();
}

async function loadEvents() {
    const { data, error } = await supabaseClient
        .from("events")
        .select("*")
        .order("id", { ascending: false });

    if (error) {
        allEvents = [];
        renderEvents();
        return;
    }

    allEvents = (data || []).sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
    });
    renderEvents();
}

function renderEvents() {
    const container = document.getElementById("event-container");

    if (!allEvents.length) {
        container.innerHTML = `
            <div class="dash-card" style="grid-column:1/-1;">
                <h3>No events yet</h3>
                <p style="color:var(--text-dim);">Admins can publish events here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = allEvents.map((ev, i) => {

        const today = new Date();
        const eventDate = new Date(ev.date);
        const isUpcoming = eventDate >= today;

        return `
        <div class="event-card" style="animation-delay:${i * 0.08}s; ${isUpcoming ? 'border:1px solid #10b981;' : ''}">

            <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.75rem;">
                <div style="width:38px; height:38px; border-radius:10px; background:rgba(99,102,241,0.12); display:flex; align-items:center; justify-content:center; color:var(--primary-light);">
                    <i class="fas fa-calendar"></i>
                </div>

                <div>
                    <div style="font-size:0.7rem; color:${isUpcoming ? '#10b981' : '#7a8ba8'};">
                        ${isUpcoming ? 'Upcoming Event' : 'Past Event'}
                    </div>
                    <div class="event-title">${ev.title}</div>
                </div>
            </div>

            <div class="event-date">
                <i class="fas fa-calendar"></i> ${ev.date}
            </div>

            <p style="font-size:0.83rem; color:var(--text-dim); line-height:1.5; margin-top:0.5rem;">
                ${ev.description}
            </p>

            <div style="display:flex; gap:0.75rem; margin-top:1.25rem;">
                <button class="btn btn-p" style="flex:1; justify-content:center;"
                    onclick='openModal(${JSON.stringify(ev.title)}, ${JSON.stringify(ev.description)})'>
                    View Details
                </button>

                ${isAuthorizedUser() ? `
                    <button class="btn btn-p"
                        style="background:rgba(244,63,94,0.18); border:1px solid rgba(244,63,94,0.35); color:#fff; padding:0.75rem 1rem; border-radius:0.75rem;"
                        onclick="deleteEvent('${ev.id}')">
                        Delete
                    </button>
                ` : ""}
            </div>

        </div>
        `;
    }).join("");
}

/* ================= RESOURCES ================= */
async function addResource() {
    if (!isAuthorizedUser()) return;

    const title = document.getElementById("res-title").value.trim();
    const link = document.getElementById("res-link").value.trim();
    const description = document.getElementById("res-desc").value.trim();

    if (!title || !link || !description) {
        showToast("Please fill all resource fields", "error");
        return;
    }

    const { error } = await supabaseClient
        .from("resources")
        .insert([{
            title,
            link,
            description,
            created_by: currentUser.id
        }]);

    if (error) {
    console.error("RESOURCE ADD ERROR:", error);
    showToast("Could not add resource", "error");
    return;
    }

    document.getElementById("res-title").value = "";
    document.getElementById("res-link").value = "";
    document.getElementById("res-desc").value = "";
    showToast("Resource published");
    await loadResources();
}

async function deleteResource(id) {
    const confirmDelete = confirm("Are you sure you want to delete this resource?");
    if (!confirmDelete) return;

    const { error } = await supabaseClient
        .from("resources")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("DELETE RESOURCE ERROR:", error);
        showToast("Failed to delete resource", "error");
        return;
    }

    showToast("Resource deleted successfully");
    await loadResources();
}

async function loadResources() {
    const { data, error } = await supabaseClient
        .from("resources")
        .select("*")
        .order("id", { ascending: false });

    if (error) {
        allResources = [];
        renderResources();
        return;
    }

    allResources = data || [];
    renderResources();
}

function renderResources() {
    const container = document.getElementById("resources-container");

    if (!allResources.length) {
        container.innerHTML = `
            <div class="dash-card" style="grid-column:1/-1;">
                <h3>No resources yet</h3>
                <p style="color:var(--text-dim);">Admins can publish resources here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = allResources.map((r, i) => `
        <div class="resource-card" style="animation-delay:${i * 0.08}s;">
            <div class="resource-icon purple"><i class="fas fa-link"></i></div>
            <h4>${r.title}</h4>
            <p>${r.description}</p>

            <div style="display:flex; gap:0.75rem; margin-top:1.25rem;">
                <a class="btn btn-p"
                   href="${r.link}"
                   target="_blank"
                   rel="noopener noreferrer"
                   style="flex:1; justify-content:center;">
                    Open
                </a>

                ${isAuthorizedUser() ? `
                    <button class="btn btn-p"
                        style="background:rgba(244,63,94,0.18); border:1px solid rgba(244,63,94,0.35); color:#fff; padding:0.75rem 1rem; border-radius:0.75rem;"
                        onclick="deleteResource('${r.id}')">
                        Delete
                    </button>
                ` : ""}
            </div>
        </div>
    `).join("");
}

/* ================= MASS EMAIL ================= */
function renderAdminEmailSection() {
    const sec = document.getElementById("admin-email");

    if (!isAuthorizedUser()) {
        sec.innerHTML = `
            <div class="access-denied-wrap">
                <div class="access-denied-icon">
                    <i class="fas fa-shield-halved"></i>
                </div>
                <div class="access-denied-title">Access Denied</div>
                <div class="access-denied-sub">
                    You do not have permission to access this feature.
                    This panel is restricted to administrators only.
                </div>
                <div class="access-denied-code">Error 403 · Unauthorized</div>
            </div>
        `;
        return;
    }

    sec.innerHTML = `
        <div class="page-header">
            <h1>Mass Email Panel</h1>
            <p>Filter alumni by department, batch, or job role.</p>
        </div>

        <div class="admin-meta-bar">
            <i class="fas fa-triangle-exclamation"></i>
            <span>This version previews recipients and simulates sending. Real email integration can be added next.</span>
        </div>

        <div class="dashboard-body" style="grid-template-columns:1.2fr 0.9fr;">
            <div class="glass-card" style="max-width:none; padding:2rem;">
                <h3 style="font-family:'Syne',sans-serif; font-size:1rem; margin-bottom:1.5rem;">
                    <i class="fas fa-pen-nib" style="color:var(--primary-light); margin-right:0.5rem;"></i>
                    Compose Message
                </h3>

                <label class="form-label">Department</label>
                <input class="form-input" id="email-department" placeholder="e.g. IT / CSE" onkeyup="updateRecipientPreview()">

                <label class="form-label">Batch</label>
                <input class="form-input" id="email-batch" placeholder="e.g. 2024" onkeyup="updateRecipientPreview()">

                <label class="form-label">Job Role</label>
                <input class="form-input" id="email-role" placeholder="e.g. Engineer / Data / Manager" onkeyup="updateRecipientPreview()">

                <label class="form-label">Email Subject</label>
                <input class="form-input" id="email-subject" placeholder="e.g. Placement Drive Opportunity">

                <label class="form-label">Message Body</label>
                <textarea class="form-input" id="email-body" style="min-height:150px; resize:vertical;" placeholder="Write your message here..."></textarea>

                <button id="send-email-btn" class="btn btn-p" style="width:100%; margin-top:0.5rem;" onclick="sendMassEmail()">
                    <i class="fas fa-paper-plane"></i> Send to Filtered Alumni
                </button>
            </div>

            <div class="admin-preview-box">
                <h3 style="font-family:'Syne',sans-serif; margin-bottom:1rem;">Recipients Preview</h3>
                <div class="recipient-count" id="recipient-count">0</div>
                <p style="color:var(--text-dim); font-size:0.85rem; margin-bottom:1rem;">matching alumni</p>

                <div class="recipient-chips" id="recipient-chips"></div>
                <div class="preview-list" id="recipient-preview-list"></div>
            </div>
        </div>
    `;

    updateRecipientPreview();
}

function updateRecipientPreview() {
    if (!isAuthorizedUser()) return;

    const dept = (document.getElementById("email-department")?.value || "").trim().toLowerCase();
    const batch = (document.getElementById("email-batch")?.value || "").trim().toLowerCase();
    const role = (document.getElementById("email-role")?.value || "").trim().toLowerCase();

    filteredRecipients = alumni.filter(a => {
    const matchesDept = !dept || (a.department || "").toLowerCase().includes(dept);
    const matchesBatch = !batch || (a.batch || "").toLowerCase().includes(batch);
    const matchesRole = !role || (a.job_role || "").toLowerCase().includes(role);
    const hasEmail = ((a.personal_email || a.email || "").trim() !== "");
    return matchesDept && matchesBatch && matchesRole && hasEmail;
    });

    const chips = document.getElementById("recipient-chips");
    const list = document.getElementById("recipient-preview-list");
    const count = document.getElementById("recipient-count");

    if (!chips || !list || !count) return;

    count.innerText = filteredRecipients.length;

    if (!filteredRecipients.length) {
        chips.innerHTML = `<span class="recipient-chip">No matching alumni</span>`;
        list.innerHTML = `<div class="preview-item" style="border-bottom:none; color:var(--text-dim);">No matching alumni found.</div>`;
        return;
    }

    chips.innerHTML = filteredRecipients.slice(0, 8).map(r => `
        <span class="recipient-chip">${r.name}</span>
    `).join("");

    if (filteredRecipients.length > 8) {
        chips.innerHTML += `<span class="recipient-chip">+${filteredRecipients.length - 8} more</span>`;
    }

    list.innerHTML = filteredRecipients.map(r => `
        <div class="preview-item">
            <strong>${r.name}</strong><br>
            <span style="color:var(--primary-light);">${r.job_role || "Role not set"}</span><br>
            <span style="color:var(--text-dim);">${r.company || "Company not set"} · ${(r.personal_email || r.email || "No email")}</span>
        </div>
    `).join("");
}

async function sendMassEmail() {
    const subject = document.getElementById("email-subject")?.value.trim();
    const body = document.getElementById("email-body")?.value.trim();

    const btn = document.querySelector("#send-email-btn");

    if (!subject || !body) {
        showToast("Please enter subject and message", "error");
        return;
    }

    if (!filteredRecipients.length) {
        showToast("No recipients selected", "error");
        return;
    }

    const validRecipients = filteredRecipients.filter(r => {
        const targetEmail = (r.personal_email || r.email || "").trim();
        return targetEmail !== "";
    });

    if (!validRecipients.length) {
        showToast("No valid recipient emails found", "error");
        return;
    }

    // 🔥 LOADING STATE
    btn.disabled = true;
    btn.innerText = "Sending...";

    showToast(`Sending to ${validRecipients.length} alumni`);

    let successCount = 0;
    let failCount = 0;

    for (const recipient of validRecipients) {
        const targetEmail = (recipient.personal_email || recipient.email || "").trim();

        try {
            await emailjs.send("service_u4l8lum", "template_jcs80bm", {
                to_email: targetEmail,
                to_name: recipient.name || "Alumni",
                subject: subject,
                message: body
            });
            successCount++;
        } catch (err) {
            console.error("EMAIL SEND ERROR:", recipient.name, targetEmail, err);
            failCount++;
        }
    }

    btn.disabled = false;
    btn.innerText = "Send Message";

    document.getElementById("email-subject").value = "";
    document.getElementById("email-body").value = "";

    if (successCount > 0 && failCount === 0) {
        showToast(`Email sent to ${successCount} alumni successfully`);
    } else if (successCount > 0 && failCount > 0) {
        showToast(`Sent to ${successCount}, failed for ${failCount}`, "error");
    } else {
        showToast("All emails failed to send", "error");
    }
}

/* ================= STARTUP ================= */
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("role-screen").style.display = "flex";

    const signupRole = document.getElementById("signup-role");
    const signupAdminWrap = document.getElementById("signup-admin-code-wrap");

    signupRole.addEventListener("change", function () {
        signupAdminWrap.style.display = this.value === "admin" ? "block" : "none";
    });
});