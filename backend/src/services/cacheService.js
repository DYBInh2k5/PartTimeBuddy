const redis = require('redis');
const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

class CacheService {
  constructor() {
    this.client = client;
    this.defaultTTL = 3600; // 1 hour
    this.init();
  }

  async init() {
    try {
      await this.client.connect();
      console.log('✅ Redis connected successfully');
    } catch (error) {
      console.error('❌ Redis connection error:', error);
    }
  }

  // Get data from cache
  async get(key) {
    try {
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  // Set data to cache
  async set(key, data, ttl = this.defaultTTL) {
    try {
      await this.client.setEx(key, ttl, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  // Delete from cache
  async del(key) {
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  // Clear cache by pattern
  async clearPattern(pattern) {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
      }
      return true;
    } catch (error) {
      console.error('Cache clear pattern error:', error);
      return false;
    }
  }

  // Cache jobs list
  async cacheJobs(filters, data) {
    const key = `jobs:${JSON.stringify(filters)}`;
    await this.set(key, data, 600); // 10 minutes
  }

  async getCachedJobs(filters) {
    const key = `jobs:${JSON.stringify(filters)}`;
    return await this.get(key);
  }

  // Cache user recommendations
  async cacheRecommendations(userId, data) {
    const key = `recommendations:${userId}`;
    await this.set(key, data, 1800); // 30 minutes
  }

  async getCachedRecommendations(userId) {
    const key = `recommendations:${userId}`;
    return await this.get(key);
  }

  // Cache job trends
  async cacheTrends(data) {
    const key = 'job:trends';
    await this.set(key, data, 3600); // 1 hour
  }

  async getCachedTrends() {
    const key = 'job:trends';
    return await this.get(key);
  }

  // Invalidate user-related cache
  async invalidateUserCache(userId) {
    await this.clearPattern(`user:${userId}:*`);
    await this.clearPattern(`recommendations:${userId}`);
  }

  // Invalidate job-related cache
  async invalidateJobCache() {
    await this.clearPattern('jobs:*');
    await this.clearPattern('job:trends');
  }
}

module.exports = new CacheService();