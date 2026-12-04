#!/bin/sh
# Full background-readiness test matrix for the 4173 site (see bg-together.mjs). Output: $R/*.json, strips in $R/strips-*
cd "$(dirname "$0")/../.." || exit 1
export MSYS_NO_PATHCONV=1
B=http://127.0.0.1:4173
R=${R:-../fxlyf-perf-reports/l4173/bgready/final3}
mkdir -p $R/strips-desk $R/strips-phone
CHAIN="/stock~/metals,/metals~/indices,/indices~/commodities,/commodities~/forex,/forex~/company,/company~/contact,/contact~/account-type,/account-type~/introducing-broker,/introducing-broker~/,/~/stock,/stock~/blog"
PAGES="/,/metals,/stock,/forex,/commodities,/indices,/company,/contact,/account-type,/introducing-broker,/crypto,/blog,/terms"
T=scripts/perf/bg-together.mjs
node $T $B $R/nav-desk.json nav "$CHAIN" 3 $R/strips-desk
NAV_NOHOVER=1 node $T $B $R/nav-desk-nohover.json nav "$CHAIN" 1
BG_DPR=1.25 node $T $B $R/nav-desk-125.json nav "/stock~/metals,/metals~/indices,/forex~/company" 2
BG_SLOW=1 node $T $B $R/nav-desk-slow.json nav "/stock~/metals,/forex~/company" 2
NAV_NOHOVER=1 BG_SLOW=1 node $T $B $R/nav-desk-slow-nohover.json nav "/stock~/metals,/forex~/company" 2
BG_MOBILE=1 node $T $B $R/nav-phone.json nav "$CHAIN" 1 $R/strips-phone
node $T $B $R/direct-desk.json direct "$PAGES" 1 $R/strips-desk
BG_MOBILE=1 node $T $B $R/direct-phone.json direct "$PAGES" 1 $R/strips-phone
node $T $B $R/back-desk.json back "/stock~/metals,/company~/contact" 2 $R/strips-desk
BG_MOBILE=1 node $T $B $R/back-phone.json back "/stock~/metals" 1
node $T $B $R/rapid-desk.json rapid "/stock~/metals~/indices,/forex~/company~/contact" 3 $R/strips-desk
BG_MOBILE=1 node $T $B $R/rapid-phone.json rapid "/stock~/metals~/indices" 1
echo SUITE-DONE
