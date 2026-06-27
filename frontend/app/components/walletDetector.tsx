'use client';

import { useEffect, useState } from 'react';

interface WalletDetectionResult {
  wallets: string[];
  error?: string;
}

const WalletDetector = () => {
  const [wallets, setWallets] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const detectWallets = (): string[] => {
    const detectedWallets: string[] = [];

    if (typeof window !== 'undefined') {
      // MetaMask detection
      if (window.ethereum?.isMetaMask) {
        detectedWallets.push('MetaMask');
      }
      // Trust Wallet detection
      if (window.ethereum?.isTrust) {
        detectedWallets.push('Trust Wallet');
      }
      // Phantom detection (Solana wallet)
      if (window.solana?.isPhantom) {
        detectedWallets.push('Phantom');
      }
      // WalletConnect detection
      if (window.ethereum?.isWalletConnect) {
        detectedWallets.push('WalletConnect');
      }
    }

    return detectedWallets;
  };

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        const detected = detectWallets();
        setWallets(detected);

        const response = await fetch('/api/extension/detection', {
          method: 'GET',
        });
        const data: WalletDetectionResult = await response.json();

        if (data.error) {
          setError(data.error);
        }
      } catch (err) {
        setError('Failed to detect wallets');
      }
    };

    fetchWallets();
  }, []);

  return (
    <div>
      <h2>Wallets:</h2>
      {error ? (
        <p>Error: {error}</p>
      ) : wallets.length > 0 ? (
        <ul>
          {wallets.map((wallet) => (
            <li key={wallet}>{wallet}</li>
          ))}
        </ul>
      ) : (
        <p>No wallets detected.</p>
      )}
    </div>
  );
};

export default WalletDetector;