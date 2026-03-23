'use client';

import { useState, useEffect } from 'react';

const registerColors: { [key: string]: { bg: string; text: string; border: string } } = {
  '文語': { bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' },
  '口語': { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' },
  '共通': { bg: '#f1f5f9', text: '#475569', border: '#e2e8f0' },
  'ビジネス': { bg: '#ede9fe', text: '#6d28d9', border: '#ddd6fe' },
  '詩的': { bg: '#fce7f3', text: '#be185d', border: '#fbcfe8' },
  '俗語': { bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' },
  '古語': { bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
};

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [word, setWord] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const analyzeWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word) return;
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word }),
      });
      const result = await res.json();
      
      if (result.synonyms && result.categories) {
        const catMap = result.categories.reduce((acc: any, cat: any, idx: number) => {
          acc[cat.label] = idx;
          return acc;
        }, {});

        const processed = result.synonyms.map((s: any) => {
          const catIdx = catMap[s.category];
          const catCount = result.categories.length;
          const sectionWidth = (2 * Math.PI) / catCount;
          const baseAngle = catIdx * sectionWidth + sectionWidth / 2;
          const angle = baseAngle + (Math.random() - 0.5) * sectionWidth * 0.5;
          // 類語の配置半径を少し絞る (15%〜75%に収めて外周ラベルと被りにくくする)
          const radius = (100 - s.score) * 0.6 + 15; 
          return { ...s, angle, radius };
        });
        setData({ ...result, synonyms: processed });
      }
    } catch (error) {
      alert('エラー');
    } finally {
      setLoading(false);
    }
  };

  const getPos = (radius: number, angle: number) => ({
    x: 50 + radius * Math.cos(angle - Math.PI / 2),
    y: 50 + radius * Math.sin(angle - Math.PI / 2),
  });

  if (!mounted) return null;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', padding: '15px md:padding: 40px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        
        <header style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ color: '#a5b4fc', fontSize: '2rem', fontWeight: 200, letterSpacing: '0.15em', margin: 0 }}>Semantic Galaxy</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.7rem' }}>言葉の多義性と距離を測る羅針盤</p>
        </header>

        <form onSubmit={analyzeWord} style={{ display: 'flex', justifyContent: 'center', marginBottom: '40px' }}>
          <div style={{ display: 'flex', width: '100%', maxWidth: '450px', backgroundColor: 'white', borderRadius: '40px', border: '2px solid #eef2ff', overflow: 'hidden', boxShadow: '0 8px 25px rgba(0,0,0,0.03)' }}>
            <input
              type="text" value={word} onChange={(e) => setWord(e.target.value)}
              placeholder="単語を入力..."
              style={{ flex: 1, padding: '14px 20px', border: 'none', outline: 'none', fontSize: '1rem' }}
            />
            <button type="submit" disabled={loading} style={{ padding: '0 25px', backgroundColor: loading ? '#f1f5f9' : '#a5b4fc', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
              {loading ? '...' : '展開'}
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', mdDirection: 'row', gap: '40px', alignItems: 'center', justifyContent: 'center' }}>
          
          {/* ギャラクシーマップ：サイズを制限 */}
          <div style={{ 
            position: 'relative', 
            width: '100%', 
            maxWidth: '550px', // ここで全体の大きさを絞りました
            aspectRatio: '1/1', 
            backgroundColor: 'white', 
            borderRadius: '50%', 
            boxShadow: '0 20px 50px rgba(165, 180, 252, 0.12)', 
            border: '1px solid #eef2ff',
            overflow: 'hidden' 
          }}>
            
            {/* 同心円 */}
            {[20, 40, 60, 80].map((r) => (
              <div key={r} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: `${r * 2}%`, height: `${r * 2}%`, border: '1px dashed #f3f4f6', borderRadius: '50%', pointerEvents: 'none' }}>
                <span style={{ position: 'absolute', top: '2px', left: '50%', transform: 'translateX(-50%)', fontSize: '7px', color: '#e2e8f0' }}>{100 - r}%</span>
              </div>
            ))}

            {/* 扇状の境界線と「円内」ラベル */}
            {data?.categories?.map((cat: any, i: number) => {
              const angle = (i * 2 * Math.PI) / data.categories.length;
              // ラベルを円の内側（半径82%付近）に配置
              const labelPos = getPos(82, (i + 0.5) * (2 * Math.PI / data.categories.length));
              return (
                <div key={i}>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', width: '100%', height: '1px', backgroundColor: '#f1f5f9', transformOrigin: 'left', transform: `rotate(${angle * (180 / Math.PI) - 90}deg)`, pointerEvents: 'none' }}></div>
                  
                  {/* カテゴリラベル：円の内側に配置 */}
                  <div style={{ 
                    position: 'absolute', 
                    left: `${labelPos.x}%`, 
                    top: `${labelPos.y}%`, 
                    transform: 'translate(-50%, -50%)', 
                    zIndex: 2,
                    pointerEvents: 'none'
                  }}>
                    <div style={{ 
                      fontSize: '9px', 
                      fontWeight: '800', 
                      color: '#a5b4fc', 
                      backgroundColor: 'rgba(255, 255, 255, 0.85)', 
                      padding: '2px 8px', 
                      borderRadius: '8px', 
                      whiteSpace: 'nowrap',
                      border: '1px solid #eef2ff'
                    }}>
                      {cat.label}
                    </div>
                  </div>
                </div>
              );
            })}

            {data && (
              <div style={{ position: 'absolute', inset: 0 }}>
                {data.synonyms?.map((s: any, i: number) => {
                  const pos = getPos(s.radius, s.angle);
                  const color = registerColors[s.register] || registerColors['共通'];
                  return (
                    <div key={i} style={{ position: 'absolute', left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)', zIndex: 5 }}>
                      <div style={{ 
                        padding: '3px 8px', 
                        backgroundColor: color.bg, 
                        color: color.text, 
                        border: `1px solid ${color.border}`, 
                        borderRadius: '12px', 
                        fontSize: '9px', 
                        fontWeight: 'bold', 
                        whiteSpace: 'nowrap',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                      }}>
                        {s.word}
                      </div>
                    </div>
                  );
                })}
                
                <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}>
                  <div style={{ padding: '12px 24px', backgroundColor: '#a5b4fc', color: 'white', borderRadius: '30px', fontSize: '15px', fontWeight: 'bold', boxShadow: '0 8px 25px rgba(165, 180, 252, 0.4)', border: '4px solid white' }}>
                    {data.word}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 解説パネル：マップの横または下に配置 */}
          <div style={{ width: '100%', maxWidth: '450px' }}>
            {data ? (
              <div style={{ padding: '25px', backgroundColor: 'white', borderRadius: '30px', border: '1px solid #eef2ff', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
                <h2 style={{ fontSize: '10px', color: '#a5b4fc', letterSpacing: '0.2em', marginBottom: '15px', fontWeight: '900' }}>MAP LEGEND</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {data.categories.map((cat: any) => (
                    <div key={cat.id} style={{ fontSize: '12px', color: '#64748b', padding: '8px 12px', backgroundColor: '#f8faff', borderRadius: '12px' }}>
                      <span style={{ fontWeight: 'bold', color: '#a5b4fc', marginRight: '8px' }}>{cat.label}</span>
                      <span style={{ color: '#94a3b8', fontSize: '11px' }}>{cat.desc}</span>
                    </div>
                  ))}
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '15px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {Object.entries(registerColors).map(([key, color]) => (
                      <span key={key} style={{ fontSize: '9px', padding: '2px 7px', borderRadius: '8px', backgroundColor: color.bg, color: color.text, border: `1px solid ${color.border}` }}>{key}</span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: '40px', border: '2px dashed #f1f5f9', borderRadius: '30px', textAlign: 'center', color: '#cbd5e1', fontSize: '13px' }}>
                単語を入力して銀河を生成してください
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
