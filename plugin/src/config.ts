import { RocketChatAccount, RocketChatConfig } from './types';

// This function reads the owner's RC configuration from OpenClaw's config object
// OpenClaw passes cfg (the full config) to many plugin functions
// We extract just the rocketchat section from it
export function getRocketChatConfig(cfg: any): RocketChatConfig | null {
  // The ?. is "optional chaining" — if cfg is null or cfg.channels is null,
  // instead of crashing with "cannot read property of null",
  // it just returns undefined gracefully
  const rcConfig = cfg?.channels?.rocketchat;
  
  if (!rcConfig) {
    // Owner hasn't configured the rocketchat channel yet
    return null;
  }
  
  return rcConfig as RocketChatConfig;
}

// Gets a specific account from config
// accountId is usually "default" for single-owner setup
export function resolveAccount(
  cfg: any, 
  accountId: string = "default"
): RocketChatAccount | null {
  const rcConfig = getRocketChatConfig(cfg);
  
  if (!rcConfig) return null;
  
  // Try the requested accountId first, fall back to "default"
  return rcConfig.accounts?.[accountId] 
    ?? rcConfig.accounts?.["default"] 
    ?? null;
}

// Gets all configured account IDs
// OpenClaw calls this to know what accounts exist for this channel
export function listAccountIds(cfg: any): string[] {
  const rcConfig = getRocketChatConfig(cfg);
  
  if (!rcConfig?.accounts) return [];
  
  // Object.keys() gets all the keys from an object
  // If accounts = { "default": {...}, "work": {...} }
  // Object.keys() returns ["default", "work"]
  return Object.keys(rcConfig.accounts);
}