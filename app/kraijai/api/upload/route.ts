import { NextRequest, NextResponse } from 'next/server';
import { UploadService } from '../../../service/upload.service';
import { BillFromImage, OrderFromImage } from '../../app/hooks/useBillManagement';

// Memory and rate limiting
const activeUploads = new Map<string, number>();
const MAX_CONCURRENT_UPLOADS = 2; // Limit concurrent uploads per user

export async function POST(request: NextRequest) {
  const startMemory = process.memoryUsage();
  let userKey = 'anonymous'; // Initialize for cleanup in finally block
  
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;
    const greyscale = formData.get('greyscale') === 'true';
    const appendToExisting = formData.get('appendToExisting') !== 'false'; // Default to true
    const uploadBillKnowledgeBaseUrl = process.env.NEXT_PUBLIC_FUB_ADMIN_BFF_URL + '/api/chat-proxy/' + process.env.BILL_UPLOAD_KNOWLEDGE_BASE_AGENT_ID;
    const userId = formData.get('userId') as string;

    if (!file) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    // 🔥 CRITICAL: Rate limiting to prevent memory overload
    userKey = userId || 'anonymous';
    const current = activeUploads.get(userKey) || 0;

    if (current >= MAX_CONCURRENT_UPLOADS) {
      return NextResponse.json({ error: 'Too many concurrent uploads. Please wait.' }, { status: 429 });
    }

    activeUploads.set(userKey, current + 1);

    // Process and compress the image
    const compressedImageData = await UploadService.processImageFromFile(file, greyscale);

    // 🔥 CRITICAL: Create FormData for the chat-proxy API with immediate cleanup
    const proxyFormData = new FormData();
    const blob = new Blob([compressedImageData.buffer], { type: compressedImageData.mimeType });
    
    // Clear the buffer reference to help with garbage collection
    (compressedImageData as any).buffer = null;
    
    proxyFormData.append('user_source', 'kraijai');
    proxyFormData.append('query', 'extract bill data from image');
    proxyFormData.append('files', blob);
    proxyFormData.append('user_id', userId);

    // Call knowledge base via chat-proxy API    
    const proxyResponse = await fetch(uploadBillKnowledgeBaseUrl, {
      method: 'POST',
      body: proxyFormData,
      headers: {
        // 'Content-Type': 'multipart/form-data',
        'x-query-key': process.env.FUTURE_BOARD_ADMIN_QUERY_KEY || '', // If not set it will fail
      },
    });

    if (!proxyResponse.ok) {
      throw new Error(`Chat-proxy API error: ${proxyResponse.status}`);
    }

    const proxyResult = await proxyResponse.json();

    // Parse the response to BillFromImage format
    let billFromImage: BillFromImage;

    try {
      // Assuming the LLM returns a structured response
      
      billFromImage = parseLLMResponseToBillFromImage(proxyResult);
    } catch (parseError) {
      console.error('Error parsing LLM response:', parseError);
      return NextResponse.json({
        error: 'Failed to parse bill information from image',
        details: parseError
      }, { status: 400 });
    }

    // Validate the bill
    const validatedBill = validateBillFromImage(billFromImage);

    return NextResponse.json({
      success: true,
      bill: validatedBill,
      appendToExisting,
      compressionInfo: {
        originalSize: compressedImageData.originalSize,
        compressedSize: compressedImageData.compressedSize,
        compressionRatio: (compressedImageData.originalSize / compressedImageData.compressedSize).toFixed(2)
      }
    });

  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json({
      error: 'Failed to process image upload',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  } finally {
    // 🔥 CRITICAL: Always cleanup - decrement active uploads counter
    const current = activeUploads.get(userKey) || 1;
    activeUploads.set(userKey, Math.max(0, current - 1));
    
    // Memory usage logging for monitoring
    const endMemory = process.memoryUsage();
    const memoryUsed = Math.round((endMemory.rss - startMemory.rss) / 1024 / 1024);
    console.log(`Upload API Memory Usage: ${memoryUsed}MB | Active uploads: ${Array.from(activeUploads.values()).reduce((a, b) => a + b, 0)}`);
    
    // Force garbage collection hint (if available)
    if (global.gc) {
      global.gc();
    }
  }
}

// Helper function to handle JavaScript floating-point precision
const roundToPrecision = (value: number, precision: number = 2): number => {
  return Math.round(value * Math.pow(10, precision)) / Math.pow(10, precision);
};

function parseLLMResponseToBillFromImage(llmResponse: any): BillFromImage {

  if (!llmResponse.text) {
    throw new Error('No text in LLM response');
  }

  const llmResponseJson = JSON.parse(llmResponse.text);

  // Parse the LLM response and convert strings to numbers
  const orders: OrderFromImage[] = (llmResponseJson.orders || []).map((order: any) => ({
    name: String(order.name || ''),
    value: roundToPrecision(parseFloat(String(order.value || '0'))),
    quantity: parseInt(String(order.quantity || '1'))
    // quantity: 1
  }));

  const vat = roundToPrecision(parseFloat(String(llmResponseJson.vat || '0')));
  const serviceCharge = roundToPrecision(parseFloat(String(llmResponseJson.serviceCharge || '0')));

  return {
    orders,
    vat,
    serviceCharge,
    isBillValid: llmResponseJson.isBillValid
  };
}

function validateBillFromImage(bill: BillFromImage): BillFromImage {

  // Calculate expected total with proper precision handling
  const subtotal = bill.orders.reduce((sum, order) => {
    const orderTotal = roundToPrecision(order.value * order.quantity);
    return roundToPrecision(sum + orderTotal);
  }, 0);

  const expectedTotal = roundToPrecision(subtotal + bill.vat + bill.serviceCharge);

  // Get total from orders (assuming one of the orders might be the total)
  const actualTotal = bill.orders.reduce((sum, order) => {
    return roundToPrecision(sum + order.value);
  }, 0);

  // Allow for small rounding differences (within 0.01 unit of currency for 2 decimal places)
  const tolerance = 0.01;
  const difference = Math.abs(roundToPrecision(expectedTotal - actualTotal));
  const isValid = difference <= tolerance;

  return {
    ...bill,
    isBillValid: isValid
  };
}