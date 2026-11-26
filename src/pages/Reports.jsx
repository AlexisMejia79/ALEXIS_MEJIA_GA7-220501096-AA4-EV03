import { useEffect, useState } from 'react';
import { BarChart3, CircleDollarSign, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { reportService } from '../api/services';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { formatCurrency, getToday } from '../utils/format';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([reportService.daily(getToday()), reportService.products()])
      .then(([daily, products]) => {
        if (active) setReport({ daily: daily.data, products: products.data });
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  if (isLoading) return <Loader label="Calculando tus reportes…" />;
  const daily = report?.daily || {};
  const products = report?.products || [];
  const highestRevenue = Math.max(...products.map((product) => Number(product.revenue)), 1);

  return (
    <div className="module-page">
      <div className="page-heading"><div><span className="eyebrow">INFORMACIÓN PARA DECIDIR</span><h1>Reportes</h1><p>Entiende el movimiento de tu negocio y descubre qué está funcionando.</p></div><span className="today-chip"><BarChart3 size={15} /> Actualizado hoy</span></div>
      {error && <Alert type="error">{error}</Alert>}
      <section className="report-stats">
        <article className="report-stat"><span className="report-stat__icon report-stat__icon--green"><CircleDollarSign size={19} /></span><span>Ingresos de hoy</span><strong>{formatCurrency(daily.total)}</strong><small>Ventas realizadas hoy</small></article>
        <article className="report-stat"><span className="report-stat__icon report-stat__icon--blue"><ShoppingBag size={19} /></span><span>Ventas de hoy</span><strong>{daily.saleCount || 0}</strong><small>Transacciones registradas</small></article>
        <article className="report-stat"><span className="report-stat__icon report-stat__icon--purple"><TrendingUp size={19} /></span><span>Ingresos en efectivo</span><strong>{formatCurrency(daily.cashTotal)}</strong><small>Pagos recibidos en efectivo</small></article>
        <article className="report-stat"><span className="report-stat__icon report-stat__icon--orange"><CircleDollarSign size={19} /></span><span>Pagos digitales</span><strong>{formatCurrency(daily.digitalTotal)}</strong><small>Transferencias y billeteras</small></article>
      </section>
      <section className="panel report-products">
        <div className="panel__heading"><div><h2>Productos más vendidos</h2><p>Ingresos y unidades registradas en tu historial.</p></div><span className="report-products__icon"><Package size={18} /></span></div>
        {products.length ? <div className="report-product-list">{products.slice(0, 8).map((product, index) => {
          const ratio = Math.max(3, (Number(product.revenue) / highestRevenue) * 100);
          return <div className="report-product-row" key={product.productId}>
            <span className="report-product-row__rank">{String(index + 1).padStart(2, '0')}</span>
            <span className="report-product-row__name"><strong>{product.productName}</strong><small>{product.unitsSold} unidades vendidas</small></span>
            <span className="report-product-row__bar"><i style={{ width: `${ratio}%` }} /></span>
            <strong className="report-product-row__revenue">{formatCurrency(product.revenue)}</strong>
          </div>;
        })}</div> : <EmptyState title="Todavía no hay datos para mostrar" description="Cuando registres ventas, aquí verás el rendimiento de cada producto." />}
        <div className="report-footnote"><span><span className="report-footnote__dot" /> Los ingresos se basan en ventas confirmadas por el servidor.</span><span><TrendingUp size={14} /> Los márgenes solo aparecen cuando registras el costo.</span></div>
      </section>
    </div>
  );
}
