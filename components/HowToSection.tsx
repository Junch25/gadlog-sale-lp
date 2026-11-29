export function HowToSection() {
  return (
    <section id="howto" aria-labelledby="howto-heading">
      <div className="wrap">
        <span className="section-label">How to choose</span>
        <h2 id="howto-heading">選び方</h2>
        <ol className="principles">
          <li>
            <span className="num" aria-hidden="true">
              01
            </span>
            <p>
              値引き率は入口で、最後は「使う場面が浮かぶか」で判断する
            </p>
          </li>
          <li>
            <span className="num" aria-hidden="true">
              02
            </span>
            <p>安くても今の不便を解消しないものは買わない</p>
          </li>
          <li>
            <span className="num" aria-hidden="true">
              03
            </span>
            <p>自問は「通常時でもこの値段で買うか」</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
