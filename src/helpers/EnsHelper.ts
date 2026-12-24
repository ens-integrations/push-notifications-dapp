// React + Web3 Essentials
import { ethers } from 'ethers';
import { createPublicClient, http } from 'viem';
import { mainnet, sepolia } from 'viem/chains';
import { normalize } from 'viem/ens';

// Internal Configs
import { appConfig } from 'config/index.js';

// Returns the checksummed address for an address or ENS name, null if it can't be resolved.
// viem resolves through the ENS Universal Resolver, ethers v5 doesn't and so isn't compatible with ENSv2.
export const resolveAddress = async (
  addressOrName: string,
  chainId: number = appConfig.coreContractChain
): Promise<string | null> => {
  if (ethers.utils.isAddress(addressOrName)) return ethers.utils.getAddress(addressOrName);

  const isMainnet = chainId === mainnet.id;
  const client = createPublicClient({
    chain: isMainnet ? mainnet : sepolia,
    transport: http(isMainnet ? appConfig.mainnetCoreRPC : appConfig.coreRPC),
  });

  try {
    return await client.getEnsAddress({ name: normalize(addressOrName) });
  } catch (err) {
    console.error('Error resolving ENS name', addressOrName, err);
    return null;
  }
};
