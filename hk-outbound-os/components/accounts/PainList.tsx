import { painById } from "@/lib/pain-engine/catalog";
import type { PainHypothesis } from "@/lib/types";

/**
 * Darstellung der Top-3-Pain-Hypothesen. Bewusst immer mit Evidenz und
 * Quelle — das UI erzwingt die Regel „keine Vermutung ohne Beleg“ visuell.
 */
export function PainList({ pains }: { pains: PainHypothesis[] }) {
  if (pains.length === 0) {
    return <div className="empty">Keine Pain-Hypothesen mit ausreichender Evidenz.</div>;
  }
  return (
    <div>
      {pains
        .sort((a, b) => a.rank - b.rank)
        .map((p) => {
          const cat = painById(p.catalogId);
          return (
            <div className="pain" key={p.id}>
              <div className="pain-head">
                <div>
                  <span className="pain-ordinal">{String(cat.ordinal).padStart(2, "0")}</span>
                  <span className="pain-label">{cat.label}</span>
                </div>
                <span className="pain-conf">{p.confidence}% confidence</span>
              </div>
              <div className="meter conf" style={{ marginTop: 8 }}>
                <span style={{ width: `${p.confidence}%` }} />
              </div>
              <p className="pain-hypothesis">
                <span className="faint">Hypothese:</span> {p.hypothesis}
              </p>
              <p className="pain-evidence">
                <span className="faint">Evidenz:</span> {p.evidence}
              </p>
              <p className="pain-source">Quelle: {p.source.ref}</p>
            </div>
          );
        })}
    </div>
  );
}
