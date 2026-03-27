import { listAccountIds, resolveAccount } from './config';
import { sendTextToRocketChat } from './outbound';
import { processInboundWebhook } from './inbound';
import { withRetry } from './retry';

// This is the complete channel plugin object
// Every field here is part of the contract OpenClaw expects, OpenClaw calls these methods
export const rcChannelPlugin = {
  
  // Unique identifier for this channel
  // Must match the "id" in openclaw.plugin.json
  id: "rocketchat",
  
  // Metadata — used in CLI lists, UI labels, onboarding wizard
  meta: {
    id: "rocketchat",
    label: "Rocket.Chat",
    selectionLabel: "Rocket.Chat (self-hosted)",
    docsPath: "/channels/rocketchat",
    blurb: "Connect your self-hosted Rocket.Chat to OpenClaw.",
    aliases: ["rc", "rocket"],  // Alternative names users can type
  },
  
  // What this channel can do
  // "direct" means DM-style conversations
  capabilities: {
    chatTypes: ["direct" as const],
  },
  
  // Config adapter - OpenClaw uses these to read account information
  config: {
    // Returns list of configured account IDs
    // OpenClaw calls this to know what accounts exist
    listAccountIds: (cfg: any): string[] => {
      return listAccountIds(cfg);
    },
    
    // Returns the config for a specific account
    // OpenClaw calls this before sending messages to get credentials
    resolveAccount: (cfg: any, accountId: string) => {
      return resolveAccount(cfg, accountId);
    },
  },
  
  // Outbound adapter — OpenClaw calls this to deliver messages TO RC
  // This is called when:
  // 1. The agent has a response to a user's message
  // 2. A scheduled task completes
  // 3. A trigger fires
  outbound: {
    // "direct" means we POST the message directly to RC's API
    // As opposed to "queue" which would store messages and send in batches
    deliveryMode: "direct" as const,
    
    // The main send function
    // OpenClaw calls this with the message text and conversation context
    sendText: async (params: any): Promise<{ ok: boolean }> => {
      console.log("[RC Plugin] sendText called");
      console.log("[RC Plugin] Params:", JSON.stringify(params, null, 2));
      
      // Extract the room ID from conversation context
      // externalId is how OpenClaw stores the RC room ID
      // This is the "session routing" - how we know WHERE to send the response
      const roomId = params?.conversation?.externalId;
      
      // If no roomId in conversation context, fall back to defaultRoomId
      // This handles proactive messages (scheduled/triggered)
      // where there's no original user conversation to reply to
      const account = resolveAccount(params?.cfg, params?.accountId);
      const effectiveRoomId = roomId ?? account?.defaultRoomId;
      
      if (!effectiveRoomId) {
        console.error("[RC Plugin] No room ID available — cannot deliver message");
        return { ok: false };
      }
      
      if (!account) {
        console.error("[RC Plugin] No account config found");
        return { ok: false };
      }
      
      // Use retry wrapper for reliability
      const result = await withRetry(() => 
        sendTextToRocketChat(params.text, effectiveRoomId, account)
      );
      
      if (!result.ok) {
        console.error(`[RC Plugin] Failed to send: ${result.error}`);
      }
      
      return { ok: result.ok };
    },
  },
  
  // Gateway adapter - OpenClaw calls start() when the channel starts up
  // This is where we register our inbound webhook handler
  // So OpenClaw knows how to receive messages from RC
  gateway: {
    // Called when OpenClaw starts up with this channel configured
    start: async ({ cfg, dispatch, accountId }: any): Promise<void> => {
      console.log("[RC Plugin] Gateway starting...");
      
      const account = resolveAccount(cfg, accountId);
      
      if (!account) {
        console.error("[RC Plugin] Cannot start gateway — no account config");
        return;
      }
      
      console.log(`[RC Plugin] Gateway started for account: ${accountId}`);
      console.log(`[RC Plugin] RC Server: ${account.serverUrl}`);
      console.log(
        "[RC Plugin] Configure RC Outgoing Webhook to point to your OpenClaw webhook endpoint"
      );
      
      // TODO: Register HTTP endpoint to receive RC outgoing webhooks
      // The dispatch function is what we'll call when a message arrives
      // dispatch({ channel: "rocketchat", message: {...} })
    },
    
    // Called when OpenClaw shuts down
    stop: async (): Promise<void> => {
      console.log("[RC Plugin] Gateway stopped");
    },
  },
};