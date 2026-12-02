export interface AiGenerateOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json';
  timeoutMs?: number;
}

export interface AiGenerateResult {
  text: string;
  provider: string;
  model: string;
  inputTokensEstimate?: number;
  outputTokensEstimate?: number;
}

export interface IAiProvider {
  readonly name: string;
  readonly defaultModel: string;
  isConfigured(): boolean;
  generateText(prompt: string, options?: AiGenerateOptions): Promise<AiGenerateResult>;
  transcribeMedia?(
    buffer: Buffer,
    mimeType: string,
    prompt: string,
    options?: AiGenerateOptions
  ): Promise<AiGenerateResult>;
}

