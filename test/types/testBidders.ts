/**
 * Typed bidder params used by the type tests in this directory.
 *
 * Upstream's type tests lean on adapters that declare `BidderParams` (adapex, adf and appnexus). This fork
 * ships none of those adapters with typed params, so the same declarations are mirrored here, scoped to the
 * type tests only.
 */
import type { Currency } from '../../src/types/common.d.ts';

interface AdapexBidParams {
  seat: string;
  bidFloor?: number;
  bidFloorCur?: Currency;
}

interface AdfCommonParams {
  priceType?: 'gross' | 'net';
}

interface AdfMidParams extends AdfCommonParams {
  mid: string | number;
  inv?: never;
  mname?: never;
}

interface AdfInvParams extends AdfCommonParams {
  mid?: never;
  inv: number;
  mname: string;
}

interface AppnexusBidderParams {
  placementId?: number | string;
}

declare module '../../src/adUnits.ts' {
  interface BidderParams {
    adapex: AdapexBidParams;
    adf: AdfMidParams | AdfInvParams;
    appnexus: AppnexusBidderParams;
    appnexusAst: AppnexusBidderParams;
  }
}
