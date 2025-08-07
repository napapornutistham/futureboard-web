import { Jimp } from 'jimp';
import * as fs from 'fs';
import { BillFromImage } from '../kraijai/app/hooks/useBillManagement';
import '@/app/interceptors';

export interface CompressedImageData {
  buffer: Buffer;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
}

export interface UploadBillResponse {
  success: boolean;
  bill: BillFromImage;
  appendToExisting: boolean;
  compressionInfo: {
    originalSize: number;
    compressedSize: number;
    compressionRatio: string;
  };
}

export class UploadService {
  private static readonly MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  private static readonly ALLOWED_TYPES = ['image/png', 'image/jpeg'];
  private static readonly COMPRESSION_QUALITY = 80;
  private static readonly MAX_WIDTH = 1920;
  private static readonly MAX_HEIGHT = 1080;

  static async validateFile(file: File): Promise<void> {
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      throw new Error('Invalid file type. Only PNG and JPEG files are allowed.');
    }

    if (file.size > this.MAX_FILE_SIZE) {
      throw new Error('File size exceeds 5MB limit.');
    }
  }

  static async compressImage(
    buffer: Buffer, 
    mimeType: string, 
    enableGreyscale: boolean = false
  ): Promise<CompressedImageData> {
    try {
      const originalSize = buffer.length;
      let image = await Jimp.read(buffer);

      // 🔥 CRITICAL FIX: Apply image resizing to reduce memory usage
      const { width, height } = image.bitmap;
      
      // Calculate resize dimensions while maintaining aspect ratio
      let newWidth = width;
      let newHeight = height;
      
      if (width > this.MAX_WIDTH || height > this.MAX_HEIGHT) {
        const aspectRatio = width / height;
        
        if (width > height) {
          newWidth = this.MAX_WIDTH;
          newHeight = Math.round(this.MAX_WIDTH / aspectRatio);
          
          if (newHeight > this.MAX_HEIGHT) {
            newHeight = this.MAX_HEIGHT;
            newWidth = Math.round(this.MAX_HEIGHT * aspectRatio);
          }
        } else {
          newHeight = this.MAX_HEIGHT;
          newWidth = Math.round(this.MAX_HEIGHT * aspectRatio);
          
          if (newWidth > this.MAX_WIDTH) {
            newWidth = this.MAX_WIDTH;
            newHeight = Math.round(this.MAX_WIDTH / aspectRatio);
          }
        }
        
        // 🔥 CRITICAL: Resize the image to reduce memory usage
        image.resize({ w: newWidth, h: newHeight });
      }

      // Apply greyscale if requested
      if (enableGreyscale) {
        image.greyscale();
      }

      // 🔥 CRITICAL: Apply compression quality and convert PNG to JPEG for better compression
      const outputMimeType = mimeType === 'image/png' ? 'image/jpeg' : mimeType;
      
      let compressedBuffer: Buffer;
      if (outputMimeType === 'image/jpeg') {
        // Apply quality setting for JPEG compression
        compressedBuffer = await image.getBuffer('image/jpeg', { quality: this.COMPRESSION_QUALITY });
      } else {
        compressedBuffer = await image.getBuffer(mimeType as any);
      }

      // 🔥 CRITICAL: Explicit cleanup to help garbage collection
      image = null as any;
      
      // Force garbage collection hint (if available)
      if (global.gc) {
        global.gc();
      }

      return {
        buffer: compressedBuffer,
        mimeType: outputMimeType,
        originalSize,
        compressedSize: compressedBuffer.length
      };
    } catch (error) {
      console.error('Image compression error:', error);
      throw new Error('Failed to compress image');
    }
  }

  static async processImageFromFile(file: File, enableGreyscale: boolean = false): Promise<CompressedImageData> {
    await this.validateFile(file);
    
    const buffer = Buffer.from(await file.arrayBuffer());
    return await this.compressImage(buffer, file.type, enableGreyscale);
  }

  static async uploadBill(
    file: File, 
    appendToExisting: boolean = true,
    greyscale: boolean = false,
    userId: string
  ): Promise<UploadBillResponse> {
    try {
      // Validate file first
      await this.validateFile(file);

      // Create FormData for the API request
      const formData = new FormData();
      formData.append('image', file);
      formData.append('greyscale', greyscale.toString());
      formData.append('appendToExisting', appendToExisting.toString());        
      formData.append('userId', userId);
      // Make the API request
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload failed with status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Upload bill error:', error);
      throw error;
    }
  }
}