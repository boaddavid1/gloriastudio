import { IAiProvider } from './interfaces';
import { GeminiProvider } from './gemini.provider';
import { MockAiProvider } from './mock.provider';
import { env } from '../config/env';
import { AppError } from '../errors/app-error';

class UnavailableAiProvider implements IAiProvider {
  public readonly name = 'unavailable';
  public readonly defaultModel = 'none';

  public isConfigured(): boolean {
    return false;
  }

  public async generateText(): Promise<never> {
    throw AppError.serviceUnavailable(
      'AI assistant services are currently disabled or unavailable on this platform.'
    );
  }
}

export class AiProviderFactory {
  private static instance: IAiProvider | null = null;

  public static getProvider(overrideProviderName?: string): IAiProvider {
    const providerName = overrideProviderName || env.AI_PROVIDER;

    switch (providerName) {
      case 'mock':
        return new MockAiProvider();
      case 'gemini':
        return new GeminiProvider(env.GEMINI_API_KEY, env.AI_MODEL);
      case 'unavailable':
        return new UnavailableAiProvider();
      default:
        // If unknown or unsupported provider, throw clear error
        throw AppError.serviceUnavailable(
          `Configured AI provider '${providerName}' is not currently supported or configured.`
        );
    }
  }

  public static getDefaultProvider(): IAiProvider {
    if (!this.instance) {
      this.instance = this.getProvider();
    }
    return this.instance;
  }

  public static setProvider(provider: IAiProvider | null): void {
    this.instance = provider;
  }
}

