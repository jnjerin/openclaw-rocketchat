import { RocketChatAccount, RocketChatInboundPayload } from './types';

// This function is called when RC sends an outgoing webhook to the plugin
// Returns the extracted message data if valid, null if the request should be rejected
export function processInboundWebhook(
  // The raw body that RC sent to our webhook endpoint
  body: any,
  // The account config, which contains the expected security token
  account: RocketChatAccount
): { userId: string; roomId: string; text: string } | null {
  
  // SECURITY CHECK — verify the request is from user's RC server
  // RC includes the outgoing webhook token in every request
  // If the token doesn't match, reject immediately
  if (!body.token || body.token !== account.outgoingWebhookToken) {
    console.error(
      "[RC Plugin] SECURITY: Webhook token mismatch — rejecting request"
    );
    return null;
  }
  
  // Extract the fields we need
  const payload = body as RocketChatInboundPayload;
  
  // Validate required fields exist
  if (!payload.text || !payload.channel_id || !payload.user_id) {
    console.error("[RC Plugin] Invalid webhook payload — missing required fields");
    return null;
  }
  
  // Return the extracted, validated data
  return {
    userId: payload.user_id,
    roomId: payload.channel_id,  // This is where we'll send the reply
    text: payload.text,
  };
}