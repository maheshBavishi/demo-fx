// The 29 routes of the captured FXLYF site (source of truth: the capture itself).
export const ROUTES = [
 "/",
 "/account-type",
 "/blog",
 "/company",
 "/contact",
 "/forex",
 "/metals",
 "/indices",
 "/commodities",
 "/stock",
 "/crypto",
 "/introducing-broker",
 "/privacy-policy",
 "/risk-disclosure",
 "/restricted-countries",
 "/kyc-policy",
 "/client-agreement",
 "/privacy",
 "/kyc",
 "/restricted",
 "/terms",
 "/blog/algorithmic-execution-api-webhooks-retail-traders",
 "/blog/gold-silver-central-bank-accumulation-trends",
 "/blog/institutional-trading-strategies-volatile-forex-markets",
 "/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs",
 "/blog/mastering-candlestick-confirmation-order-flow",
 "/blog/mt5-vs-ctrader-choosing-trading-terminal",
 "/blog/risk-management-position-sizing-drawdown-control",
 "/blog/understanding-multi-asset-liquidity-zero-pip-spreads"
];

// The three legal pages that exist under two addresses -> canonical address (the one the site links to).
export const CANONICAL = { "/kyc": "/kyc-policy", "/privacy": "/privacy-policy", "/restricted": "/restricted-countries" };
