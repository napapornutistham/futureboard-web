

// Store the original fetch function
const originalFetch = global.fetch;

// Create our interceptor function
const fetchWithAuth = async (input: RequestInfo | URL, init?: RequestInit) => {
  
  // Create a new headers object from the existing headers (if any)
  const headers = new Headers(init?.headers || {});
  
  if (!headers.has('x-request-id')) {
    headers.set('x-request-id', crypto.randomUUID());
  }


  // Create the modified init object with our new headers
  const modifiedInit = {
    ...init,
    headers,
  };

  // Call the original fetch with our modified init
  return originalFetch(input, modifiedInit);
};

// Override the global fetch
global.fetch = fetchWithAuth;

// Export the intercepted fetch if needed elsewhere
export default fetchWithAuth;