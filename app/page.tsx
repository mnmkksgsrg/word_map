'use client';

import { useState, useEffect, FormEvent } from 'react';

const REGISTER_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  '文語': { bg: '#ffffff', text: '#334155', border: '#475569' },
  '口語': { bg: '#ffffff', text: '#475569', border: '#cbd5e1' },
  '共通': { bg: '#ffffff', text: '#1e293b', border: '#94a3b8' },
  'ビジネス': { bg: '#f8fafc', text: '#0f172a', border: '#1e293b' },
  '詩的': { bg: '#ffffff', text: '#64748b', border: '#e2e8f0' },
  '俗語': { bg: '#ffffff', text: '#991b1b', border: '#f87171' },
  '古語': { bg: '#fdfbf7', text: '#451a03', border: '#b45309' },
};

const getPos = (radius: number, angle: number) => ({
  x: 50 + radius * Math.cos(angle - Math.PI / 2),
  y: 50 + radius * Math.sin(angle - Math.PI / 2),
});

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [word, setWord] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => { setMounted(true); }, []);

  const performAnalysis = async (targetWord: string) => {
    if (!targetWord || loading) return;
    setWord(targetWord);
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: targetWord }),
      });
      const result = await res.json();
      
      if (result.synonyms && result.categories) {
        const catCount = result.categories.length;
        const sectionWidth = (2 * Math.PI) / catCount;
        let processedSynonyms: any[] = [];

        result.categories.forEach((cat: any, catIdx: number) => {
          const catSyns = result.synonyms
            .filter((s: any) => s.category === cat.label)
            .sort((a: any, b: any) => b.score - a.score);

          let currentRadiusGroup: any[] = [];
          let lastScore = -1;

          catSyns.forEach((s: any, idx: number) => {
            if (lastScore !== -1 && Math.abs(lastScore - s.score) <= 5) {
              currentRadiusGroup.push(s);
            } else {
              flushGroup(currentRadiusGroup, processedSynonyms, catIdx, sectionWidth);
              currentRadiusGroup = [s];
            }
            lastScore = s.score;
            if (idx === catSyns.length - 1) flushGroup(currentRadiusGroup, processedSynonyms, catIdx, sectionWidth);
          });
        });
        setData({ ...result, synonyms: processedSynonyms });
      }
    } catch (error) {
      console.error("Analysis Error:", error);
      alert('解析中にエラーが発生しました。');
    } finally {
      setLoading(false);
    }
  };

  function flushGroup(group: any[], targetArr: any[], catIdx: number, sectionWidth: number) {
    if (group.length === 0) return;
    
    // 基本となる半径（代替可能性）
    const avgScore = group[0].score;
    const baseRadius = (100 - avgScore) * 0.55 + 12;

    group.forEach((item, i) => {
      const baseAngle = catIdx * sectionWidth;
      // 扇の幅を広く使う（80%程度を利用）
      const margin = sectionWidth * 0.1;
      const availableWidth = sectionWidth - (margin * 2);
      
      // 半径に微小なゆらぎを加えて「縦の重なり」を回避
      const radiusJitter = (Math.random() - 0.5) * 4; 
      const radius = baseRadius + radiusJitter;

      // 角度を完全にランダムにして「横の重なり」を回避
      const angle = baseAngle + margin + (Math.random() * availableWidth);
      
      targetArr.push({ ...item, radius, angle });
    });
  }

  if (!mounted) return null;

  return (
    <div style={styles.container}>
      <div style={styles.contentWrapper}>
        <header style={styles.header}>
          <h1 style={styles.title}>類義語分布分析</h1>
          <p style={styles.subtitle}>代替可能性および文脈的近接度の構造化マッピング</p>
        </header>

        <form onSubmit={(e) => { e.preventDefault(); performAnalysis(word); }} style={styles.form}>
          <div style={styles.searchBar}>
            <input
              type="text" value={word} onChange={(e) => setWord(e.target.value)}
              placeholder="検索語..."
              style={styles.input}
            />
            <button type="submit" disabled={loading} style={styles.button(loading)}>
              {loading ? '...' : '分析'}
            </button>
          </div>
        </form>

        <div style={styles.mainLayout}>
          <div style={styles.mapContainer}>
            {/* 目盛り */}
            {[20, 40, 60, 80].map((r, i) => (
              <div key={r} style={styles.orbit(r)}>
                <span style={styles.orbitLabel}>{100 - r}%</span>
              </div>
            ))}

            {/* カテゴリラベル（円の内側・衝突回避） */}
            {data?.categories?.map((cat: any, i: number) => {
              const angle = (i * 2 * Math.PI) / data.categories.length;
              const labelPos = getPos(82, (i + 0.5) * (2 * Math.PI / data.categories.length));
              return (
                <div key={i}>
                  <div style={styles.sectorLine(angle)} />
                  <div style={styles.categoryLabelWrapper(labelPos)}>
                    <div style={styles.categoryLabel}>{cat.label}</div>
                  </div>
                </div>
              );
            })}

            {/* 類義語プロット */}
            {data && (
              <div style={styles.plotArea}>
                {data.synonyms?.map((s: any, i: number) => {
                  const pos = getPos(s.radius, s.angle);
                  const color = REGISTER_COLORS[s.register] || REGISTER_COLORS['共通'];
                  const isHovered = hoveredIdx === i;
                  
                  return (
                    <div 
                      key={`${data.word}-${s.word}-${i}`} 
                      style={styles.synonymWrapper(pos, isHovered)}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={(e) => {
                        e.stopPropagation(); // イベント伝播を止めてエラー回避
                        performAnalysis(s.word);
                      }}
                    >
                      <div style={styles.synonymChip(color, isHovered)}>
                        {s.word}
                        {isHovered && <span style={styles.tooltip}>一致度:{s.score}%</span>}
                      </div>
                    </div>
                  );
                })}
                <div style={styles.centerWordWrapper}>
                  <div style={styles.centerWord}>{data.word}</div>
                </div>
              </div>
            )}
          </div>

          {/* 凡例パネル */}
          <div style={styles.legendContainer}>
            {data ? (
              <div style={styles.legendCard}>
                <h2 style={styles.legendTitle}>【分析項目】</h2>
                <div style={styles.legendList}>
                  {data.categories.map((cat: any) => (
                    <div key={cat.id} style={styles.legendItem}>
                      <div style={styles.legendLabel}>{cat.label}</div>
                      <div style={styles.legendDesc}>{cat.desc}</div>
                    </div>
                  ))}
                  <div style={styles.registerBadgeContainer}>
                    {Object.entries(REGISTER_COLORS).map(([key, color]) => (
                      <span key={key} style={styles.registerBadge(color)}>{key}</span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div style={styles.emptyLegend}>単語を入力してください</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: any = {
  container: { minHeight: '100vh', backgroundColor: '#ffffff', padding: '30px 20px', fontFamily: '"Hiragino Mincho ProN", serif' },
  contentWrapper: { maxWidth: '1000px', margin: '0 auto' },
  header: { borderBottom: '1px solid #1a1a1a', marginBottom: '25px', paddingBottom: '8px' },
  title: { color: '#1a1a1a', fontSize: '1.4rem', fontWeight: 'bold', margin: 0 },
  subtitle: { color: '#999', fontSize: '0.7rem', marginTop: '4px', fontFamily: 'sans-serif' },
  form: { marginBottom: '30px' },
  searchBar: { display: 'flex', border: '1px solid #333', maxWidth: '350px', borderRadius: '4px' },
  input: { flex: 1, padding: '8px 12px', border: 'none', outline: 'none', fontSize: '1rem', fontFamily: 'sans-serif' },
  button: (loading: boolean) => ({ padding: '0 20px', backgroundColor: loading ? '#eee' : '#1a1a1a', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.9rem' }),
  mainLayout: { display: 'flex', flexDirection: 'column', mdDirection: 'row', gap: '30px', alignItems: 'flex-start' },
  mapContainer: { position: 'relative', width: '100%', maxWidth: '400px', aspectRatio: '1/1', backgroundColor: '#fff', border: '1px solid #f1f5f9', margin: '0 auto', overflow: 'hidden' },
  orbit: (r: number) => ({ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: `${r * 2}%`, height: `${r * 2}%`, border: '1px solid #f9fafb', borderRadius: '50%', pointerEvents: 'none' }),
  orbitLabel: { position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%)', fontSize: '7px', color: '#e2e8f0', fontFamily: 'sans-serif' },
  sectorLine: (angle: number) => ({ position: 'absolute', top: '50%', left: '50%', width: '100%', height: '1px', backgroundColor: '#f9fafb', transformOrigin: 'left', transform: `rotate(${angle * (180 / Math.PI) - 90}deg)`, pointerEvents: 'none' }),
  categoryLabelWrapper: (pos: any) => ({ position: 'absolute', left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)', zIndex: 2, pointerEvents: 'none' }),
  categoryLabel: { fontSize: '9px', fontWeight: 'bold', color: '#1a1a1a', border: '1px solid #f1f5f9', backgroundColor: 'rgba(255,255,255,0.95)', padding: '1px 5px', borderRadius: '4px' },
  plotArea: { position: 'absolute', inset: 0 },
  synonymWrapper: (pos: any, isHovered: boolean) => ({ 
    position: 'absolute', left: `${pos.x}%`, top: `${pos.y}%`, 
    transform: 'translate(-50%, -50%)', 
    zIndex: isHovered ? 100 : 10,
    cursor: 'pointer',
    userSelect: 'none'
  }),
  synonymChip: (color: any, isHovered: boolean) => ({ 
    padding: '2px 6px', backgroundColor: '#fff', color: color.text, 
    border: `1px solid ${isHovered ? color.text : color.border}`, 
    borderRadius: '4px', fontSize: '10px', whiteSpace: 'nowrap', fontFamily: 'sans-serif', 
    boxShadow: isHovered ? '0 4px 12px rgba(0,0,0,0.1)' : '0 1px 2px rgba(0,0,0,0.02)',
    transition: 'all 0.1s ease', position: 'relative'
  }),
  tooltip: {
    position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%) translateY(-4px)',
    backgroundColor: '#333', color: '#fff', fontSize: '8px', padding: '2px 5px', borderRadius: '3px', whiteSpace: 'nowrap'
  },
  centerWordWrapper: { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', zIndex: 5 },
  centerWord: { padding: '8px 18px', backgroundColor: '#1a1a1a', color: 'white', fontSize: '0.9rem', fontWeight: 'bold', border: '1px solid #fff', borderRadius: '4px' },
  legendContainer: { width: '100%', maxWidth: '450px' },
  legendCard: { padding: '20px', border: '1px solid #f1f5f9', borderRadius: '4px' },
  legendTitle: { fontSize: '0.8rem', color: '#1a1a1a', marginBottom: '12px', fontWeight: 'bold' },
  legendList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  legendItem: { fontSize: '0.75rem', paddingBottom: '6px', borderBottom: '1px dotted #eee' },
  legendLabel: { fontWeight: 'bold', color: '#336699', marginBottom: '2px' },
  legendDesc: { color: '#888', lineHeight: '1.4' },
  registerBadgeContainer: { marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '5px' },
  registerBadge: (color: any) => ({ fontSize: '8px', padding: '1px 4px', border: `1px solid ${color.border}`, color: color.text, fontFamily: 'sans-serif', borderRadius: '3px' }),
  emptyLegend: { padding: '40px', border: '1px dashed #eee', textAlign: 'center', color: '#ccc', fontSize: '0.8rem' },
};
