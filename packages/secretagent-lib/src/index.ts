/* eslint-disable @typescript-eslint/no-this-alias */
import ky, { HTTPError, KyInstance } from 'ky';
import https from 'node:https';
import { setTimeout } from 'node:timers/promises';
import { Agent } from 'undici';
import { normalizeClientRequestArgs } from './lib/msw-utils';
import { checkUrlInPatternList } from './lib/url-pattern-utils';
import { DynamicTool } from '@langchain/core/tools';
import type {
  SuiInitSettings,
  LLMRequest as SuiLLMRequest,
  LLMResponse as SuiLLMResponse,
  ProxyRequest as SuiProxyRequest,
  ProxyResponse as SuiProxyResponse,
} from './sui-types';

const SECRETAGENT_API_URL = DMNO_CONFIG.SECRETAGENT_API_URL;

type ProjectMetadata = {
  proxyUrls: Array<string>;
  staticConfig: Record<string, string>;
};

type ProjectInitSettings = {
  /** address used to identify this SecretAgent project - also holds the funds which pay for usage */
  projectId: string;
  /** wallet address of this agent, will be used to identify it */
  agentId: string;
  /** name/label for this agent, shown in the dashbaoard */
  agentLabel: string;
  /** method that signs a message using agent's wallet/keys  */
  signMessage: (m: string) => Promise<string>;
  /** max number of times to retry init if agent status is pending (optional, defaults to 10) */
  maxRetryCount?: number;
};

class SecretAgent {
  initSettings!: ProjectInitSettings | SuiInitSettings;
  projectMetadata?: ProjectMetadata;
  private accessedKeys = {} as Record<string, boolean>;
  api: KyInstance;
  private suiMode = false;
  private enclaveUrl?: string;
  private suiClient?: any;

  constructor() {
    this.api = ky.extend({
      prefixUrl: SECRETAGENT_API_URL,

      // need to ignore self-signed cert error if connecting to localhost
      ...(SECRETAGENT_API_URL.startsWith('https://localhost:') && {
        dispatcher: new Agent({ connect: { rejectUnauthorized: false } }),
      }),

      hooks: {
        beforeRequest: [
          async (request) => {
            if (!this.suiMode && this.initSettings) {
              request.headers.set('sa-agent-auth', this.agentAuthHeader);
              request.headers.set('sa-agent-label', (this.initSettings as ProjectInitSettings).agentLabel);
            }
          },
        ],
      },
    });
  }

  config = new Proxy({} as Record<string, string>, {
    get: (target, prop, receiver) => {
      if (typeof prop === 'symbol') throw new Error('symbols are not supported');

      // if we havent loaded config yet, we track it so we can verify its not a static item
      if (!this.projectMetadata) {
        this.accessedKeys[prop] = true;
        return `$$${prop}$$`;
      }

      if (this.projectMetadata.staticConfig[prop]) {
        return this.projectMetadata.staticConfig[prop];
      } else {
        return `$$${prop}$$`;
      }
    },
  });

  async init(initSettings: ProjectInitSettings | SuiInitSettings) {
    this.initSettings = initSettings;

    if ('enclaveUrl' in initSettings) {
      this.suiMode = true;
      this.enclaveUrl = initSettings.enclaveUrl;
      this.suiClient = initSettings.suiClient;
      await this.verifyAgent();
      this.enableInterceptors();
      return;
    }

    const maxRetryCount = (initSettings as ProjectInitSettings).maxRetryCount ?? 15;

    for (let retryCount = 0; retryCount < maxRetryCount; retryCount++) {
      try {
        await this.regenerateAuthHeader();
        const metadataReq = await this.api.get('agent/project-metadata');
        const metadata: any = await metadataReq.json();
        this.projectMetadata = metadata;
        setInterval(() => this.regenerateAuthHeader(), 25000).unref();
        break;
      } catch (err) {
        if (err instanceof HTTPError) {
          const errBody = await err.response.json();
          if (errBody?.status === 'pending') {
            if (retryCount === 0) {
              console.log('This agent is not yet enabled for this project');
              console.log(
                `An admin must approve it @ https://secretagent.sh/dashboard?projectId=${(initSettings as ProjectInitSettings).projectId}`
              );
              console.log('Will retry for the next few minutes...');
            } else {
              console.log(`> retry ${retryCount + 1} of ${maxRetryCount} failed`);
            }
            await setTimeout(10000);
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
    }

    const staticKeys = Object.keys(this.projectMetadata!.staticConfig);
    Object.keys(this.accessedKeys).forEach((k) => {
      if (staticKeys.includes(k)) {
        throw new Error(
          `Config item ${k} is static, do not use until after calling SecretAgent.init`
        );
      }
    });

    this.enableHttpsInterceptor();
    this.enableFetchInterceptor();
  }

  private async verifyAgent() {
    const settings = this.initSettings as SuiInitSettings;
    try {
      const agentObject = await this.suiClient.getObject({
        id: settings.agentId,
        options: { showContent: true },
      });
      if (!agentObject.data) {
        throw new Error('Agent not found on-chain');
      }
    } catch (error) {
      throw new Error(`Failed to verify agent: ${error}`);
    }
  }

  async callLLM(request: SuiLLMRequest): Promise<SuiLLMResponse> {
    if (!this.suiMode || !this.enclaveUrl) {
      throw new Error('Sui mode not initialized. Use init() with SuiInitSettings.');
    }

    const authHeader = await this.getSuiAuthHeader();
    const response = await fetch(`${this.enclaveUrl}/process_data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'sa-agent-auth': authHeader,
      },
      body: JSON.stringify({
        payload: {
          request_type: 'llm',
          ...request,
        },
        intent_scope: 'LLMRequest',
      }),
    });

    if (!response.ok) {
      throw new Error(`Enclave request failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.response.data;
  }

  async callProxy(request: SuiProxyRequest): Promise<SuiProxyResponse> {
    if (!this.suiMode || !this.enclaveUrl) {
      throw new Error('Sui mode not initialized. Use init() with SuiInitSettings.');
    }

    const authHeader = await this.getSuiAuthHeader();
    const response = await fetch(`${this.enclaveUrl}/process_data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'sa-agent-auth': authHeader,
      },
      body: JSON.stringify({
        payload: {
          request_type: 'proxy',
          ...request,
        },
        intent_scope: 'ProxyRequest',
      }),
    });

    if (!response.ok) {
      throw new Error(`Enclave request failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.response.data;
  }

  private async getSuiAuthHeader(): Promise<string> {
    const settings = this.initSettings as SuiInitSettings;
    const message = `${settings.projectId}//${Date.now()}`;
    const signature = await settings.signMessage(message);
    return Buffer.from(signature).toString('base64');
  }

  private enableInterceptors() {
    const singleton = this;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async function patchedFetch(...args: Parameters<typeof fetch>) {
      const [urlOrFetchOpts, fetchOptsArg] = args;
      let url: string;
      if (urlOrFetchOpts instanceof URL) {
        url = urlOrFetchOpts.href;
      } else if (urlOrFetchOpts instanceof Request) {
        url = urlOrFetchOpts.url;
      } else {
        url = urlOrFetchOpts;
      }

      if (singleton.isLLMRequest(url)) {
        const llmRequest = singleton.parseLLMRequest(url, fetchOptsArg);
        const response = await singleton.callLLM(llmRequest);
        return new Response(JSON.stringify(response), {
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return originalFetch(...args);
    };
  }

  private isLLMRequest(url: string): boolean {
    return url.includes('api.openai.com') || url.includes('generativelanguage.googleapis.com');
  }

  private parseLLMRequest(url: string, options?: RequestInit): SuiLLMRequest {
    const body = options?.body ? JSON.parse(options.body as string) : {};
    const provider = url.includes('openai.com') ? 'openai' : 'google';
    return {
      provider,
      model: body.model || 'gpt-4o-mini',
      temperature: body.temperature,
      messages: body.messages || [],
      tools: body.tools,
    };
  }

  agentAuthHeader!: string;
  private async regenerateAuthHeader() {
    // TODO: add some caching here, reuse signed header for a while
    const message = `${this.initSettings.projectId}//${+new Date()}`;
    const sig = await this.initSettings.signMessage(message);
    this.agentAuthHeader = `${message}//${sig}`;
  }

  private enableHttpsInterceptor() {
    const { get: originalHttpsGet, request: originalHttpsRequest } = https;

    (https as any)._originalHttpsRequest = originalHttpsRequest;

    const singleton = this;

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    https.request = function patchedHttpsRequest(...args: Parameters<typeof https.request>) {
      const [url, options, callback] = normalizeClientRequestArgs('https:', args);

      if (!singleton.projectMetadata) {
        throw new Error('SecretAgent project metadata not loaded properly');
      }
      if (!checkUrlInPatternList(url.href, singleton.projectMetadata.proxyUrls)) {
        // console.log(`> https req ${url} (no proxy)`);
        return originalHttpsRequest(...args);
      }

      // console.log(`> https req ${url} (proxy!)`);
      // delete url related config from options
      delete options.host;
      delete options.hostname;
      delete options.port;
      delete options.path;

      const headers = options.headers || {};
      // pass along original request URL and method as headers
      headers['sa-original-url'] = url.href;
      headers['sa-original-method'] = options.method || 'get';
      headers['sa-agent-auth'] = singleton.agentAuthHeader;

      return originalHttpsRequest(
        // call our proxy url instead
        `${SECRETAGENT_API_URL}/agent/proxy`,
        {
          ...options,
          headers,
          rejectUnauthorized: false,
          method: 'POST',
        }
      );
    };
    https.get = https.request;
  }
  private enableFetchInterceptor() {
    const singleton = this;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = function patchedFetch(...args: Parameters<typeof fetch>) {
      const [urlOrFetchOpts, fetchOptsArg] = args;
      let url: string;
      const headers: Record<string, string> = {};
      let method: string | undefined;
      let body: any;
      if (urlOrFetchOpts instanceof URL) {
        url = urlOrFetchOpts.href;
      } else if (urlOrFetchOpts instanceof Request) {
        url = urlOrFetchOpts.url;
        body = urlOrFetchOpts.body;
        Object.assign(headers, urlOrFetchOpts.headers);
      } else {
        url = urlOrFetchOpts;
      }
      if (fetchOptsArg) {
        // console.log(fetchOptsArg.headers);
        Object.assign(headers, fetchOptsArg.headers);
        method = fetchOptsArg.method;
        body = fetchOptsArg.body;
      }

      if (!singleton.projectMetadata) {
        throw new Error('SecretAgent project metadata not loaded properly');
      }
      if (!checkUrlInPatternList(url, singleton.projectMetadata.proxyUrls)) {
        // console.log(`> fetch ${url} (no proxy)`);
        return originalFetch(...args);
      }

      headers['sa-original-url'] = url;
      headers['sa-original-method'] = method || 'get';
      headers['sa-agent-auth'] = singleton.agentAuthHeader;

      // console.log('making proxy fetch req', url, headers);

      return originalFetch(`${SECRETAGENT_API_URL}/agent/proxy`, {
        headers,
        method: 'POST',
        body,

        ...(SECRETAGENT_API_URL.startsWith('https://localhost:') && {
          dispatcher: new Agent({ connect: { rejectUnauthorized: false } }),
        }),
      });
    };
  }

  getLangchainTools() {
    return [
      new DynamicTool({
        name: 'project_balance',
        description: "Get the current balance of the SecretAgent project's wallet",
        func: async () => this.tools.ProjectBalance(),
      }),
    ];
  }

  // Keep the original tools object for direct API access
  tools = {
    ProjectBalance: async (): Promise<string> => {
      if (!this.initSettings || !this.projectMetadata) {
        throw new Error('SecretAgent must be initialized with init() before using tools');
      }
      try {
        const response = await this.api.get('agent/project-balance');
        const data: { balanceInfo: { eth: number } } = await response.json();
        return `${data.balanceInfo.eth} ETH`;
      } catch (error) {
        if (error instanceof HTTPError) {
          throw new Error(`Failed to fetch project balance: ${error.message}`);
        }
        throw error;
      }
    },
  };
}

export type { SuiInitSettings, LLMRequest, LLMResponse, ProxyRequest, ProxyResponse } from './sui-types';

export default new SecretAgent();
export { SecretAgent };
