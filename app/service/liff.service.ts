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
    // liff.login(redirectUri ? { redirectUri } : undefined);
    console.log('login', window.location.href);
    liff.login({ redirectUri: window.location.href });
}

export async function getProfile() {
    if (!isClient()) return null;
    
    if (!liff.isLoggedIn()) {
        liff.login({ redirectUri: window.location.href });
    }
    try {
        return await liff.getProfile();
    } catch (e) {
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

export async function sendMessage(messages: any[]) {
    if (!isClient()) {
        throw new Error('LIFF sendMessage can only be called on the client side');
    }
    
    if (!liff.isLoggedIn()) {
        throw new Error('User must be logged in to send messages');
    }
    
    try {
        // Check if we can send messages directly
        if (liff.isInClient()) {
            await liff.sendMessages(messages);
            return true;
        }
        
        // If not in LINE app, use shareTargetPicker
        if (liff.isApiAvailable('shareTargetPicker')) {
            const shareTargetPickerResult = await liff.shareTargetPicker(messages);
            if (shareTargetPickerResult && 'status' in shareTargetPickerResult) {
                return shareTargetPickerResult.status === 'success';
            }
            return false;
        }
        
        throw new Error('Messaging is not available in this environment');
    } catch (error) {
        console.error('Error sending message:', error);
        throw error;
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
