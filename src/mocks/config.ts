// Global mock configuration — toggled from the DevToolbar in the UI
export const mockConfig = {
  latencyMs: 200,
  failureRate: 0,   // 0–1, probability of simulated API failure
  failureStatus: 500,
};

export function applyLatency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, mockConfig.latencyMs));
}

export function shouldFail(): boolean {
  return Math.random() < mockConfig.failureRate;
}
