export interface RewriterConfig {
  model: string;
  maxTokens: number;
  minInputLength: number;
  maxInputLength: number;
  timeoutMs: number;
}

export const DEFAULT_CONFIG: RewriterConfig = {
  model: "gemini-2.5-flash",
  maxTokens: 600,
  minInputLength: 20,
  maxInputLength: 3000,
  timeoutMs: 10000,
};
