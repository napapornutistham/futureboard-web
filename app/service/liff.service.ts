import liff from '@line/liff';

export const liffDefaultId = process.env.NEXT_PUBLIC_LIFF_ID as string;

// Configuration for specific channel and user
export const TARGET_CHANNEL_ID = '2007575769';
export const TARGET_USER_ID = 'U9a264a7a9a0b48c3ca782d3e3672860d';

// Helper function to check if we're on the client side
const isClient = () => typeof window !== 'undefined';

export async function initLiff(liffId: string = liffDefaultId) {
    if (!isClient()) {
        throw new Error('LIFF can only be initialized on the client side');
    }
    
    if (!liffId) {
        throw new Error('liffId is required for LIFF initialization');
    }    
    await liff.init({ liffId });
}

export function isLoggedIn() {
    if (!isClient()) return false;
    return liff.isLoggedIn();
}

export function login(redirectUri?: string) {
    if (!isClient()) {
        throw new Error('LIFF login can only be called on the client side');
    }
    // Use current page URL as redirectUri if not provided
    const targetRedirectUri = redirectUri || window.location.href;
    console.log('login with redirectUri:', targetRedirectUri);
    liff.login({ redirectUri: targetRedirectUri });
}

export async function getProfile() {
    if (!isClient()) return null;
    
    if (!liff.isLoggedIn()) {
        // Don't automatically login here, let the calling code handle it
        console.log('User not logged in, getProfile returning null');
        return null;
    }
    try {
        return await liff.getProfile();
    } catch (e) {
        console.error('Error getting profile:', e);
        return null;
    }
}

// Check if user has permission to send messages
export function hasMessagePermission(): boolean {
    if (!isClient()) return false;
    return liff.isApiAvailable('shareTargetPicker') || liff.isApiAvailable('sendMessages');
}

// Request permission to send messages
export async function requestMessagePermission(): Promise<boolean> {
    if (!isClient()) return false;
    
    try {
        // Check if we're in a LIFF environment that supports messaging
        if (!liff.isInClient() && !liff.isApiAvailable('shareTargetPicker')) {
            throw new Error('Messaging is only available in LINE app or with shareTargetPicker permission');
        }

        // If in LINE app, we can send messages directly
        if (liff.isInClient()) {
            return true;
        }

        // If not in LINE app, we need to use shareTargetPicker
        if (liff.isApiAvailable('shareTargetPicker')) {
            return true;
        }

        return false;
    } catch (error) {
        console.error('Error requesting message permission:', error);
        return false;
    }
}

// Debounce mechanism to prevent multiple simultaneous shareTargetPicker calls
let isSharing = false;

export async function sendMessage(messages: any[]) {
    if (!isClient()) {
        throw new Error('LIFF sendMessage can only be called on the client side');
    }
    
    // Wait for LIFF to be ready
    const liffReady = await waitForLiffReady();
    if (!liffReady) {
        throw new Error('LIFF is not ready. Please try again.');
    }
    
    if (!liff.isLoggedIn()) {
        throw new Error('User must be logged in to send messages');
    }
    
    // Prevent multiple simultaneous calls
    if (isSharing) {
        console.log('Share operation already in progress, skipping...');
        return false;
    }
    
    try {
        isSharing = true;
        
        // Safely check API availability
        let isApiAvailable_shareTargetPicker = false;
        let isApiAvailable_sendMessages = false;
        
        try {
            isApiAvailable_shareTargetPicker = liff.isApiAvailable('shareTargetPicker');
        } catch (error) {
            console.warn('shareTargetPicker API check failed:', error);
        }
        
        try {
            isApiAvailable_sendMessages = liff.isApiAvailable('sendMessages');
        } catch (error) {
            console.warn('sendMessages API check failed:', error);
        }
        
        console.log('LIFF Environment Check:', {
            isInClient: liff.isInClient(),
            isApiAvailable_shareTargetPicker,
            isApiAvailable_sendMessages,
            isLoggedIn: liff.isLoggedIn()
        });
        
        // Always use shareTargetPicker when available for better compatibility
        if (isApiAvailable_shareTargetPicker) {
            console.log('Using shareTargetPicker for message sharing');
            
            // Add timeout to prevent hanging
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('shareTargetPicker timeout')), 10000); // 10 second timeout
            });
            
            const shareTargetPickerPromise = liff.shareTargetPicker(messages);
            
            const shareTargetPickerResult = await Promise.race([
                shareTargetPickerPromise,
                timeoutPromise
            ]);
            
            console.log('shareTargetPicker result:', shareTargetPickerResult);
            if (shareTargetPickerResult && typeof shareTargetPickerResult === 'object' && 'status' in shareTargetPickerResult) {
                return shareTargetPickerResult.status === 'success';
            }
            return false;
        }
        
        // Fallback to sendMessages only if shareTargetPicker is not available
        if (liff.isInClient() && isApiAvailable_sendMessages) {
            console.log('Using sendMessages as fallback');
            await liff.sendMessages(messages);
            return true;
        }
        
        throw new Error('Messaging is not available in this environment');
    } catch (error) {
        console.error('Error sending message:', error);
        throw error;
    } finally {
        isSharing = false;
    }
}

// Enhanced function to send messages to specific channel
export async function sendMessageToChannel(messages: any[], channelId: string = TARGET_CHANNEL_ID) {
    if (!isClient()) {
        throw new Error('LIFF sendMessageToChannel can only be called on the client side');
    }
    
    if (!liff.isLoggedIn()) {
        throw new Error('User must be logged in to send messages');
    }
    
    try {
        // Add channel information to messages if supported
        const enhancedMessages = messages.map(message => ({
            ...message,
            // Note: LIFF sendMessages doesn't directly support channel targeting
            // This would typically require LINE Bot API integration
        }));
        
        // In LINE app, always use shareTargetPicker for better compatibility
        if (liff.isInClient()) {
            if (liff.isApiAvailable('shareTargetPicker')) {
                const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
                if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                    console.log(`Message shared to channel: ${channelId}`);
                    return shareTargetPickerResult.status === 'success';
                }
                return false;
            } else {
                // Fallback to sendMessages only if shareTargetPicker is not available
                await liff.sendMessages(enhancedMessages);
                console.log(`Message sent to channel: ${channelId}`);
                return true;
            }
        }
        
        // If not in LINE app, use shareTargetPicker
        if (liff.isApiAvailable('shareTargetPicker')) {
            const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
            if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                console.log(`Message shared to channel: ${channelId}`);
                return shareTargetPickerResult.status === 'success';
            }
            return false;
        }
        
        throw new Error('Messaging is not available in this environment');
    } catch (error) {
        console.error('Error sending message to channel:', error);
        throw error;
    }
}

// Enhanced function to send messages to specific user
export async function sendMessageToUser(messages: any[], userId: string = TARGET_USER_ID) {
    if (!isClient()) {
        throw new Error('LIFF sendMessageToUser can only be called on the client side');
    }
    
    if (!liff.isLoggedIn()) {
        throw new Error('User must be logged in to send messages');
    }
    
    try {
        // Add user targeting information to messages if supported
        const enhancedMessages = messages.map(message => ({
            ...message,
            // Note: LIFF sendMessages doesn't directly support user targeting
            // This would typically require LINE Bot API integration
        }));
        
        // In LINE app, always use shareTargetPicker for better compatibility
        if (liff.isInClient()) {
            if (liff.isApiAvailable('shareTargetPicker')) {
                const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
                if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                    console.log(`Message shared to user: ${userId}`);
                    return shareTargetPickerResult.status === 'success';
                }
                return false;
            } else {
                // Fallback to sendMessages only if shareTargetPicker is not available
                await liff.sendMessages(enhancedMessages);
                console.log(`Message sent to user: ${userId}`);
                return true;
            }
        }
        
        // If not in LINE app, use shareTargetPicker
        if (liff.isApiAvailable('shareTargetPicker')) {
            const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
            if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                console.log(`Message shared to user: ${userId}`);
                return shareTargetPickerResult.status === 'success';
            }
            return false;
        }
        
        throw new Error('Messaging is not available in this environment');
    } catch (error) {
        console.error('Error sending message to user:', error);
        throw error;
    }
}

// Function to send messages to both specific channel and user
export async function sendMessageToTarget(messages: any[], channelId: string = TARGET_CHANNEL_ID, userId: string = TARGET_USER_ID) {
    if (!isClient()) {
        throw new Error('LIFF sendMessageToTarget can only be called on the client side');
    }
    
    if (!liff.isLoggedIn()) {
        throw new Error('User must be logged in to send messages');
    }
    
    try {
        // Add targeting information to messages
        const enhancedMessages = messages.map(message => ({
            ...message,
            // Add metadata for targeting (this is conceptual - actual implementation depends on your backend)
            metadata: {
                targetChannelId: channelId,
                targetUserId: userId,
                timestamp: new Date().toISOString()
            }
        }));
        
        // In LINE app, always use shareTargetPicker for better compatibility
        if (liff.isInClient()) {
            if (liff.isApiAvailable('shareTargetPicker')) {
                const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
                if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                    console.log(`Message shared to channel: ${channelId} and user: ${userId}`);
                    return shareTargetPickerResult.status === 'success';
                }
                return false;
            } else {
                // Fallback to sendMessages only if shareTargetPicker is not available
                await liff.sendMessages(enhancedMessages);
                console.log(`Message sent to channel: ${channelId} and user: ${userId}`);
                return true;
            }
        }
        
        // If not in LINE app, use shareTargetPicker
        if (liff.isApiAvailable('shareTargetPicker')) {
            const shareTargetPickerResult = await liff.shareTargetPicker(enhancedMessages);
            if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                console.log(`Message shared to channel: ${channelId} and user: ${userId}`);
                return shareTargetPickerResult.status === 'success';
            }
            return false;
        }
        
        throw new Error('Messaging is not available in this environment');
    } catch (error) {
        console.error('Error sending message to target:', error);
        throw error;
    }
}

// Helper function to create text messages
export function createTextMessage(text: string) {
    return {
        type: 'text',
        text: text
    };
}

// Helper function to create image messages
export function createImageMessage(originalContentUrl: string, previewImageUrl?: string) {
    return {
        type: 'image',
        originalContentUrl: originalContentUrl,
        previewImageUrl: previewImageUrl || originalContentUrl
    };
}

// Helper function to create flex messages
export function createFlexMessage(altText: string, contents: any) {
    return {
        type: 'flex',
        altText: altText,
        contents: contents
    };
}

// Helper function to check LIFF environment and permissions
export function checkLiffEnvironment() {
    if (!isClient()) {
        return {
            isClient: false,
            isInClient: false,
            isLoggedIn: false,
            hasShareTargetPicker: false,
            hasSendMessages: false,
            error: 'Not in client environment'
        };
    }
    
    try {
        // Check if LIFF is initialized
        if (!liff || typeof liff.isInClient !== 'function') {
            return {
                isClient: true,
                isInClient: false,
                isLoggedIn: false,
                hasShareTargetPicker: false,
                hasSendMessages: false,
                error: 'LIFF not initialized'
            };
        }

        // Safely check API availability with try-catch
        let hasShareTargetPicker = false;
        let hasSendMessages = false;
        
        try {
            hasShareTargetPicker = liff.isApiAvailable('shareTargetPicker');
        } catch (error) {
            console.warn('shareTargetPicker API check failed:', error);
        }
        
        try {
            hasSendMessages = liff.isApiAvailable('sendMessages');
        } catch (error) {
            console.warn('sendMessages API check failed:', error);
        }
        
        return {
            isClient: true,
            isInClient: liff.isInClient(),
            isLoggedIn: liff.isLoggedIn(),
            hasShareTargetPicker,
            hasSendMessages,
            error: null
        };
    } catch (error) {
        console.error('Error checking LIFF environment:', error);
        return {
            isClient: true,
            isInClient: false,
            isLoggedIn: false,
            hasShareTargetPicker: false,
            hasSendMessages: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}

// Helper function to wait for LIFF to be ready
export async function waitForLiffReady(maxWaitTime = 10000): Promise<boolean> {
    if (!isClient()) {
        return false;
    }
    
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
        try {
            // Check if LIFF is initialized and has basic functions
            if (liff && typeof liff.isInClient === 'function' && typeof liff.isLoggedIn === 'function') {
                return true;
            }
        } catch (error) {
            console.warn('LIFF not ready yet:', error);
        }
        
        // Wait 100ms before checking again
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.warn('LIFF ready timeout reached');
    return false;
}
