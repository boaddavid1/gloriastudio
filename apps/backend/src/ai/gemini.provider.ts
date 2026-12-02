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

  /**
   * Transcribes or analyzes uploaded video/audio media using Gemini multimodal API.
   * Uses inlineData for <= 18MB files and Gemini Files API for larger uploads.
   */
  public async transcribeMedia(
    buffer: Buffer,
    mimeType: string,
    prompt: string,
    options?: AiGenerateOptions
  ): Promise<AiGenerateResult> {
    if (!this.isConfigured()) {
      throw AppError.serviceUnavailable(
        'AI transcription unavailable: GEMINI_API_KEY is not configured.'
      );
    }

    const model = this.defaultModel;
    const timeoutMs = options?.timeoutMs || 60000;
    const cleanMimeType = mimeType || 'video/mp4';

    let mediaPart: any;

    if (buffer.length <= 18 * 1024 * 1024) {
      mediaPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: buffer.toString('base64'),
        },
      };
    } else {
      // Upload via Gemini Files API for larger lecture videos
      const uploadRes = await fetch(
        `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': cleanMimeType,
            'X-Goog-Upload-Protocol': 'raw',
          },
          body: new Uint8Array(buffer),
          signal: AbortSignal.timeout(timeoutMs),
        }
      );

      if (!uploadRes.ok) {
        const errText = await uploadRes.text();
        throw AppError.internal(`Gemini File API upload failed [${uploadRes.status}]: ${errText}`);
      }

      const uploadData = (await uploadRes.json()) as any;
      const fileUri = uploadData?.file?.uri;
      const fileName = uploadData?.file?.name;
      if (!fileUri) {
        throw AppError.internal('Gemini File API did not return a file URI.');
      }

      // Brief poll if file is still PROCESSING
      let state = uploadData?.file?.state;
      let attempts = 0;
      while (state === 'PROCESSING' && fileName && attempts < 10) {
        await new Promise((r) => setTimeout(r, 2000));
        const checkRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${this.apiKey}`,
          { signal: AbortSignal.timeout(10000) }
        );
        if (checkRes.ok) {
          const checkData = (await checkRes.json()) as any;
          state = checkData?.state;
        }
        attempts++;
      }

      if (state === 'FAILED') {
        throw AppError.internal('Gemini media processing failed for this video.');
      }

      mediaPart = {
        fileData: {
          mimeType: cleanMimeType,
          fileUri,
        },
      };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;
    const requestBody: any = {
      contents: [
        {
          role: 'user',
          parts: [mediaPart, { text: prompt }],
        },
      ],
      generationConfig: {
        temperature: options?.temperature ?? 0.2,
        maxOutputTokens: options?.maxTokens ?? 4096,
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Gemini media API error [${response.status}]:`, errorText);
        throw AppError.internal(`Gemini video transcription failed [${response.status}].`);
      }

      const data = (await response.json()) as any;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw AppError.internal('Received empty transcription response from Gemini.');
      }

      return {
        text,
        provider: this.name,
        model,
        inputTokensEstimate: Math.ceil((prompt.length + buffer.length / 100) / 4),
        outputTokensEstimate: Math.ceil(text.length / 4),
      };
    } catch (err: any) {
      if (err.name === 'TimeoutError' || err.code === 23) {
        throw AppError.gatewayTimeout('Video transcription timed out. Please try again.');
      }
      if (err instanceof AppError) {
        throw err;
      }
      throw AppError.internal('Unexpected error during Gemini video transcription.');
    }
  }
}

