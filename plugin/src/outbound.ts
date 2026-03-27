import { RocketChatAccount, Result } from './types';

// This function sends a text message to Rocket.Chat
// It's called by OpenClaw whenever the agent has a response to deliver
// OpenClaw agent produces output → this function delivers it to RC
export async function sendTextToRocketChat(
  text: string,           // The message content to send
  roomId: string,         // Which RC room to send it to
  account: RocketChatAccount  // The RC credentials to use
): Promise<Result<void>> {
  
  // Validate we have everything we need before making the network call
  // Fail fast with clear error messages rather than letting RC API
  // return confusing errors
  if (!account.serverUrl) {
    return { 
      ok: false, 
      error: "RC server URL not configured", 
      retryable: false  // Not retryable — user needs to fix their config
    };
  }
  
  if (!account.authToken || !account.userId) {
    return { 
      ok: false, 
      error: "RC authentication credentials not configured", 
      retryable: false  // Not retryable — user needs to fix their config
    };
  }
  
  if (!roomId) {
    return { 
      ok: false, 
      error: "No room ID provided — cannot deliver message", 
      retryable: false
    };
  }

  try {
    // Make the HTTP POST request to RC's REST API
    // This is the standard RC endpoint for sending messages
    const response = await fetch(
      `${account.serverUrl}/api/v1/chat.postMessage`,
      {
        method: "POST",
        headers: {
          // RC requires both X-Auth-Token AND X-User-Id for authentication
          // One without the other will get a 401 Unauthorized
          "X-Auth-Token": account.authToken,
          "X-User-Id": account.userId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomId,  // Where to send the message
          text,    // What to say
        }),
      }
    );

    // Handle different HTTP status codes with specific error messages
    // Important for debugging and for knowing whether to retry
    
    if (response.status === 401) {
      // Token expired or invalid — user needs to generate a new one
      // NOT retryable — retrying with the same bad token will keep failing
      return { 
        ok: false, 
        error: "RC authentication failed — check your authToken and userId", 
        retryable: false 
      };
    }
    
    if (response.status === 429) {
      // RC is rate limiting us — we're sending too many messages too fast
      // IS retryable — wait and try again
      return { 
        ok: false, 
        error: "RC rate limit exceeded", 
        retryable: true 
      };
    }
    
    if (response.status === 404) {
      // The room doesn't exist or bot doesn't have access
      // NOT retryable — wrong room ID
      return { 
        ok: false, 
        error: `RC room ${roomId} not found or not accessible`, 
        retryable: false 
      };
    }
    
    if (!response.ok) {
      // Some other error — treat as retryable since we don't know the cause
      return { 
        ok: false, 
        error: `RC API returned ${response.status}`, 
        retryable: true 
      };
    }

    // Success
    console.log(`[RC Plugin] Message delivered to room ${roomId}`);
    return { ok: true, data: undefined };

  } catch (error) {
    // fetch() throws when there's a network error
    // Examples: RC server is down, DNS failure, timeout
    // IS retryable — the server might come back up
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`[RC Plugin] Network error: ${message}`);
    return { 
      ok: false, 
      error: `Network error: ${message}`, 
      retryable: true 
    };
  }
}