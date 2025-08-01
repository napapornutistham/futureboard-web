import { Jimp } from 'jimp';
import * as fs from 'fs';
import { BillFromImage } from '../kraijai/app/hooks/useBillManagement';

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

      // Apply greyscale if requested
      if (enableGreyscale) {
        image.greyscale();
      }

      // Get compressed buffer
      const compressedBuffer = await image.getBuffer(mimeType as any);

      return {
        buffer: compressedBuffer,
        mimeType,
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