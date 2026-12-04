# FXLYF — Route inventory

All **29** captured routes are preserved in the reconstruction (generated from `scripts/routes.mjs` + `app/**/page.tsx`, 2026-11-21). 26 are canonical; 3 legal aliases point to their main page. Every route is covered by the e2e route test at 7 widths (1920, 1440, 1024, 768, 430, 390, 360) and by the visual comparison at 1440 and 390 px — results in `FXLYF-TEST-RESULTS.md` and `FXLYF-DESIGN-PARITY.md`.

| # | Route | Page file | Title | Canonical | Sections | Page CTAs |
|---|---|---|---|---|---|---|
| 1 | `/` | `app/page.tsx` | Fxlyf - Next-Gen Algorithmic Trading Ecosystem | `/` | 8 | 2 |
| 2 | `/account-type` | `app/account-type/page.tsx` | Account Types | Fxlyf - Standard, Plus & Pro Institutional Trading | `/account-type` | 1 | 5 |
| 3 | `/blog` | `app/blog/page.tsx` | Fxlyf Insights — Market Analysis, Forex Guides & Trading Strategies | `/blog` | 4 | 2 |
| 4 | `/company` | `app/company/page.tsx` | Company - Your Dream, Executed with Prime Precision | Fxlyf | `/company` | 6 | 5 |
| 5 | `/contact` | `app/contact/page.tsx` | Contact Us | Talk to Someone Who Trades Too | Fxlyf | `/contact` | 3 | 2 |
| 6 | `/forex` | `app/forex/page.tsx` | Fxlyf - Next-Gen Algorithmic Trading Ecosystem | `/forex` | 8 | 8 |
| 7 | `/metals` | `app/metals/page.tsx` | Trade Precious Metals | Gold & Silver Bullion Trading | Fxlyf | `/metals` | 1 | 8 |
| 8 | `/indices` | `app/indices/page.tsx` | Trade Global Indices | S&P 500, NASDAQ, DAX 40 | Fxlyf | `/indices` | 1 | 8 |
| 9 | `/commodities` | `app/commodities/page.tsx` | Trade Global Commodities | Brent, Crude Oil, Natural Gas | Fxlyf | `/commodities` | 1 | 8 |
| 10 | `/stock` | `app/stock/page.tsx` | Trade Global Stock CFDs | Apple, Nvidia, Tesla, Microsoft | Fxlyf | `/stock` | 1 | 8 |
| 11 | `/crypto` | `app/crypto/page.tsx` | Trade Leading Cryptocurrencies | Bitcoin, Ethereum 24/7 | Fxlyf | `/crypto` | 1 | 8 |
| 12 | `/introducing-broker` | `app/introducing-broker/page.tsx` | Introducing Broker Programme | Earn Up to 80% Rebate | Fxlyf | `/introducing-broker` | 6 | 3 |
| 13 | `/privacy-policy` | `app/privacy-policy/page.tsx` | Privacy Policy | Data Protection & GDPR Standards | Fxlyf | `/privacy-policy` | 2 | 2 |
| 14 | `/risk-disclosure` | `app/risk-disclosure/page.tsx` | Risk Disclosure | Margin FX & CFD Trading Warning | Fxlyf | `/risk-disclosure` | 2 | 2 |
| 15 | `/restricted-countries` | `app/restricted-countries/page.tsx` | Restricted Countries & Jurisdictions | Fxlyf Compliance | `/restricted-countries` | 2 | 2 |
| 16 | `/kyc-policy` | `app/kyc-policy/page.tsx` | AML & KYC Policy | Anti-Money Laundering Compliance | Fxlyf | `/kyc-policy` | 2 | 2 |
| 17 | `/client-agreement` | `app/client-agreement/page.tsx` | Client Agreement | Terms & Conditions | Fxlyf | `/client-agreement` | 2 | 2 |
| 18 | `/privacy` | `app/privacy/page.tsx` | Privacy Policy | Data Protection & GDPR Standards | Fxlyf | `/privacy-policy` (alias) | 2 | 2 |
| 19 | `/kyc` | `app/kyc/page.tsx` | AML & KYC Policy | Anti-Money Laundering Compliance | Fxlyf | `/kyc-policy` (alias) | 2 | 2 |
| 20 | `/restricted` | `app/restricted/page.tsx` | Restricted Countries & Jurisdictions | Fxlyf Compliance | `/restricted-countries` (alias) | 2 | 2 |
| 21 | `/terms` | `app/terms/page.tsx` | Terms of Service | User Agreement & Legal Framework | Fxlyf | `/terms` | 1 | 0 |
| 22 | `/blog/algorithmic-execution-api-webhooks-retail-traders` | `app/blog/algorithmic-execution-api-webhooks-retail-traders/page.tsx` | Algorithmic Execution & API Webhooks for Modern Retail Traders | Fxlyf Insights | `/blog/algorithmic-execution-api-webhooks-retail-traders` | 4 | 2 |
| 23 | `/blog/gold-silver-central-bank-accumulation-trends` | `app/blog/gold-silver-central-bank-accumulation-trends/page.tsx` | Gold & Silver Dynamics: Navigating Central Bank Gold Accumulation | Fxlyf Insights | `/blog/gold-silver-central-bank-accumulation-trends` | 4 | 2 |
| 24 | `/blog/institutional-trading-strategies-volatile-forex-markets` | `app/blog/institutional-trading-strategies-volatile-forex-markets/page.tsx` | Institutional Trading Strategies for Volatile Forex Markets | Fxlyf Insights | `/blog/institutional-trading-strategies-volatile-forex-markets` | 4 | 2 |
| 25 | `/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs` | `app/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs/page.tsx` | Macroeconomic Catalysts: How NFP & CPI Reshape Currency Pairs | Fxlyf Insights | `/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs` | 4 | 2 |
| 26 | `/blog/mastering-candlestick-confirmation-order-flow` | `app/blog/mastering-candlestick-confirmation-order-flow/page.tsx` | Mastering Candlestick Confirmation and Order Flow Imbalance | Fxlyf Insights | `/blog/mastering-candlestick-confirmation-order-flow` | 4 | 2 |
| 27 | `/blog/mt5-vs-ctrader-choosing-trading-terminal` | `app/blog/mt5-vs-ctrader-choosing-trading-terminal/page.tsx` | Next-Gen MT5 vs cTrader: Choosing the Right Trading Terminal | Fxlyf Insights | `/blog/mt5-vs-ctrader-choosing-trading-terminal` | 4 | 2 |
| 28 | `/blog/risk-management-position-sizing-drawdown-control` | `app/blog/risk-management-position-sizing-drawdown-control/page.tsx` | Risk Management 101: Position Sizing and Drawdown Control | Fxlyf Insights | `/blog/risk-management-position-sizing-drawdown-control` | 4 | 2 |
| 29 | `/blog/understanding-multi-asset-liquidity-zero-pip-spreads` | `app/blog/understanding-multi-asset-liquidity-zero-pip-spreads/page.tsx` | Understanding Multi-Asset Liquidity: Why 0.0 Pip Spreads Matter | Fxlyf Insights | `/blog/understanding-multi-asset-liquidity-zero-pip-spreads` | 4 | 2 |

Plus on every page: header ("Open Live Account" CTA, desktop + mobile menu, Markets dropdown), footer (newsletter, contact details, social icons, legal links). Also `app/not-found.tsx` (HTTP 404), `/robots.txt`, `/sitemap.xml`, `POST /api/contact`, `POST /api/newsletter`.
