// Đăng ký Service Worker cho PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

// Lấy mã PIN hiện tại (Mặc định là 1234 nếu chưa đổi)
function getSavedPin() {
  return localStorage.getItem('thvl_admin_pin') || '1234';
}

// Tự động điền giờ hiện tại vào ô Thời gian vào ca
window.addEventListener('DOMContentLoaded', () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('shiftTime').value = `${hh}:${mm}`;
  renderReports();
});

// Ẩn/hiện câu 5 khi chọn tình trạng thiết bị
function toggleIssue(isError) {
  const card = document.getElementById('issueCard');
  const detail = document.getElementById('issueDetail');
  if (isError) {
    card.classList.remove('hidden');
    detail.setAttribute('required', 'true');
  } else {
    card.classList.add('hidden');
    detail.removeAttribute('required');
    detail.value = '';
  }
}

// Chuyển đổi giữa 2 tab
function switchTab(tab) {
  document.getElementById('tab-form').classList.toggle('hidden', tab !== 'form');
  document.getElementById('tab-admin').classList.toggle('hidden', tab !== 'admin');
  document.getElementById('nav-form').classList.toggle('active', tab === 'form');
  document.getElementById('nav-admin').classList.toggle('active', tab === 'admin');
  if (tab === 'admin') renderReports();
}

// Mở khóa trang quản lý
function unlockAdmin() {
  const pin = document.getElementById('adminPin').value;
  if (pin === getSavedPin()) {
    document.getElementById('admin-lock').classList.add('hidden');
    document.getElementById('admin-content').classList.remove('hidden');
    document.getElementById('adminPin').value = '';
    renderReports();
  } else {
    alert('Sai mã PIN!');
  }
}

// Ẩn/hiện khung đổi mã PIN
function toggleChangePin() {
  const box = document.getElementById('change-pin-box');
  box.classList.toggle('hidden');
  document.getElementById('oldPinInput').value = '';
  document.getElementById('newPinInput').value = '';
  document.getElementById('confirmPinInput').value = '';
}

// Lưu mã PIN mới
function saveNewPin() {
  const oldPin = document.getElementById('oldPinInput').value.trim();
  const newPin = document.getElementById('newPinInput').value.trim();
  const confirmPin = document.getElementById('confirmPinInput').value.trim();

  if (oldPin !== getSavedPin()) {
    alert('❌ Mã PIN hiện tại không đúng!');
    return;
  }
  if (newPin.length < 4) {
    alert('⚠️ Mã PIN mới phải có ít nhất 4 ký tự!');
    return;
  }
  if (newPin !== confirmPin) {
    alert('❌ Nhập lại mã PIN mới chưa khớp!');
    return;
  }

  localStorage.setItem('thvl_admin_pin', newPin);
  alert('✅ Đã đổi mã PIN quản lý thành công!');
  toggleChangePin();
}

// Xin quyền gửi thông báo trên điện thoại
function requestNotifPermission() {
  if (!("Notification" in window)) {
    alert("Trình duyệt này chưa hỗ trợ thông báo đẩy.");
    return;
  }
  Notification.requestPermission().then(permission => {
    if (permission === "granted") {
      alert("✅ Đã bật cảnh báo sự cố trên điện thoại!");
    }
  });
}

// Phát thông báo khẩn cấp khi có sự cố
function triggerEmergencyAlert(report) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("🚨 CẢNH BÁO SỰ CỐ THIẾT BỊ - THVL", {
      body: `${report.name} (${report.roles}) báo KHÔNG ỔN ĐỊNH ở ca ${report.program}: ${report.issue}`,
      vibrate: [300, 100, 300, 100, 300]
    });
  }
}

// Xử lý khi bấm Gửi báo cáo
document.getElementById('reportForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const name = document.getElementById('staffName').value;
  const shiftTime = document.getElementById('shiftTime').value;

  let roles = [];
  document.querySelectorAll('input[name="role"]:checked').forEach(cb => roles.push(cb.value));
  if (document.getElementById('roleOtherCheck').checked) {
    const otherRole = document.getElementById('roleOtherText').value.trim();
    if (otherRole) roles.push(otherRole);
  }
  if (roles.length === 0) {
    alert('Vui lòng chọn ít nhất 1 vị trí đảm nhiệm!');
    return;
  }

  const status = document.querySelector('input[name="status"]:checked').value;
  const issue = status === 'Không ổn định' ? document.getElementById('issueDetail').value.trim() : '';

  let program = document.querySelector('input[name="program"]:checked').value;
  if (program === 'Khác') {
    program = document.getElementById('progOtherText').value.trim() || 'Ca khác';
  }

  const now = new Date();
  const timestamp = now.toLocaleString('vi-VN');

  const newReport = {
    id: Date.now(),
    timestamp,
    name,
    shiftTime,
    roles: roles.join(', '),
    status,
    issue,
    program
  };

  let reports = JSON.parse(localStorage.getItem('thvl_reports') || '[]');
  reports.unshift(newReport);
  localStorage.setItem('thvl_reports', JSON.stringify(reports));

  if (status === 'Không ổn định') {
    triggerEmergencyAlert(newReport);
    alert('⚠️ ĐÃ GỬI BÁO CÁO SỰ CỐ KHẨN CẤP!');
  } else {
    alert('✅ Điểm danh ca trực thành công!');
  }

  this.reset();
  toggleIssue(false);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('shiftTime').value = `${hh}:${mm}`;
});

// Hiển thị danh sách báo cáo bên tab Quản lý
function renderReports() {
  const reports = JSON.parse(localStorage.getItem('thvl_reports') || '[]');
  document.getElementById('totalCount').innerText = reports.length;
  const container = document.getElementById('reportList');
  
  if (reports.length === 0) {
    container.innerHTML = '<p style="text-align:center; color:#6b7280; font-size:14px;">Chưa có dữ liệu điểm danh nào.</p>';
    return;
  }

  const sorted = [...reports].sort((a, b) => (b.status === 'Không ổn định') - (a.status === 'Không ổn định'));

  container.innerHTML = sorted.map(r => {
    const isErr = r.status === 'Không ổn định';
    return `
      <div class="log-card ${isErr ? 'alert' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <strong style="font-size:16px;">${r.name}</strong>
          <span class="badge ${isErr ? 'badge-err' : 'badge-ok'}">${r.status}</span>
        </div>
        <div style="font-size:13px; color:#374151; line-height:1.5;">
          <div>🛠 <b>Vị trí:</b> ${r.roles}</div>
          <div>📺 <b>Ca trực:</b> ${r.program}</div>
          <div>⏰ <b>Vào ca:</b> ${r.shiftTime} <span style="color:#6b7280; font-size:11px;">(Nộp lúc: ${r.timestamp})</span></div>
          ${isErr ? `<div style="margin-top:8px; padding:8px; background:#ffe3e3; border-radius:6px; color:#9b0000;"><b>🚨 Chi tiết sự cố:</b> ${r.issue}</div>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

// Xuất file Excel (.csv chuẩn UTF-8 có BOM để mở không lỗi font tiếng Việt)
function exportToExcel() {
  const reports = JSON.parse(localStorage.getItem('thvl_reports') || '[]');
  if (reports.length === 0) {
    alert('Chưa có dữ liệu để xuất!');
    return;
  }

  let csv = '\uFEFFThời gian nộp,Tên nhân sự,Giờ vào ca,Vị trí đảm nhiệm,Tình trạng thiết bị,Chi tiết sự cố,Ca trực tiếp\n';
  reports.forEach(r => {
    const row = [r.timestamp, r.name, r.shiftTime, r.roles, r.status, r.issue, r.program]
      .map(val => `"${String(val).replace(/"/g, '""')}"`).join(',');
    csv += row + '\n';
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `Bao_Cao_Ca_Truc_THVL_${today}.csv`;
  link.click();
}

// Tùy chọn đẩy sang Google Sheets
function syncGoogleSheets() {
  const GOOGLE_SCRIPT_URL = ""; 
  if (!GOOGLE_SCRIPT_URL) {
    alert('Tính năng đẩy online sang Google Sheets đang ở chế độ chờ. Mày có thể dùng nút "XUẤT FILE EXCEL" màu xanh ngay phía trên để tải file về mở bằng Excel/Google Sheets ngay lập tức, hoặc nhắn tao nối thêm link đồng bộ tự động nhé!');
    return;
  }
}
