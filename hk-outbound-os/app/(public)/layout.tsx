/**
 * Layout für öffentliche Empfänger-Seiten (Process X-Ray, Mini-Demo).
 * Bewusst ohne interne Navigation — der Empfänger sieht nur seine Analyse.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="public-wrap">
      <div className="public-brand">
        <span className="brand-mark">HK</span>
        <span>HK Growth · Prozessanalyse</span>
      </div>
      {children}
    </div>
  );
}
