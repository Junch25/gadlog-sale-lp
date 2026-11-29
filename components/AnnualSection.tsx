const ANNUAL = [
  { name: "初売りセール", when: "1月ごろ" },
  { name: "新生活セール", when: "3月ごろ" },
  { name: "プライムデー", when: "7月ごろ" },
  { name: "プライム感謝祭", when: "10月ごろ" },
  { name: "ブラックフライデー", when: "11月" },
  { name: "スマイルセール", when: "不定期" },
] as const;

export function AnnualSection() {
  return (
    <section id="annual" aria-labelledby="annual-heading">
      <div className="wrap">
        <span className="section-label">Year round</span>
        <h2 id="annual-heading">年間の主なセール</h2>
        <p className="annual-intro">
          例年の目安（将来の具体的な日付は記載しません）
        </p>
        <ul className="annual-list">
          {ANNUAL.map((item) => (
            <li key={item.name}>
              <span>{item.name}</span>
              <span className="when">{item.when}</span>
            </li>
          ))}
        </ul>
        <p className="annual-note">
          各セールが始まったら、このページにまとめを追加していきます。
        </p>
      </div>
    </section>
  );
}
