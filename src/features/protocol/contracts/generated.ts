/**
 * Minimal contract surfaces copied verbatim from the reviewed protocol artifacts.
 * Keep the provenance hashes in sync whenever an ABI is intentionally refreshed.
 */
export const frozenAbiSource = Object.freeze({
  repository: 'DailyRapFacts-LLC/limelight',
  commit: '1626a8685cdfc6fec0680be501050fd6bc78c095',
  artifactDirectory: 'protocol/abi/limelight-v1',
  artistBondingCurveSha256:
    'ff6be189eeddd4c761a1b88a6fe99b0490afe3eeb2804c9bac40f50246441a7d',
  artistTokenSha256:
    'f6300599ccec6d91f78750417611a644fa255e303f5c8907396c219877966baa',
  lmltTokenSha256:
    'a1929781d96f9b8a24b1cdb82e821a3820279c15d1f7716a2b4a0d7b44d77f85',
  artistMarketFactorySha256:
    '42de3458b8d8d60ab00f2a41eb0e9c6b929daf50c6529b9dd069170ff886cf48',
  linearCliffVestingVaultSha256:
    '1ac33f128b50ac41ec74c02ef529f00744c26b49ab260e2d269281c65fbb63c8',
  limelightGovernorSha256:
    'f456bb7056e8ee5eb87648085ab4f28eaa5ceb4b007d9f6de9c11b1789c42bcf',
  artistRegistrySha256:
    '645a2e14758d90e6a729b5cd0f6ff44b6eeacca0b0c4f2b1a6e77bd930552556',
});

const uint256Output = [
  { name: '', type: 'uint256', internalType: 'uint256' },
] as const;

export const erc20ReadWriteAbi = [
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address', internalType: 'address' },
      { name: 'spender', type: 'address', internalType: 'address' },
    ],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address', internalType: 'address' },
      { name: 'value', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [{ name: 'account', type: 'address', internalType: 'address' }],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'decimals',
    inputs: [],
    outputs: [{ name: '', type: 'uint8', internalType: 'uint8' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'name',
    inputs: [],
    outputs: [{ name: '', type: 'string', internalType: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'symbol',
    inputs: [],
    outputs: [{ name: '', type: 'string', internalType: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'Approval',
    inputs: [
      {
        name: 'owner',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'spender',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'value',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
] as const;

export const artistBondingCurveAbi = [
  {
    type: 'function',
    name: 'factory',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'buyExactIn',
    inputs: [
      { name: 'grossLmltIn', type: 'uint256', internalType: 'uint256' },
      {
        name: 'minimumArtistTokensOut',
        type: 'uint256',
        internalType: 'uint256',
      },
      { name: 'recipient', type: 'address', internalType: 'address' },
      { name: 'deadline', type: 'uint48', internalType: 'uint48' },
    ],
    outputs: [
      { name: 'artistTokensOut', type: 'uint256', internalType: 'uint256' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'sellExactIn',
    inputs: [
      { name: 'artistTokensIn', type: 'uint256', internalType: 'uint256' },
      { name: 'minimumLmltOut', type: 'uint256', internalType: 'uint256' },
      { name: 'recipient', type: 'address', internalType: 'address' },
      { name: 'deadline', type: 'uint48', internalType: 'uint48' },
    ],
    outputs: [{ name: 'netLmltOut', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'quoteBuyExactIn',
    inputs: [{ name: 'grossLmltIn', type: 'uint256', internalType: 'uint256' }],
    outputs: [
      { name: 'artistTokensOut', type: 'uint256', internalType: 'uint256' },
      { name: 'feeAmount', type: 'uint256', internalType: 'uint256' },
      { name: 'grossUsed', type: 'uint256', internalType: 'uint256' },
      { name: 'refund', type: 'uint256', internalType: 'uint256' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'quoteSellExactIn',
    inputs: [
      { name: 'artistTokensIn', type: 'uint256', internalType: 'uint256' },
    ],
    outputs: [
      { name: 'netLmltOut', type: 'uint256', internalType: 'uint256' },
      { name: 'feeAmount', type: 'uint256', internalType: 'uint256' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'marketStatus',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'uint8',
        internalType: 'enum MarketTypes.MarketStatus',
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'progressBps',
    inputs: [],
    outputs: [{ name: '', type: 'uint16', internalType: 'uint16' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'spotPriceX96',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'isGraduatable',
    inputs: [],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'config',
    inputs: [],
    outputs: [
      {
        name: '',
        type: 'tuple',
        internalType: 'struct MarketTypes.CurveConfig',
        components: [
          { name: 'artistId', type: 'bytes32', internalType: 'bytes32' },
          { name: 'authority', type: 'address', internalType: 'address' },
          { name: 'lmlt', type: 'address', internalType: 'address' },
          { name: 'artistToken', type: 'address', internalType: 'address' },
          { name: 'artistRegistry', type: 'address', internalType: 'address' },
          { name: 'launchBatch', type: 'address', internalType: 'address' },
          { name: 'feeVault', type: 'address', internalType: 'address' },
          {
            name: 'liquidityMigrator',
            type: 'address',
            internalType: 'address',
          },
          { name: 'virtualLmlt', type: 'uint128', internalType: 'uint128' },
          { name: 'virtualArtist', type: 'uint128', internalType: 'uint128' },
          { name: 'saleInventory', type: 'uint128', internalType: 'uint128' },
          {
            name: 'liquidityInventory',
            type: 'uint128',
            internalType: 'uint128',
          },
          { name: 'totalFeeBps', type: 'uint16', internalType: 'uint16' },
          {
            name: 'minimumMarketAge',
            type: 'uint48',
            internalType: 'uint48',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'reserves',
    inputs: [],
    outputs: [
      {
        name: 'r',
        type: 'tuple',
        internalType: 'struct MarketTypes.CurveReserves',
        components: [
          { name: 'realLmlt', type: 'uint128', internalType: 'uint128' },
          { name: 'saleInventory', type: 'uint128', internalType: 'uint128' },
          {
            name: 'cumulativeVolumeLmlt',
            type: 'uint256',
            internalType: 'uint256',
          },
          { name: 'launchedAt', type: 'uint48', internalType: 'uint48' },
          { name: 'graduatedAt', type: 'uint48', internalType: 'uint48' },
          { name: 'pausedUntil', type: 'uint48', internalType: 'uint48' },
          {
            name: 'status',
            type: 'uint8',
            internalType: 'enum MarketTypes.MarketStatus',
          },
        ],
      },
    ],
    stateMutability: 'view',
  },
  { type: 'error', name: 'DeadlineExpired', inputs: [] },
  { type: 'error', name: 'SlippageExceeded', inputs: [] },
  { type: 'error', name: 'InvalidState', inputs: [] },
  { type: 'error', name: 'ArtistNotVerified', inputs: [] },
  { type: 'error', name: 'ZeroAmount', inputs: [] },
  {
    type: 'event',
    name: 'ArtistTrade',
    inputs: [
      {
        name: 'artistId',
        type: 'bytes32',
        indexed: true,
        internalType: 'bytes32',
      },
      {
        name: 'trader',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      {
        name: 'recipient',
        type: 'address',
        indexed: true,
        internalType: 'address',
      },
      { name: 'isBuy', type: 'bool', indexed: false, internalType: 'bool' },
      {
        name: 'artistTokenAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'lmltAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'feeAmount',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
      {
        name: 'spotPriceX96',
        type: 'uint256',
        indexed: false,
        internalType: 'uint256',
      },
    ],
    anonymous: false,
  },
] as const;

export const artistMarketFactoryAbi = [
  {
    type: 'function',
    name: 'isOfficialMarket',
    inputs: [
      { name: 'bondingCurve', type: 'address', internalType: 'address' },
    ],
    outputs: [{ name: '', type: 'bool', internalType: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'lmlt',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'registry',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
] as const;

export const linearCliffVestingVaultAbi = [
  {
    type: 'function',
    name: 'beneficiary',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'token',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'contract IERC20' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'releasable',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'schedule',
    inputs: [],
    outputs: [
      { name: 'allocation', type: 'uint128', internalType: 'uint128' },
      { name: 'releasedAmount', type: 'uint128', internalType: 'uint128' },
      { name: 'startTime', type: 'uint48', internalType: 'uint48' },
      { name: 'cliffTime', type: 'uint48', internalType: 'uint48' },
      { name: 'endTime', type: 'uint48', internalType: 'uint48' },
      { name: 'isRevocable', type: 'bool', internalType: 'bool' },
      { name: 'isRevoked', type: 'bool', internalType: 'bool' },
    ],
    stateMutability: 'view',
  },
] as const;

export const limelightGovernorReadAbi = [
  {
    type: 'function',
    name: 'name',
    inputs: [],
    outputs: [{ name: '', type: 'string', internalType: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'proposalThreshold',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'quorumNumerator',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'votingDelay',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'votingPeriod',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'token',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'contract IERC5805' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'timelock',
    inputs: [],
    outputs: [{ name: '', type: 'address', internalType: 'address' }],
    stateMutability: 'view',
  },
] as const;

/**
 * Intended v1.1 Genesis surface. This is deliberately not exported as a deployed ABI:
 * no reviewed Genesis manifest/address/bytecode binding exists yet, so callers must not
 * construct transactions from it.
 */
export const intendedGenesisInterface = [
  {
    type: 'function',
    name: 'quoteBuyExactIn',
    inputs: [{ name: 'grossUsdcIn', type: 'uint256' }],
    outputs: [
      { name: 'lmltOut', type: 'uint256' },
      { name: 'grossUsed', type: 'uint256' },
      { name: 'netToReserve', type: 'uint256' },
      { name: 'baseFee', type: 'uint256' },
      { name: 'bootstrapSurcharge', type: 'uint256' },
      { name: 'refund', type: 'uint256' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'buyExactIn',
    inputs: [
      { name: 'grossUsdcIn', type: 'uint256' },
      { name: 'minimumLmltOut', type: 'uint256' },
      { name: 'recipient', type: 'address' },
      { name: 'deadline', type: 'uint48' },
    ],
    outputs: [
      { name: 'lmltOut', type: 'uint256' },
      { name: 'grossUsed', type: 'uint256' },
      { name: 'totalFee', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'quoteSellExactIn',
    inputs: [{ name: 'lmltIn', type: 'uint256' }],
    outputs: [
      { name: 'netUsdcOut', type: 'uint256' },
      { name: 'baseFee', type: 'uint256' },
      { name: 'grossUsdcOut', type: 'uint256' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'sellExactIn',
    inputs: [
      { name: 'lmltIn', type: 'uint256' },
      { name: 'minUsdcOut', type: 'uint256' },
      { name: 'recipient', type: 'address' },
      { name: 'deadline', type: 'uint48' },
    ],
    outputs: [
      { name: 'usdcOut', type: 'uint256' },
      { name: 'fee', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'spotPriceUsdcPerLmltX18',
    inputs: [],
    outputs: uint256Output,
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'progressBps',
    inputs: [],
    outputs: [{ name: '', type: 'uint16' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'isActive',
    inputs: [],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'isUnwindOnly',
    inputs: [],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
  },
] as const;

export const intendedGenesisSource = Object.freeze({
  status: 'intended-interface-only',
  source:
    'protocol/contracts/genesis/LMLTGenesisCurve.sol at 1626a8685cdfc6fec0680be501050fd6bc78c095',
  deployedManifest: null,
  transactionsEnabled: false,
});
