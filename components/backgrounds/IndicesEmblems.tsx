/* eslint-disable @next/next/no-img-element -- original registered transparent layers */
export default function IndicesEmblems() {
  return <span className="fx-idx-art fx-idx-original" role="img" aria-label="Globe with an index chart and three benchmark cards">
    <span className="fx-idx-glow" />
    <picture style={{ display: 'contents' }}>
      <source type="image/avif" media="(max-width: 540px)" srcSet="/fx-bg/indices/indices-globe-1x.avif" />
      <source type="image/avif" srcSet="/fx-bg/indices/indices-globe.avif" />
      <img className="fx-idx-art__layer fx-idx-art__globe" src="/fx-bg/indices/indices-globe.webp" alt="" decoding="sync" fetchPriority="high" />
    </picture>
    <span className="fx-idx-art__arrow" />
    <span className="fx-idx-art__energy"><span className="fx-idx-art__track"><span className="fx-idx-art__spark" /></span></span>
    {[[33.7,11.9,0],[33.7,31.7,1.9],[33.7,54.2,3.4],[11.8,51.2,.9],[13.8,67.8,4.6],[33.2,83,2.7]].map(([x,y,d]) =>
      <span key={y} className="fx-idx-art__node" style={{left:x+'%',top:y+'%',animationDelay:d+'s'}} />)}
    <span className="fx-idx-orbit"><span className="fx-idx-orbit__ring" /><span className="fx-idx-orbit__plane"><span className="fx-idx-orbit__spin"><span className="fx-idx-orbit__sat" /></span></span></span>
    {[1,2,3].map(i=><span className={'fx-idx-art__card fx-idx-art__card--'+i} key={i}>
      <picture style={{ display: 'contents' }}>
        <source type="image/avif" media="(max-width: 540px)" srcSet={`/fx-bg/indices/indices-card-${i}-1x.avif`} />
        <source type="image/avif" srcSet={`/fx-bg/indices/indices-card-${i}.avif`} />
        <img className="fx-idx-art__layer" src={`/fx-bg/indices/indices-card-${i}.webp`} alt="" decoding="sync" fetchPriority="high" />
      </picture><span className="fx-idx-art__live" />
    </span>)}
  </span>;
}
