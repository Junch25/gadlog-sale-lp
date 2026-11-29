export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <p className="disclosure">
          当ページはAmazonアソシエイト・プログラムの参加者です。価格は確認時点のもので、変動する場合があります。最新の価格はAmazonの商品ページでご確認ください。
        </p>
        <a
          className="x-link"
          href="https://x.com/gadlog_jp"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.74l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
          </svg>
          @gadlog_jp
        </a>
      </div>
    </footer>
  );
}
