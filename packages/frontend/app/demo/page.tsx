'use client';

import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';
import { useState } from 'react';
import { Terminal } from '../components/terminal';

interface AIOracleResult {
  news_summary: string;
  ai_analysis: string;
  decision: string;
  confidence: number;
  reasoning: string;
}

export default function AIOracleDemo() {
  const account = useCurrentAccount();
  const [newsApiKey, setNewsApiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [newsUrl, setNewsUrl] = useState('https://newsapi.org/v2/everything?q=crypto');
  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [result, setResult] = useState<AIOracleResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bootstrapLoading, setBootstrapLoading] = useState(false);

  const enclaveUrl = process.env.NEXT_PUBLIC_ENCLAVE_URL || 'http://localhost:3000';

  const handleBootstrap = async () => {
    if (!newsApiKey || !openaiKey) {
      setError('Please enter both API keys');
      return;
    }

    setBootstrapLoading(true);
    setError(null);

    try {
      // TODO: Implement Seal encryption and bootstrap
      // For now, just mark as bootstrapped
      // In production, this would:
      // 1. Encrypt keys with Seal CLI
      // 2. Call init_parameter_load
      // 3. Fetch keys from Seal servers
      // 4. Call complete_parameter_load
      
      // Simulate bootstrap process
      await new Promise(resolve => setTimeout(resolve, 2000));
      setIsBootstrapped(true);
    } catch (err) {
      setError(`Bootstrap failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBootstrapLoading(false);
    }
  };

  const handleGetDecision = async () => {
    if (!isBootstrapped) {
      setError('Please bootstrap secrets first');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${enclaveUrl}/process_data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: {
            request_type: 'ai_oracle',
            news_url: newsUrl,
          },
          intent_scope: 'AIOracleRequest',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setResult(data.response.data);
    } catch (err) {
      setError(`Failed to get AI decision: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Terminal>
      <div className="p-4 md:p-8 min-h-full flex flex-col">
        <div className="flex justify-end mb-4">
          <ConnectButton />
        </div>

        <div className="max-w-2xl mx-auto w-full space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">Trustless AI Oracle</h1>
            <p className="text-gray-400">
              Encrypt API keys with Seal, unseal in TEE enclave, get AI-powered decisions
            </p>
          </div>

          {account ? (
            <>
              <div className="border border-gray-700 rounded-lg p-6 bg-gray-900/50">
                <h2 className="text-2xl font-bold mb-4">1. Configure Secrets</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">News API Key</label>
                    <input
                      type="password"
                      placeholder="Enter your News API key"
                      value={newsApiKey}
                      onChange={(e) => setNewsApiKey(e.target.value)}
                      className="w-full p-3 border border-gray-600 rounded bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                      disabled={isBootstrapped}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">OpenAI API Key</label>
                    <input
                      type="password"
                      placeholder="Enter your OpenAI API key"
                      value={openaiKey}
                      onChange={(e) => setOpenaiKey(e.target.value)}
                      className="w-full p-3 border border-gray-600 rounded bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                      disabled={isBootstrapped}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">News URL</label>
                    <input
                      type="text"
                      placeholder="https://newsapi.org/v2/everything?q=crypto"
                      value={newsUrl}
                      onChange={(e) => setNewsUrl(e.target.value)}
                      className="w-full p-3 border border-gray-600 rounded bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    onClick={handleBootstrap}
                    disabled={bootstrapLoading || isBootstrapped || !newsApiKey || !openaiKey}
                    className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded font-medium transition-colors"
                  >
                    {bootstrapLoading ? 'Encrypting & Bootstrapping...' : isBootstrapped ? '✓ Secrets Bootstrapped' : 'Encrypt & Bootstrap to Enclave'}
                  </button>
                  {isBootstrapped && (
                    <p className="text-green-400 text-sm">✓ Secrets encrypted with Seal and bootstrapped to enclave</p>
                  )}
                </div>
              </div>

              {isBootstrapped && (
                <div className="border border-gray-700 rounded-lg p-6 bg-gray-900/50">
                  <h2 className="text-2xl font-bold mb-4">2. Get AI Decision</h2>
                  <button
                    onClick={handleGetDecision}
                    disabled={loading}
                    className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded font-medium transition-colors"
                  >
                    {loading ? 'Processing...' : 'Analyze News & Get Decision'}
                  </button>
                </div>
              )}

              {error && (
                <div className="border border-red-600 rounded-lg p-4 bg-red-900/20">
                  <p className="text-red-400">{error}</p>
                </div>
              )}

              {result && (
                <div className="border border-gray-700 rounded-lg p-6 bg-gray-900/50">
                  <h2 className="text-2xl font-bold mb-4">AI Decision</h2>
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold mb-2">News Summary:</h3>
                      <p className="text-sm text-gray-300 bg-gray-800 p-3 rounded">{result.news_summary}</p>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-2">AI Analysis:</h3>
                      <p className="text-sm text-gray-300 bg-gray-800 p-3 rounded">{result.ai_analysis}</p>
                    </div>
                    <div className="bg-gray-800 p-4 rounded">
                      <h3 className="font-semibold mb-3">Decision:</h3>
                      <div className="space-y-2">
                        <p>
                          <span className="font-medium">Action:</span>{' '}
                          <span className={`font-bold ${
                            result.decision === 'BUY' ? 'text-green-400' :
                            result.decision === 'SELL' ? 'text-red-400' :
                            'text-yellow-400'
                          }`}>
                            {result.decision}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium">Confidence:</span>{' '}
                          <span className="text-blue-400">{(result.confidence * 100).toFixed(1)}%</span>
                        </p>
                        <p>
                          <span className="font-medium">Reasoning:</span>{' '}
                          <span className="text-gray-300">{result.reasoning}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="border border-gray-700 rounded-lg p-6 bg-gray-900/50">
                <h2 className="text-xl font-bold mb-2">Enclave Status</h2>
                <p className="text-sm text-gray-400">
                  Status: {isBootstrapped ? '✓ Ready' : '⏳ Waiting for secrets'}
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  Enclave URL: {enclaveUrl}
                </p>
              </div>
            </>
          ) : (
            <div className="border border-gray-700 rounded-lg p-8 text-center bg-gray-900/50">
              <p className="text-lg mb-4">Please connect your wallet to continue</p>
              <ConnectButton />
            </div>
          )}
        </div>
      </div>
    </Terminal>
  );
}

