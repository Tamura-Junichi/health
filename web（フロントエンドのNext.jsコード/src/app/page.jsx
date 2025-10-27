"use client";
import { useEffect, useMemo, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function Home() {
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";

  // 入力
  const [steps, setSteps] = useState(0);
  const [calories, setCalories] = useState(0); // 自動計算で更新
  const [kcalPerStep, setKcalPerStep] = useState(0.04); // 1歩あたりkcal（編集可能）
  const [saving, setSaving] = useState(false);

  // フィードバック
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // リスト
  const [items, setItems] = useState([]);

  // 自動計算：Steps or 係数が変わったらCalories更新（整数に丸め）
  useEffect(() => {
    const calc = Math.max(0, Math.round(Number(steps) * Number(kcalPerStep)));
    setCalories(calc);
  }, [steps, kcalPerStep]);

  const isValid = Number(steps) > 0 && Number(calories) > 0;

  const fetchList = async () => {
    try {
      const res = await fetch(`${API_BASE}/health_data`);
      const json = await res.json();
      const arr = (json.items ?? [])
        .slice()
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      setItems(arr);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { fetchList(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(""); setError("");
    if (!isValid || saving) return;

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/save_health_data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: new Date().toISOString(), steps, calories }),
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      setMessage(json.message ?? "Data saved successfully");
      setSteps(0);
      // calories は useEffect で自動的に0に戻る
      await fetchList();
    } catch (err) {
      console.error(err);
      setError("保存に失敗しました。API が動いているか確認してください。");
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 2500);
    }
  };

  // ---------- 今日の合計 ----------
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = keyOf(new Date());
  const todayItems = items.filter((it) => keyOf(new Date(it.date)) === todayKey);
  const todaySteps = todayItems.reduce((s, it) => s + Number(it.steps || 0), 0);
  const todayCalories = todayItems.reduce((s, it) => s + Number(it.calories || 0), 0);

  const fmt = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}/${pad(d.getMonth()+1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // ---------- グラフ用データ（直近7日） ----------
  const lastNDays = (n) => {
    const arr = [];
    const base = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      arr.push(d);
    }
    return arr;
  };

  const chartData = useMemo(() => {
    const days = lastNDays(7);
    const labels = days.map((d) => `${d.getMonth() + 1}/${d.getDate()}`);

    // 日付キーごとに合計
    const sumByKey = items.reduce((acc, it) => {
      const k = keyOf(new Date(it.date));
      if (!acc[k]) acc[k] = { steps: 0, calories: 0 };
      acc[k].steps += Number(it.steps || 0);
      acc[k].calories += Number(it.calories || 0);
      return acc;
    }, {});

    const stepsData = days.map((d) => (sumByKey[keyOf(d)]?.steps ?? 0));
    const calData = days.map((d) => (sumByKey[keyOf(d)]?.calories ?? 0));

    return {
      labels,
      datasets: [
        { label: "Steps", data: stepsData, borderWidth: 2, tension: 0.2 },
        { label: "Calories", data: calData, borderWidth: 2, tension: 0.2 },
      ],
    };
  }, [items]);

  const chartOptions = {
    responsive: true,
    interaction: { mode: "index", intersect: false },
    plugins: { legend: { position: "top" } },
    scales: {
      y: { beginAtZero: true },
    },
  };

  return (
    <div style={{ maxWidth: 880, margin: "24px auto", padding: 16 }}>
      {/* ヘッダー & 今日の合計 */}
      <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:16, padding:16, marginBottom:12 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap: 12 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>🏥 Health App</h1>
          <div style={{ fontSize: 12, color: "#666" }}>
            1歩あたりkcal：
            <input
              type="number"
              step="0.001"
              min="0.01"
              value={kcalPerStep}
              onChange={(e)=> setKcalPerStep(Number(e.target.value))}
              style={{ width: 90, marginLeft: 6, padding: "4px 8px" }}
              title="推奨: 0.03〜0.06 kcal/歩"
            />
          </div>
        </div>
        <div style={{ display:"flex", gap:12, marginTop:12 }}>
          <div style={{ flex:1, background:"#eef2ff", border:"1px solid #e5e7eb", borderRadius:12, padding:12, textAlign:"center" }}>
            <div>Steps（今日）</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{todaySteps.toLocaleString()}</div>
          </div>
          <div style={{ flex:1, background:"#fef3c7", border:"1px solid #e5e7eb", borderRadius:12, padding:12, textAlign:"center" }}>
            <div>Calories（今日）</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{todayCalories.toLocaleString()} kcal</div>
          </div>
        </div>
      </div>

      {/* 入力カード */}
      <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:16, padding:16, marginBottom:12 }}>
        <form onSubmit={handleSubmit} style={{ display:"grid", gridTemplateColumns:"1fr 1fr auto", gap: 12 }}>
          <label style={{ display:"grid", gap:6 }}>
            <span style={{ fontSize:14, color:"#6b7280" }}>Steps</span>
            <input
              type="number" min={1}
              value={steps}
              onChange={(e)=> setSteps(Number(e.target.value))}
              placeholder="例: 5000"
              style={{ padding:"10px 12px", border:"1px solid #d1d5db", borderRadius:10, fontSize:16 }}
            />
          </label>

          <label style={{ display:"grid", gap:6 }}>
            <span style={{ fontSize:14, color:"#6b7280" }}>Calories（自動計算）</span>
            <input
              type="number"
              value={calories}
              readOnly
              style={{ padding:"10px 12px", border:"1px solid #d1d5db", borderRadius:10, fontSize:16, background:"#f3f4f6" }}
              title="Steps と係数から自動計算されます"
            />
          </label>

          <button
            type="submit"
            disabled={!isValid || saving}
            style={{
              alignSelf:"end",
              padding:"10px 14px",
              borderRadius:10,
              border:0,
              fontWeight:700,
              background:"#2563eb",
              color:"#fff",
              opacity: (!isValid || saving) ? 0.6 : 1,
              cursor: (!isValid || saving) ? "not-allowed" : "pointer"
            }}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </form>

        {error && <div style={{ color:"#dc2626", marginTop:10 }}>{error}</div>}
        {message && <div style={{ color:"#065f46", marginTop:10 }}>{message}</div>}
      </div>

      {/* グラフ */}
      <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:16, padding:16, marginBottom:12 }}>
        <div style={{ fontSize:18, fontWeight:700, marginBottom:8 }}>直近7日の推移</div>
        <Line data={chartData} options={chartOptions} />
      </div>

      {/* 一覧 */}
      <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:16, padding:16 }}>
        <div style={{ fontSize:18, fontWeight:700, marginBottom:8 }}>Saved data</div>
        <ul style={{ margin:0, padding:0, listStyle:"none" }}>
          {items.map((it, idx)=>(
            <li key={idx} style={{ padding:"10px 12px", border:"1px solid #e5e7eb", borderRadius:10, marginBottom:8, background:"#fff", display:"flex", gap:8, alignItems:"center" }}>
              <code style={{ minWidth:180 }}>{fmt(it.date)}</code>
              <span>steps: <b>{it.steps}</b></span>
              <span style={{ marginLeft:8 }}>kcal: <b>{it.calories}</b></span>
            </li>
          ))}
          {items.length===0 && <li>まだデータはありません</li>}
        </ul>
      </div>
    </div>
  );
}
