const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

class UploadService {
  constructor() {
    this.initCloudinary();
    this.setupMulter();
  }

  initCloudinary() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    console.log('✅ Cloudinary initialized');
  }

  setupMulter() {
    // Cloudinary storage for avatars
    this.avatarStorage = new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'part-time-buddy/avatars',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif'],
        transformation: [
          { width: 300, height: 300, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' }
        ]
      }
    });

    // Cloudinary storage for documents
    this.documentStorage = new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'part-time-buddy/documents',
        allowed_formats: ['pdf', 'doc', 'docx'],
        resource_type: 'raw'
      }
    });

    // Cloudinary storage for company logos
    this.logoStorage = new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'part-time-buddy/logos',
        allowed_formats: ['jpg', 'jpeg', 'png'],
        transformation: [
          { width: 200, height: 200, crop: 'fit' },
          { quality: 'auto', fetch_format: 'auto' }
        ]
      }
    });

    // Multer configurations
    this.avatarUpload = multer({
      storage: this.avatarStorage,
      limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
      },
      fileFilter: this.imageFileFilter
    });

    this.documentUpload = multer({
      storage: this.documentStorage,
      limits: {
        fileSize: 10 * 1024 * 1024 // 10MB
      },
      fileFilter: this.documentFileFilter
    });

    this.logoUpload = multer({
      storage: this.logoStorage,
      limits: {
        fileSize: 2 * 1024 * 1024 // 2MB
      },
      fileFilter: this.imageFileFilter
    });
  }

  imageFileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file hình ảnh'), false);
    }
  }

  documentFileFilter(req, file, cb) {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file PDF, DOC, DOCX'), false);
    }
  }

  // Upload avatar
  uploadAvatar() {
    return this.avatarUpload.single('avatar');
  }

  // Upload CV document
  uploadCV() {
    return this.documentUpload.single('cv');
  }

  // Upload company logo
  uploadLogo() {
    return this.logoUpload.single('logo');
  }

  // Upload multiple images
  uploadMultipleImages(fieldName, maxCount = 5) {
    return multer({
      storage: new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
          folder: 'part-time-buddy/gallery',
          allowed_formats: ['jpg', 'jpeg', 'png'],
          transformation: [
            { width: 800, height: 600, crop: 'limit' },
            { quality: 'auto', fetch_format: 'auto' }
          ]
        }
      }),
      limits: {
        fileSize: 5 * 1024 * 1024 // 5MB per file
      },
      fileFilter: this.imageFileFilter
    }).array(fieldName, maxCount);
  }

  // Delete file from Cloudinary
  async deleteFile(publicId) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      console.log('File deleted from Cloudinary:', result);
      return result;
    } catch (error) {
      console.error('Delete file error:', error);
      throw error;
    }
  }

  // Get optimized image URL
  getOptimizedImageUrl(publicId, options = {}) {
    const defaultOptions = {
      quality: 'auto',
      fetch_format: 'auto'
    };

    return cloudinary.url(publicId, { ...defaultOptions, ...options });
  }

  // Generate image transformations
  generateImageVariants(publicId) {
    return {
      thumbnail: this.getOptimizedImageUrl(publicId, { 
        width: 150, height: 150, crop: 'fill' 
      }),
      medium: this.getOptimizedImageUrl(publicId, { 
        width: 400, height: 300, crop: 'limit' 
      }),
      large: this.getOptimizedImageUrl(publicId, { 
        width: 800, height: 600, crop: 'limit' 
      }),
      original: this.getOptimizedImageUrl(publicId)
    };
  }

  // Upload base64 image
  async uploadBase64Image(base64Data, folder = 'part-time-buddy/temp') {
    try {
      const result = await cloudinary.uploader.upload(base64Data, {
        folder,
        transformation: [
          { quality: 'auto', fetch_format: 'auto' }
        ]
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        variants: this.generateImageVariants(result.public_id)
      };
    } catch (error) {
      console.error('Upload base64 image error:', error);
      throw error;
    }
  }

  // Get upload signature for client-side uploads
  getUploadSignature(folder = 'part-time-buddy/temp') {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const params = {
      timestamp,
      folder,
      transformation: 'q_auto,f_auto'
    };

    const signature = cloudinary.utils.api_sign_request(
      params,
      process.env.CLOUDINARY_API_SECRET
    );

    return {
      signature,
      timestamp,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      folder
    };
  }

  // Validate uploaded file
  validateUploadedFile(file) {
    if (!file) {
      throw new Error('Không có file được upload');
    }

    if (!file.path) {
      throw new Error('Upload file thất bại');
    }

    return {
      url: file.path,
      publicId: file.filename,
      originalName: file.originalname,
      size: file.size,
      format: file.format || file.mimetype?.split('/')[1]
    };
  }

  // Clean up temporary files
  async cleanupTempFiles(olderThanDays = 1) {
    try {
      const resources = await cloudinary.api.resources({
        type: 'upload',
        prefix: 'part-time-buddy/temp/',
        max_results: 500
      });

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      const filesToDelete = resources.resources.filter(resource => {
        const createdAt = new Date(resource.created_at);
        return createdAt < cutoffDate;
      });

      if (filesToDelete.length > 0) {
        const publicIds = filesToDelete.map(file => file.public_id);
        const result = await cloudinary.api.delete_resources(publicIds);
        console.log(`Cleaned up ${Object.keys(result.deleted).length} temporary files`);
        return Object.keys(result.deleted).length;
      }

      return 0;
    } catch (error) {
      console.error('Cleanup temp files error:', error);
      throw error;
    }
  }
}

module.exports = new UploadService();