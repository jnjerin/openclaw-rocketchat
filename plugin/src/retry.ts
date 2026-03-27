import { Result } from './types';

// Configuration for retry behavior
interface RetryOptions {
  maxAttempts: number;   // How many times to try total
  baseDelayMs: number;   // Starting delay between retries in milliseconds
  maxDelayMs: number;    // Maximum delay — don't wait longer than this
}

// Default retry settings — these are sensible defaults for most cases
const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxAttempts: 3,
  baseDelayMs: 1000,   // Start with 1 second
  maxDelayMs: 10000,   // Never wait more than 10 seconds
};

// Helper function to pause execution for a given number of milliseconds
// setTimeout fires a callback after the delay
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// The retry wrapper takes any async operation and retries it
// if it fails with a retryable error
export async function withRetry<T>(
  // The operation to retry — a function that returns a Promise of Result
  operation: () => Promise<Result<T>>,
  options: RetryOptions = DEFAULT_RETRY_OPTIONS
): Promise<Result<T>> {
  
  let lastResult: Result<T> | null = null;
  
  for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
    
    console.log(`[RC Plugin] Attempt ${attempt}/${options.maxAttempts}`);
    
    // Run the operation
    const result = await operation();
    
    // Success — return immediately, no need to retry
    if (result.ok) {
      if (attempt > 1) {
        console.log(`[RC Plugin] Succeeded on attempt ${attempt}`);
      }
      return result;
    }
    
    lastResult = result;
    
    // Not retryable — return immediately with the error
    // Examples: auth failure, invalid config, room not found
    if (!result.retryable) {
      console.error(`[RC Plugin] Non-retryable error: ${result.error}`);
      return result;
    }
    
    // If this was the last attempt, return the failure
    if (attempt === options.maxAttempts) {
      console.error(
        `[RC Plugin] All ${options.maxAttempts} attempts failed. ` +
        `Last error: ${result.error}`
      );
      return result;
    }
    
    // Calculate how long to wait before next attempt
    // Exponential backoff: 1s, 2s, 4s, 8s...
    const exponentialDelay = options.baseDelayMs * Math.pow(2, attempt - 1);
    
    // Add jitter — a random amount between 0 and 1000ms
    const jitter = Math.random() * 1000;
    
    // Cap at maxDelayMs — don't wait forever
    const delay = Math.min(exponentialDelay + jitter, options.maxDelayMs);
    
    console.log(
      `[RC Plugin] Attempt ${attempt} failed: ${result.error}. ` +
      `Retrying in ${Math.round(delay)}ms...`
    );
    
    await sleep(delay);
  }
  
  return lastResult!;
}