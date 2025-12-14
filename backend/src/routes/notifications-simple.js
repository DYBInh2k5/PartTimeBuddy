const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();

console.log('⚠️  Notifications route loaded (simplified version)');

// Simple notification endpoints without Firebase
router.get('/', auth, async (req, res) => {
  try {
    // Return empty notifications for now
    res.json({
      notifications: [],
      unreadCount: 0,
      pagination: {
        page: 1,
        limit: 20
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

router.put('/:id/read', auth, async (req, res) => {
  try {
    res.json({ message: 'Đánh dấu đã đọc thành công' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

router.post('/fcm-token', auth, async (req, res) => {
  try {
    res.json({ message: 'Cập nhật FCM token thành công' });
  } catch (error) {
    console.error('Update FCM token error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

module.exports = router;