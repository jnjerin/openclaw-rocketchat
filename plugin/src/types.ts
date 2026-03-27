// This describes the shape of one RC account's configuration
// The owner puts this in their OpenClaw config file
// Think of it as the "settings" for connecting to their RC server
export interface RocketChatAccount {
  // The URL of their RC server
  // Example: "http://localhost:3000" or "https://chat.mycompany.com"
  serverUrl: string;
  
  // RC Personal Access Token for authentication
  // Generated in RC: My Account → Personal Access Tokens
  authToken: string;
  
  // The RC user ID that goes with the auth token
  // Found in RC: My Account → Personal Access Tokens
  userId: string;
  
  // Secret token that RC includes in every outgoing webhook
  // The plugin checks this to verify the request is from YOUR RC server
  outgoingWebhookToken: string;
  
  // The RC room ID where proactive messages should be delivered
  // This is for scheduled/triggered messages where no user started the conversation
  // Set during onboarding — the owner's DM room with the bot
  defaultRoomId?: string;
  
  // Whether this account is active
  enabled?: boolean;
}

// This describes the full shape of the rocketchat section in OC config
// When the owner edits ~/.openclaw/openclaw.json, this is what they fill in
export interface RocketChatConfig {
  accounts: {
    [accountId: string]: RocketChatAccount;
  };
}

// This describes an inbound message arriving from RC via outgoing webhook
// RC sends this payload to the plugin when a user sends a message
export interface RocketChatInboundPayload {
  token: string;        // Security token — must match outgoingWebhookToken
  channel_id: string;   // The RC room ID where the message was sent
  channel_name: string; // Human-readable room name
  user_id: string;      // The RC user ID who sent the message
  user_name: string;    // The RC username who sent the message
  text: string;         // The actual message content
  timestamp: string;    // When the message was sent
}

// Result type — instead of throwing errors, functions return this
// ok:true means success, ok:false means failure
// This makes error handling explicit and predictable
export type Result<T> = 
  | { ok: true; data: T }
  | { ok: false; error: string; retryable: boolean };