// React + Web3 Essentials
import { ethers } from 'ethers';
import { BaseError, ContractFunctionRevertedError, createPublicClient, custom, http } from 'viem';
import { mainnet, sepolia } from 'viem/chains';
import { normalize } from 'viem/ens';

// Internal Configs
import { appConfig } from 'config/index.js';

// Universal Resolver errors which mean that the name has no address, all others mean that the lookup failed.
const NO_ADDRESS_ERRORS = ['ResolverNotFound', 'ResolverNotContract', 'UnsupportedResolverProfile'];

// Returns the checksummed address for an address or ENS name, null if the name is invalid or has no address.
// Throws if the lookup itself fails, for example when the RPC is down.
// Uses the given provider if it is connected to chainId, the RPC from the app config otherwise.
// viem resolves through the ENS Universal Resolver, ethers v5 doesn't and so isn't compatible with ENSv2.
export const resolveAddress = async (
  addressOrName: string,
  provider?: ethers.providers.JsonRpcProvider,
  chainId: number = appConfig.coreContractChain
): Promise<string | null> => {
  if (ethers.utils.isAddress(addressOrName)) return ethers.utils.getAddress(addressOrName);

  let name: string;
  try {
    name = normalize(addressOrName);
  } catch (err) {
    return null;
  }

  const isMainnet = chainId === mainnet.id;
  const onChain = !!provider && (await provider.getNetwork()).chainId === chainId;
  const client = createPublicClient({
    chain: isMainnet ? mainnet : sepolia,
    transport: onChain
      ? custom({ request: ({ method, params }) => provider.send(method, params) }, { retryCount: 0 })
      : http(isMainnet ? appConfig.mainnetCoreRPC : appConfig.coreRPC),
  });

  try {
    return await client.getEnsAddress({ name, strict: true });
  } catch (err) {
    const revert = err instanceof BaseError && err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError && NO_ADDRESS_ERRORS.includes(revert.data?.errorName ?? '')) {
      return null;
    }
    throw err;
  }
};
