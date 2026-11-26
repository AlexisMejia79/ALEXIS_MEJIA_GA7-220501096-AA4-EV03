import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, CircleDollarSign, Clock3, PackageCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { productService, reportService, saleService, settingsService } from '../api/services';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import { formatCurrency, formatDate, getToday, getTodayLabel } from '../utils/format';

function StatCard({ label, value, caption, icon: Icon, tone }) {
  return (
    <article className="stat-card">
      <div className="stat-card__top"><span>{label}</span><span className={`stat-card__icon stat-card__icon--${tone}`}><Icon size={19} /></span></div>
      <strong className="stat-card__value">{value}</strong>
      <span className="stat-card__caption">{caption}</span>
    </article>
  );
}

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      productService.list(),
      reportService.daily(getToday()),
      saleService.list(),
      settingsService.get()
    ]).then(([products, daily, sales, settings]) => {
      if (!active) return;
      const threshold = Number(settings.data.lowStockThreshold ?? 5);
      setDashboard({
        products: products.data,
        daily: daily.data,
        sales: sales.data,
        threshold
      });
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, []);

  if (isLoading) return <Loader label="Cargando el resumen de tu negocio…" />;
  const products = dashboard?.products || [];
  const daily = dashboard?.daily || {};
  const lowStock = products.filter((product) => Number(product.stock) <= dashboard?.threshold);
  const recentSales = (dashboard?.sales || []).slice(0, 5);

  return (
    <div className="dashboard-page">
      <div className="page-heading page-heading--dashboard">
        <div><span className="eyebrow">RESUMEN DE TU NEGOCIO</span><h1>¡Hola! <span className="heading-emoji">✦</span></h1><p>Esto es lo que está pasando hoy en tu negocio.</p></div>
        <div className="today-chip"><Clock3 size={15} /><span>{getTodayLabel()}</span></div>
      </div>
      {error && <Alert type="error">{error}</Alert>}

      <section className="stats-grid" aria-label="Indicadores del negocio">
        <StatCard label="Ventas de hoy" value={daily.saleCount ?? 0} caption="transacciones registradas" icon={ShoppingBag} tone="green" />
        <StatCard label="Ingresos de hoy" value={formatCurrency(daily.total)} caption="total vendido hoy" icon={CircleDollarSign} tone="blue" />
        <StatCard label="Productos activos" value={products.filter((product) => product.active !== false && product.active !== 0).length} caption="en tu inventario" icon={Boxes} tone="purple" />
        <StatCard label="Stock por reponer" value={lowStock.length} caption="productos en nivel bajo" icon={PackageCheck} tone="orange" />
      </section>

      <div className="dashboard-grid">
        <section className="panel sales-overview">
          <div className="panel__heading">
            <div><h2>Ventas de hoy</h2><p>Un vistazo a tus ingresos del día</p></div>
            <span className="live-tag"><span /> ACTUALIZADO</span>
          </div>
          <div className="revenue-card">
            <div><span>Ingresos totales</span><strong>{formatCurrency(daily.total)}</strong></div>
            <div className="revenue-card__trend"><ArrowUpRight size={16} /> Hoy</div>
            <div className="revenue-card__bar"><span style={{ width: daily.total > 0 ? `${Math.max(14, Math.min(100, (Number(daily.cashTotal) / Number(daily.total)) * 100))}%` : '4%' }} /></div>
            <div className="revenue-card__legend"><span><i className="legend-dot legend-dot--green" />Efectivo <strong>{formatCurrency(daily.cashTotal)}</strong></span><span><i className="legend-dot legend-dot--light" />Digital <strong>{formatCurrency(daily.digitalTotal)}</strong></span></div>
          </div>
          <div className="overview-footer"><span><ShoppingBag size={16} /> {daily.saleCount || 0} ventas registradas</span><Link to="/ventas">Ver ventas <ArrowRight size={15} /></Link></div>
        </section>

        <section className="panel inventory-panel">
          <div className="panel__heading">
            <div><h2>Atención al inventario</h2><p>Productos con pocas unidades</p></div>
            <span className="warning-icon"><ArrowDownRight size={17} /></span>
          </div>
          {lowStock.length ? (
            <div className="low-stock-list">
              {lowStock.slice(0, 4).map((product) => (
                <div className="low-stock-item" key={product.id}>
                  <span className="product-placeholder product-placeholder--small"><Boxes size={16} /></span>
                  <span className="low-stock-item__name"><strong>{product.name}</strong><small>{formatCurrency(product.price)} por {product.unit || 'unidad'}</small></span>
                  <span className="stock-pill">{product.stock} {product.unit || 'und.'}</span>
                </div>
              ))}
            </div>
          ) : <div className="inventory-ok"><span>✓</span><strong>¡Todo en orden!</strong><p>No tienes productos con stock bajo.</p></div>}
          <Link className="panel-link" to="/productos">Ir al inventario <ArrowRight size={15} /></Link>
        </section>

        <section className="panel recent-panel">
          <div className="panel__heading">
            <div><h2>Actividad reciente</h2><p>Las últimas ventas de tu negocio</p></div>
            <Link className="text-link" to="/ventas">Ver todas <ArrowRight size={15} /></Link>
          </div>
          {recentSales.length ? (
            <div className="table-scroll"><table className="data-table">
              <thead><tr><th>VENTA</th><th>FECHA</th><th>MÉTODO DE PAGO</th><th className="align-right">TOTAL</th></tr></thead>
              <tbody>{recentSales.map((sale) => (
                <tr key={sale.id}><td><span className="sale-reference">#V-{String(sale.id).padStart(4, '0')}</span></td><td>{formatDate(sale.createdAt)}</td><td><span className="payment-tag">{sale.paymentMethod}</span></td><td className="align-right table-amount">{formatCurrency(sale.total)}</td></tr>
              ))}</tbody>
            </table></div>
          ) : <div className="table-empty"><Sparkles size={18} /><span>Las ventas que registres aparecerán aquí.</span></div>}
        </section>
      </div>

      <section className="quick-actions">
        <div><span className="quick-actions__icon"><Sparkles size={17} /></span><span><strong>¿Qué quieres hacer hoy?</strong><small>Accede rápidamente a lo que necesitas.</small></span></div>
        <div className="quick-actions__buttons"><Link className="button button--outline" to="/productos"><Boxes size={16} /> Administrar inventario</Link><Link className="button button--primary" to="/ventas"><ShoppingBag size={16} /> Registrar una venta</Link></div>
      </section>
    </div>
  );
}
