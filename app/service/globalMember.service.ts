import { getProfile } from './liff.service';

export interface GlobalMember {
  id: string;
  user_id: string;
  name: string;
  promptpay: string | null;
  created_at: string;
  updated_at: string;
}

// Helper function to get authorization header
async function getAuthHeader(): Promise<string> {
  try {
    const profile = await getProfile();
    if (!profile) {
      throw new Error('Profile not available');
    }
    return `Bearer ${profile.userId}`;
  } catch (error) {
    console.error('Error getting profile for auth header:', error);
    throw new Error('Failed to get authorization');
  }
}

// Get all global members for the current user
export async function getGlobalMembers(): Promise<GlobalMember[]> {
  try {
    const authHeader = await getAuthHeader();
    
    const response = await fetch('/kraijai/api/global-members', {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch global members');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching global members:', error);
    throw error;
  }
}

// Create a new global member
export async function createGlobalMember(name: string, promptpay?: string): Promise<GlobalMember> {
  try {
    const authHeader = await getAuthHeader();
    
    const response = await fetch('/kraijai/api/global-members', {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        promptpay,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create global member');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating global member:', error);
    throw error;
  }
}

// Update an existing global member
export async function updateGlobalMember(id: string, name: string, promptpay?: string): Promise<GlobalMember> {
  try {
    const authHeader = await getAuthHeader();
    
    const response = await fetch('/kraijai/api/global-members', {
      method: 'PUT',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id,
        name,
        promptpay,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update global member');
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating global member:', error);
    throw error;
  }
}

// Delete a global member
export async function deleteGlobalMember(id: string): Promise<boolean> {
  try {
    const authHeader = await getAuthHeader();
    
    const response = await fetch(`/kraijai/api/global-members?id=${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to delete global member');
    }

    return true;
  } catch (error) {
    console.error('Error deleting global member:', error);
    throw error;
  }
} 

// Get global members by IDs
export async function getGlobalMembersByIds(ids: string[]): Promise<GlobalMember[]> {
  try {
    const authHeader = await getAuthHeader();
    
    const response = await fetch(`/kraijai/api/global-members/by-ids?ids=${ids.join(',')}`, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch global members by IDs');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching global members by IDs:', error);
    throw error;
  }
} 