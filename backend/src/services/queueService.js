const Queue = require('bull');
const redis = require('redis');
const aiService = require('./aiService');
const notificationService = require('./notificationService');
const emailService = require('./emailService');

// Create Redis connection for Bull
const redisConfig = {
  redis: {
    port: process.env.REDIS_PORT || 6379,
    host: process.env.REDIS_HOST || 'localhost',
    password: process.env.REDIS_PASSWORD || undefined,
  }
};

// Create queues
const emailQueue = new Queue('email processing', redisConfig);
const notificationQueue = new Queue('notification processing', redisConfig);
const aiQueue = new Queue('ai processing', redisConfig);
const analyticsQueue = new Queue('analytics processing', redisConfig);

class QueueService {
  constructor() {
    this.setupProcessors();
    this.setupEventHandlers();
  }

  setupProcessors() {
    // Email queue processor
    emailQueue.process('send-email', async (job) => {
      const { to, subject, template, data } = job.data;
      await emailService.sendEmail(to, subject, template, data);
    });

    // Notification queue processor
    notificationQueue.process('send-notification', async (job) => {
      const { userId, title, body, type, data } = job.data;
      await notificationService.createNotification(userId, title, body, type, data);
    });

    notificationQueue.process('send-push', async (job) => {
      const { userId, title, body, data } = job.data;
      await notificationService.sendPushNotification(userId, title, body, data);
    });

    // AI queue processor
    aiQueue.process('generate-recommendations', async (job) => {
      const { userId } = job.data;
      const recommendations = await aiService.recommendJobs(userId);
      
      // Cache recommendations
      const cacheService = require('./cacheService');
      await cacheService.cacheRecommendations(userId, recommendations);
      
      // Send notification if there are good matches
      if (recommendations.length > 0 && recommendations[0].matchScore > 0.7) {
        await this.addNotificationJob('send-notification', {
          userId,
          title: 'Việc làm phù hợp!',
          body: `Có ${recommendations.length} việc làm phù hợp với bạn`,
          type: 'job_match',
          data: { jobId: recommendations[0]._id }
        });
      }
    });

    aiQueue.process('analyze-job-trends', async (job) => {
      const trends = await aiService.predictJobTrends();
      const cacheService = require('./cacheService');
      await cacheService.cacheTrends(trends);
    });

    // Analytics queue processor
    analyticsQueue.process('track-event', async (job) => {
      const { event, userId, data } = job.data;
      // Implement analytics tracking (Google Analytics, Mixpanel, etc.)
      console.log(`Analytics: ${event}`, { userId, data });
    });

    analyticsQueue.process('generate-report', async (job) => {
      const { type, period } = job.data;
      // Generate analytics reports
      console.log(`Generating ${type} report for ${period}`);
    });
  }

  setupEventHandlers() {
    // Email queue events
    emailQueue.on('completed', (job) => {
      console.log(`Email job ${job.id} completed`);
    });

    emailQueue.on('failed', (job, err) => {
      console.error(`Email job ${job.id} failed:`, err);
    });

    // Notification queue events
    notificationQueue.on('completed', (job) => {
      console.log(`Notification job ${job.id} completed`);
    });

    notificationQueue.on('failed', (job, err) => {
      console.error(`Notification job ${job.id} failed:`, err);
    });

    // AI queue events
    aiQueue.on('completed', (job) => {
      console.log(`AI job ${job.id} completed`);
    });

    aiQueue.on('failed', (job, err) => {
      console.error(`AI job ${job.id} failed:`, err);
    });
  }

  // Add jobs to queues
  async addEmailJob(type, data, options = {}) {
    return await emailQueue.add(type, data, {
      attempts: 3,
      backoff: 'exponential',
      delay: options.delay || 0,
      ...options
    });
  }

  async addNotificationJob(type, data, options = {}) {
    return await notificationQueue.add(type, data, {
      attempts: 3,
      backoff: 'exponential',
      delay: options.delay || 0,
      ...options
    });
  }

  async addAIJob(type, data, options = {}) {
    return await aiQueue.add(type, data, {
      attempts: 2,
      backoff: 'exponential',
      delay: options.delay || 0,
      ...options
    });
  }

  async addAnalyticsJob(type, data, options = {}) {
    return await analyticsQueue.add(type, data, {
      attempts: 1,
      delay: options.delay || 0,
      ...options
    });
  }

  // Scheduled jobs
  setupScheduledJobs() {
    // Generate daily recommendations for active users
    aiQueue.add('generate-recommendations', {}, {
      repeat: { cron: '0 8 * * *' }, // 8 AM daily
      jobId: 'daily-recommendations'
    });

    // Analyze job trends weekly
    aiQueue.add('analyze-job-trends', {}, {
      repeat: { cron: '0 0 * * 0' }, // Sunday midnight
      jobId: 'weekly-trends'
    });

    // Generate weekly analytics report
    analyticsQueue.add('generate-report', {
      type: 'weekly',
      period: 'last-week'
    }, {
      repeat: { cron: '0 9 * * 1' }, // Monday 9 AM
      jobId: 'weekly-report'
    });
  }

  // Queue monitoring
  async getQueueStats() {
    const stats = {};
    
    const queues = [
      { name: 'email', queue: emailQueue },
      { name: 'notification', queue: notificationQueue },
      { name: 'ai', queue: aiQueue },
      { name: 'analytics', queue: analyticsQueue }
    ];

    for (const { name, queue } of queues) {
      const waiting = await queue.getWaiting();
      const active = await queue.getActive();
      const completed = await queue.getCompleted();
      const failed = await queue.getFailed();

      stats[name] = {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length
      };
    }

    return stats;
  }

  // Clean old jobs
  async cleanOldJobs() {
    const queues = [emailQueue, notificationQueue, aiQueue, analyticsQueue];
    
    for (const queue of queues) {
      await queue.clean(24 * 60 * 60 * 1000, 'completed'); // Remove completed jobs older than 1 day
      await queue.clean(7 * 24 * 60 * 60 * 1000, 'failed'); // Remove failed jobs older than 7 days
    }
  }
}

module.exports = new QueueService();