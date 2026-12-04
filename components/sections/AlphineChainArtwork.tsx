import { ALPHINE_CHAIN_ARTWORK } from '@/lib/artwork/alphine-chain-card';

export default function AlphineChainArtwork() {
  return <div className="fx-chain-card" data-chain-static="" dangerouslySetInnerHTML={{ __html: ALPHINE_CHAIN_ARTWORK }} />;
}
