// This is the entry point OpenClaw loads when it starts the plugin
// It must export a default object with a register() method

import { rcChannelPlugin } from './channel';

// The plugin object OpenClaw expects
const plugin = {
  // Must match the id in openclaw.plugin.json
  id: "rocketchat",
  
  name: "Rocket.Chat",
  
  description: "Connect your self-hosted Rocket.Chat to OpenClaw",
  
  // OpenClaw calls register() and passes in the api object
  // api gives us access to OpenClaw's registration methods
  register(api: any) {
    console.log("[RC Plugin] Registering Rocket.Chat channel...");
    
    // This is the key call - tells OpenClaw "I am a messaging channel"
    // OpenClaw will now call our plugin's methods when RC-related events happen
    api.registerChannel({ plugin: rcChannelPlugin });
    
    console.log("[RC Plugin] Rocket.Chat channel registered successfully");
  },
};

// Export as default - OpenClaw imports this
export default plugin;