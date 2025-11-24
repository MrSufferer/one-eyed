'use client';

import { useState } from 'react';
import { useEncryptWithSeal } from '@/lib/hooks/use-seal';
import { X } from 'lucide-react';
import { toast } from 'sonner';

interface SealKeyEncryptionProps {
  projectId: string;
  onEncrypted: (keyId: string, encryptedObject: string) => void;
  onClose: () => void;
}

export function SealKeyEncryption({ projectId, onEncrypted, onClose }: SealKeyEncryptionProps) {
  const [keyValue, setKeyValue] = useState('');
  const [keyId, setKeyId] = useState('');
  const encrypt = useEncryptWithSeal();

  const handleEncrypt = async () => {
    if (!keyId || !keyValue) {
      toast.error('Please provide both key ID and key value');
      return;
    }

    try {
      const keyHex = Buffer.from(keyValue).toString('hex');
      const result = await encrypt.mutateAsync({
        secrets: [keyHex],
        ids: [keyId],
      });

      if (result.encryptedObjects && result.encryptedObjects.length > 0) {
        onEncrypted(keyId, result.encryptedObjects[0]);
        toast.success('Key encrypted successfully');
        setKeyValue('');
        setKeyId('');
        onClose();
      } else {
        toast.error('Encryption failed');
      }
    } catch (error) {
      console.error('Error encrypting key:', error);
      toast.error('Failed to encrypt key');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
      <div className="bg-white dark:bg-gray-800 rounded-sm p-6 w-[500px]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold dark:text-green-400">Encrypt Key with Seal</h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-green-400" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleEncrypt();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-green-400 mb-1">
              Key ID (e.g., llm_key, proxy_key_1)
            </label>
            <input
              type="text"
              required
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              className="w-full p-2 border border-gray-300 dark:border-green-400 rounded bg-transparent"
              placeholder="llm_key"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-green-400 mb-1">
              API Key Value
            </label>
            <input
              type="password"
              required
              value={keyValue}
              onChange={(e) => setKeyValue(e.target.value)}
              className="w-full p-2 border border-gray-300 dark:border-green-400 rounded bg-transparent font-mono"
              placeholder="Enter your API key"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-green-400 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={encrypt.isPending}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {encrypt.isPending ? 'Encrypting...' : 'Encrypt with Seal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

