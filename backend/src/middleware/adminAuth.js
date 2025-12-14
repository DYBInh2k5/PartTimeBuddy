const User = require('../models/User');

const adminAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User không tồn tại' });
    }

    // Check if user is admin (you can add admin role to User model)
    // For now, check if user email is in admin list
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',');
    
    if (!adminEmails.includes(user.email)) {
      return res.status(403).json({ error: 'Không có quyền truy cập admin' });
    }

    req.admin = user;
    next();
  } catch (error) {
    console.error('Admin auth error:', error);
    res.status(500).json({ error: 'Lỗi xác thực admin' });
  }
};

module.exports = adminAuth;