/** Shared dark-mode identity: approved exchange-ribbon icon and live, legible wordmark. */
export default function BrandLogo({className=""}:{className?:string}){
  return <span className={"exown-brand-logo "+className}>
    <img src="/exown-icon.png" alt="" width={42} height={42} className="exown-brand-mark" aria-hidden="true"/>
    <span className="exown-brand-wordmark">Ex<span>Own</span></span>
  </span>;
}
