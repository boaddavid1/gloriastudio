import { IAiProvider, AiGenerateOptions, AiGenerateResult } from './interfaces';
import { AppError } from '../errors/app-error';

export class GeminiProvider implements IAiProvider {
  public readonly name = 'gemini';
  public readonly defaultModel: string;
  private apiKey?: string;

  constructor(apiKey?: string, defaultModel = 'gemini-1.5-flash') {
    this.apiKey = apiKey;
    this.defaultModel = defaultModel;
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  public async generateText(prompt: string, options?: AiGenerateOptions): Promise<AiGenerateResult> {
    if (!this.isConfigured()) {
      throw AppError.serviceUnavailable(
        'AI features are currently unavailable: GEMINI_API_KEY is not configured on the server. Please contact platform administration.'
      );
    }

    const model = this.defaultModel;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;
    const timeoutMs = options?.timeoutMs || 20000;

    const requestBody: any = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 1500,
      },
    };

    if (options?.systemPrompt) {
      requestBody.systemInstruction = {
        parts: [{ text: options.systemPrompt }],
      };
    }

    if (options?.responseFormat === 'json') {
      requestBody.generationConfig.responseMimeType = 'application/json';
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw AppError.tooManyRequests(
            'AI service is currently experiencing high demand. Please try again shortly.'
          );
        }
        const errorText = await response.text();
        console.error(`Gemini API error [${response.status}]:`, errorText);
        throw AppError.internal(
          `AI generation failed with upstream status ${response.status}. Please try again later.`
        );
      }

      const data = (await response.json()) as any;
      const candidate = data.candidates?.[0];
      const text = candidate?.content?.parts?.[0]?.text;

      if (!text) {
        throw AppError.internal('Received empty response from AI service');
      }

      return {
        text,
        provider: this.name,
        model,
        inputTokensEstimate: Math.ceil(prompt.length / 4),
        outputTokensEstimate: Math.ceil(text.length / 4),
      };
    } catch (err: any) {
      if (err.name === 'TimeoutError' || err.code === 23) {
        throw AppError.gatewayTimeout('AI service request timed out after 20 seconds. Please try again.');
      }
      if (err instanceof AppError) {
        throw err;
      }
      console.error('Gemini provider error:', err);
      throw AppError.internal('An unexpected error occurred while communicating with the AI service');
    }
  }
}

