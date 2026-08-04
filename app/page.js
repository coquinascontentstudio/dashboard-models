"use client";

import { useEffect, useState } from "react";

function formatNumber(n) {
  if (n === undefined || n === null) return "—";
  return new Intl.NumberFormat("es-ES").format(n);
}

function formatTime(ts) {
  if (!ts) return "sin datos todavía";
  const d = new Date(ts);
  return d.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ModelCard({ id, data }) {
  if (!data) {
    return (
      <div className={`card ${id}`}>
        <div className="card-head">
          <h2>Cargando…</h2>
        </div>
        <p className="empty">Todavía no hay datos guardados para este modelo.</p>
      </div>
    );
  }

  const { name, summary } = data;

  return (
    <div className={`card ${id}`}>
      <div className="card-head">
        <h2>{name}</h2>
        <span className="dot" />
      </div>

      <div className="headline">
        <div className="label">Views totales</div>
        <div className="value mono">{formatNumber(summary.total.views)}</div>
      </div>

      <div className="breakdown">
        <div className="stat-box">
          <div className="label">Hoy</div>
          <div className="value mono">{formatNumber(summary.today.views)}</div>
        </div>
        <div className="stat-box">
          <div className="label">Semana</div>
          <div className="value mono">{formatNumber(summary.week.views)}</div>
        </div>
        <div className="stat-box">
          <div className="label">Mes</div>
          <div className="value mono">{formatNumber(summary.month.views)}</div>
        </div>
      </div>

      <div className="sub-stats">
        <span>
          Likes totales: <b className="mono">{formatNumber(summary.total.likes)}</b>
        </span>
        <span>Actualizado: {formatTime(summary.lastUpdated)}</span>
      </div>
    </div>
  );
}

export default function Page() {
  const [stats, setStats] = useState(null);

  async function load() {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      const json = await res.json();
      setStats(json);
    } catch (e) {
      // silencioso: en la próxima actualización se reintenta
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000); // refresca cada 60s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="wrap">
      <div className="top">
        <h1>Dashboard IA Models</h1>
        <div className="status">
          <span className="pulse-dot" />
          Datos en vivo · se actualiza cada minuto
        </div>
      </div>

      <div className="grid">
        <ModelCard id="amara" data={stats && stats.amara} />
        <ModelCard id="chloe" data={stats && stats.chloe} />
      </div>

      <p className="footer-note">
        Los totales se recalculan cada hora a partir de Instagram y Facebook.
      </p>
    </div>
  );
}
