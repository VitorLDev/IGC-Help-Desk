import { useEffect, useMemo, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Card, CardContent, CardHeader, CardTitle, Alert, Loading } from '../components/ui';
import { reportApi, slaApi } from '../services/api';
import type { ExecutiveDashboardMetrics, SlaDashboardMetrics } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatDuration(minutes: number) {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  return `${(minutes / 60).toFixed(1)} h`;
}

export function ExecutiveDashboard() {
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return isoDate(date);
  });
  const [to, setTo] = useState(isoDate(new Date()));
  const [metrics, setMetrics] = useState<ExecutiveDashboardMetrics | null>(null);
  const [sla, setSla] = useState<SlaDashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      reportApi.executive({ from, to }),
      slaApi.dashboard({ from, to }),
    ])
      .then(([reportResponse, slaResponse]) => {
        if (!active) return;
        setMetrics(reportResponse.data);
        setSla(slaResponse.data);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.data?.error || 'Não foi possível carregar o dashboard executivo');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [from, to]);

  const monthlyChart = useMemo(() => ({
    labels: metrics?.ticketsByMonth.map(item => item.month) || [],
    datasets: [{
      label: 'Chamados abertos',
      data: metrics?.ticketsByMonth.map(item => item.total) || [],
      borderColor: '#4f46e5',
      backgroundColor: 'rgba(79, 70, 229, 0.15)',
      fill: true,
      tension: 0.3,
    }],
  }), [metrics]);

  const categoryChart = useMemo(() => ({
    labels: metrics?.topCategories.map(item => item.name) || [],
    datasets: [{
      label: 'Chamados',
      data: metrics?.topCategories.map(item => item.count) || [],
      backgroundColor: '#0ea5e9',
    }],
  }), [metrics]);

  const satisfactionChart = useMemo(() => ({
    labels: metrics?.satisfactionTrend.map(item => item.month) || [],
    datasets: [{
      label: 'Satisfação média (1 a 5)',
      data: metrics?.satisfactionTrend.map(item => item.averageRating) || [],
      borderColor: '#16a34a',
      backgroundColor: 'rgba(22, 163, 74, 0.15)',
      fill: true,
      tension: 0.3,
    }],
  }), [metrics]);

  if (loading && !metrics) return <Loading text="Carregando indicadores executivos..." />;

  const cards = [
    { label: 'Chamados abertos', value: metrics?.openTickets ?? 0 },
    { label: 'Fechados no período', value: metrics?.closedTickets ?? 0 },
    { label: 'Backlog atual', value: metrics?.backlog ?? 0 },
    { label: 'MTTA', value: formatDuration(metrics?.mttaMinutes ?? 0) },
    { label: 'MTTR', value: formatDuration(metrics?.mttrMinutes ?? 0) },
    { label: 'SLA cumprido', value: `${((metrics?.slaCompliance ?? 0) * 100).toFixed(1)}%` },
    { label: 'SLAs violados', value: metrics?.slaBreaches ?? 0 },
    { label: 'Satisfação média', value: `${(metrics?.satisfactionAverage ?? 0).toFixed(1)} / 5` },
    { label: 'NPS médio', value: `${(metrics?.npsAverage ?? 0).toFixed(1)} / 10` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard Executivo</h1>
          <p className="text-gray-500 dark:text-gray-400">Indicadores de atendimento e SLA</p>
        </div>
        <div className="flex gap-3">
          <label className="text-sm text-gray-600 dark:text-gray-300">
            De
            <input type="date" value={from} max={to} onChange={event => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-dark-600 dark:bg-dark-800 dark:text-white" />
          </label>
          <label className="text-sm text-gray-600 dark:text-gray-300">
            Até
            <input type="date" value={to} min={from} max={isoDate(new Date())} onChange={event => setTo(event.target.value)} className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-dark-600 dark:bg-dark-800 dark:text-white" />
          </label>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(card => (
          <Card key={card.label}>
            <CardContent>
              <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Chamados por mês</CardTitle></CardHeader>
          <CardContent>
            <Line data={monthlyChart} options={{ responsive: true, maintainAspectRatio: false }} height={280} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Principais categorias</CardTitle></CardHeader>
          <CardContent>
            <Bar data={categoryChart} options={{ responsive: true, maintainAspectRatio: false, indexAxis: 'y' }} height={280} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Tendência de satisfação</CardTitle></CardHeader>
          <CardContent>
            <Line data={satisfactionChart} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 5 } } }} height={240} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Satisfação por técnico</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              {metrics?.satisfactionByTechnician.map(item => (
                <li key={item.name} className="flex justify-between gap-3">
                  <span>{item.name} <span className="text-gray-500">({item.responses})</span></span>
                  <strong>{item.averageRating.toFixed(1)} / 5</strong>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Satisfação por departamento</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              {metrics?.satisfactionByDepartment.map(item => (
                <li key={item.name} className="flex justify-between gap-3">
                  <span>{item.name} <span className="text-gray-500">({item.responses})</span></span>
                  <strong>{item.averageRating.toFixed(1)} / 5</strong>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Resumo de SLA</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
            <p>Instâncias ativas: <strong>{sla?.activeInstances ?? 0}</strong></p>
            <p>Violações de resposta: <strong>{sla?.responseBreaches ?? 0}</strong></p>
            <p>Violações de resolução: <strong>{sla?.resolutionBreaches ?? 0}</strong></p>
            <p>Próximos do vencimento: <strong>{sla?.dueSoon ?? 0}</strong></p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Principais departamentos</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              {metrics?.topDepartments.map(item => <li key={item.name} className="flex justify-between"><span>{item.name}</span><strong>{item.count}</strong></li>)}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Principais solicitantes</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              {metrics?.topRequesters.map(item => <li key={item.name} className="flex justify-between"><span>{item.name}</span><strong>{item.count}</strong></li>)}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
