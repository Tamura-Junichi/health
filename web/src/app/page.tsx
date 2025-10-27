"use client";
import { useEffect, useState } from "react";

type Item = { date: string; steps: number; calories: number };

export default function Home() {
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
  const [steps, setSteps] = useState(0);
  const [calories, setCalories] = useState(0);
  const [message, setMessage] = useState("");
  const [items, setItems] = useState<Item[]>([]);

  const fetchList = async () => {
    const res = await fetch(`${API_BASE}/health_data`);
    const json = await res.json();
    const arr = (json.items ?? []).slice().sort((a:any,b:any)=> new Date(b.date).getTime()-new Date(a.date).getTime());
    setItems(arr);
  };

  useEffect(() => { fetchList(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = { date: new Date().toISOString(), steps, calories };
    const res = await fetch(`${API_BASE}/save_health_data`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    setMessage(json.message ?? "saved");
    setSteps(0); setCalories(0);
    fetchList();
  };

  return (
    <main style={{ maxWidth: 640, margin: "24px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>Health App</h1>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <label>Steps:
          <input type="number" value={steps} onChange={(e)=>setSteps(Number(e.target.value))} style={{ marginLeft: 8 }}/>
        </label>
        <label>Calories:
          <input type="number" value={calories} onChange={(e)=>setCalories(Number(e.target.value))} style={{ marginLeft: 8 }}/>
        </label>
        <button type="submit" style={{ padding: "8px 12px" }}>Save</button>
      </form>

      {message && <p style={{ marginTop: 12 }}>{message}</p>}

      <h2 style={{ marginTop: 24, fontSize: 18, fontWeight: 600 }}>Saved data</h2>
      <ul style={{ marginTop: 8 }}>
        {items.map((it, i) => (
          <li key={i}>
            <code>{new Date(it.date).toLocaleString()}</code> — steps: <b>{it.steps}</b>, kcal: <b>{it.calories}</b>
          </li>
        ))}
        {items.length === 0 && <li>まだデータはありません</li>}
      </ul>
    </main>
  );
}
