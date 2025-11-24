export type SuiAddress = string;
export type ObjectID = string;

export interface LLMRequest {
  provider: 'openai' | 'google';
  model: string;
  temperature?: number;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  tools?: Array<any>;
}

export interface LLMResponse {
  id: string;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ProxyRequest {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers: Record<string, string>;
  body?: string;
  key_mapping?: Record<string, string>;
}

export interface ProxyResponse {
  status_code: number;
  headers: Record<string, string>;
  body: string;
}

export interface SuiInitSettings {
  projectId: ObjectID;
  agentId: SuiAddress;
  agentLabel: string;
  signMessage: (msg: string) => Promise<string>;
  enclaveUrl: string;
  suiClient: any;
  maxRetryCount?: number;
}

