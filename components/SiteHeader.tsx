import { CURRENT_SALE } from "@/lib/products";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap">
        <div className="header-top">
          <div className="logo" aria-label="GADGET LOG.">
            GADGET LOG<span className="dot">.</span>
          </div>
          <nav className="header-nav" aria-label="開催中のセール">
            <a className="nav-sale" href="#current-sale">
              <span className="nav-sale-label">開催中のセール</span>
              <span className="nav-sale-name">{CURRENT_SALE.name}</span>
              <span className="nav-sale-period">{CURRENT_SALE.period}</span>
            </a>
          </nav>
        </div>
        <div className="header-lead">
          <h1>セールまとめ</h1>
          <p className="lead">
            GADGETLOGが確認したガジェットのセール情報をまとめるページ
          </p>
        </div>
      </div>
    </header>
  );
}
