/* eslint-disable @next/next/no-img-element -- use the original responsive stage artwork */
import { stageSources } from '@/lib/fx-bg/stage-sources';

export default function StagePicture({ prefix }: { prefix: string }) {
  return <picture className="fx-stage-picture">
    {stageSources(prefix).map(source => <source key={source.srcSet} {...source} />)}
    <img src={prefix + '-1920.webp'} alt="" decoding="sync" fetchPriority="high" />
  </picture>;
}
