#!/bin/sh
# The second half of bg-suite.sh (phone direct visits, Back/Forward, rapid clicks), to resume an interrupted run.
cd "$(dirname "$0")/../.." || exit 1
export MSYS_NO_PATHCONV=1
B=http://127.0.0.1:4173
R=../fxlyf-perf-reports/l4173/bgready/final
mkdir -p $R/strips-desk $R/strips-phone
PAGES="/,/metals,/stock,/forex,/commodities,/indices,/company,/contact,/account-type,/introducing-broker,/crypto,/blog,/terms"
T=scripts/perf/bg-together.mjs
BG_MOBILE=1 node $T $B $R/direct-phone.json direct "$PAGES" 1 $R/strips-phone
node $T $B $R/back-desk.json back "/stock~/metals,/company~/contact" 2 $R/strips-desk
BG_MOBILE=1 node $T $B $R/back-phone.json back "/stock~/metals" 1
node $T $B $R/rapid-desk.json rapid "/stock~/metals~/indices,/forex~/company~/contact" 3 $R/strips-desk
BG_MOBILE=1 node $T $B $R/rapid-phone.json rapid "/stock~/metals~/indices" 1
echo SUITE-DONE
