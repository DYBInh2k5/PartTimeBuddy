const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

class EmailService {
  constructor() {
    this.transporter = null;
    this.init();
  }

  async init() {
    try {
      this.transporter = nodemailer.createTransporter({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      // Verify connection
      await this.transporter.verify();
      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Email service initialization error:', error);
    }
  }

  async sendEmail(to, subject, template, data = {}) {
    try {
      if (!this.transporter) {
        throw new Error('Email transporter not initialized');
      }

      const html = await this.renderTemplate(template, data);
      
      const mailOptions = {
        from: `"Part-Time Buddy" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
      return result;
    } catch (error) {
      console.error('Send email error:', error);
      throw error;
    }
  }

  async renderTemplate(templateName, data) {
    try {
      const templatePath = path.join(__dirname, '../templates/email', `${templateName}.html`);
      let template = await fs.readFile(templatePath, 'utf8');
      
      // Simple template replacement
      Object.keys(data).forEach(key => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        template = template.replace(regex, data[key]);
      });
      
      return template;
    } catch (error) {
      console.error('Template render error:', error);
      return this.getDefaultTemplate(data);
    }
  }

  getDefaultTemplate(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Part-Time Buddy</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2196F3; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
          .button { display: inline-block; padding: 12px 24px; background: #2196F3; color: white; text-decoration: none; border-radius: 4px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Part-Time Buddy</h1>
          </div>
          <div class="content">
            ${data.content || 'Cảm ơn bạn đã sử dụng Part-Time Buddy!'}
          </div>
          <div class="footer">
            <p>© 2024 Part-Time Buddy. All rights reserved.</p>
            <p>Nếu bạn không muốn nhận email này, <a href="#">hủy đăng ký</a></p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Welcome email for new users
  async sendWelcomeEmail(user) {
    const subject = user.role === 'student' 
      ? 'Chào mừng đến với Part-Time Buddy - Tìm việc làm bán thời gian!'
      : 'Chào mừng đến với Part-Time Buddy - Tìm nhân sự chất lượng!';
    
    const content = user.role === 'student'
      ? `
        <h2>Chào ${user.profile.fullName}!</h2>
        <p>Chào mừng bạn đến với Part-Time Buddy - nền tảng tìm việc làm bán thời gian hàng đầu cho sinh viên.</p>
        <p>Với Part-Time Buddy, bạn có thể:</p>
        <ul>
          <li>🔍 Tìm kiếm việc làm phù hợp với kỹ năng và lịch trình</li>
          <li>📄 Tạo CV online chuyên nghiệp</li>
          <li>🔔 Nhận thông báo việc làm gần vị trí của bạn</li>
          <li>⭐ Xây dựng danh tiếng qua hệ thống đánh giá</li>
          <li>🎮 Nhận điểm thưởng và huy hiệu khi hoàn thành công việc</li>
        </ul>
        <p><a href="${process.env.APP_URL}" class="button">Bắt đầu tìm việc ngay</a></p>
      `
      : `
        <h2>Chào ${user.profile.fullName}!</h2>
        <p>Chào mừng bạn đến với Part-Time Buddy - giải pháp tuyển dụng nhân sự bán thời gian hiệu quả.</p>
        <p>Với Part-Time Buddy, bạn có thể:</p>
        <ul>
          <li>📝 Đăng tin tuyển dụng dễ dàng</li>
          <li>👥 Tìm kiếm ứng viên phù hợp</li>
          <li>📊 Quản lý và đánh giá ứng viên</li>
          <li>🤖 Nhận gợi ý ứng viên từ AI</li>
        </ul>
        <p><a href="${process.env.APP_URL}" class="button">Đăng việc làm đầu tiên</a></p>
      `;

    await this.sendEmail(user.email, subject, 'default', { content });
  }

  // Job application notification
  async sendJobApplicationEmail(employer, job, student) {
    const subject = `Ứng viên mới cho "${job.title}"`;
    const content = `
      <h2>Bạn có ứng viên mới!</h2>
      <p><strong>${student.profile.fullName}</strong> đã ứng tuyển vào vị trí "${job.title}".</p>
      <div style="background: #f5f5f5; padding: 15px; margin: 15px 0; border-radius: 4px;">
        <h3>Thông tin ứng viên:</h3>
        <p><strong>Tên:</strong> ${student.profile.fullName}</p>
        <p><strong>Trường:</strong> ${student.studentProfile?.university || 'Chưa cập nhật'}</p>
        <p><strong>Chuyên ngành:</strong> ${student.studentProfile?.major || 'Chưa cập nhật'}</p>
        <p><strong>Kỹ năng:</strong> ${student.studentProfile?.skills?.join(', ') || 'Chưa cập nhật'}</p>
        <p><strong>Đánh giá:</strong> ⭐ ${student.ratings?.average?.toFixed(1) || 'Chưa có'} (${student.ratings?.count || 0} đánh giá)</p>
      </div>
      <p><a href="${process.env.APP_URL}/jobs/${job._id}" class="button">Xem chi tiết ứng viên</a></p>
    `;

    await this.sendEmail(employer.email, subject, 'default', { content });
  }

  // Application status update
  async sendApplicationStatusEmail(student, job, status) {
    const statusText = {
      accepted: 'được chấp nhận',
      rejected: 'bị từ chối'
    };

    const subject = `Cập nhật đơn ứng tuyển: ${job.title}`;
    const content = status === 'accepted' 
      ? `
        <h2>🎉 Chúc mừng!</h2>
        <p>Đơn ứng tuyển của bạn cho vị trí "<strong>${job.title}</strong>" đã được chấp nhận!</p>
        <div style="background: #e8f5e8; padding: 15px; margin: 15px 0; border-radius: 4px; border-left: 4px solid #4CAF50;">
          <h3>Thông tin công việc:</h3>
          <p><strong>Vị trí:</strong> ${job.title}</p>
          <p><strong>Công ty:</strong> ${job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}</p>
          <p><strong>Địa điểm:</strong> ${job.location.address}</p>
          <p><strong>Lương:</strong> ${job.salary.amount.toLocaleString()} VND/${job.salary.type === 'hourly' ? 'giờ' : 'ngày'}</p>
        </div>
        <p>Hãy liên hệ với nhà tuyển dụng để biết thêm chi tiết về lịch làm việc và các thông tin khác.</p>
        <p><a href="${process.env.APP_URL}/jobs/${job._id}" class="button">Xem chi tiết công việc</a></p>
      `
      : `
        <h2>Thông báo về đơn ứng tuyển</h2>
        <p>Rất tiếc, đơn ứng tuyển của bạn cho vị trí "<strong>${job.title}</strong>" chưa được chọn lần này.</p>
        <p>Đừng nản lòng! Hãy tiếp tục tìm kiếm những cơ hội khác phù hợp với bạn.</p>
        <p><a href="${process.env.APP_URL}/jobs" class="button">Tìm việc làm khác</a></p>
      `;

    await this.sendEmail(student.email, subject, 'default', { content });
  }

  // Job recommendations email
  async sendJobRecommendationsEmail(student, jobs) {
    const subject = 'Việc làm phù hợp với bạn tuần này!';
    const jobsList = jobs.map(job => `
      <div style="background: #f9f9f9; padding: 15px; margin: 10px 0; border-radius: 4px; border-left: 4px solid #2196F3;">
        <h4 style="margin: 0 0 10px 0;">${job.title}</h4>
        <p style="margin: 5px 0;"><strong>Công ty:</strong> ${job.employer?.employerProfile?.companyName || job.employer?.profile?.fullName}</p>
        <p style="margin: 5px 0;"><strong>Địa điểm:</strong> ${job.location.city}</p>
        <p style="margin: 5px 0;"><strong>Lương:</strong> ${job.salary.amount.toLocaleString()} VND</p>
        <p style="margin: 5px 0;"><strong>Độ phù hợp:</strong> ${Math.round(job.matchScore * 100)}%</p>
        <p style="margin: 10px 0 0 0;"><a href="${process.env.APP_URL}/jobs/${job._id}" style="color: #2196F3;">Xem chi tiết →</a></p>
      </div>
    `).join('');

    const content = `
      <h2>Việc làm phù hợp với bạn!</h2>
      <p>Chào ${student.profile.fullName}, chúng tôi tìm thấy ${jobs.length} việc làm phù hợp với profile của bạn:</p>
      ${jobsList}
      <p style="text-align: center; margin-top: 30px;">
        <a href="${process.env.APP_URL}/jobs" class="button">Xem tất cả việc làm</a>
      </p>
    `;

    await this.sendEmail(student.email, subject, 'default', { content });
  }
}

module.exports = new EmailService();