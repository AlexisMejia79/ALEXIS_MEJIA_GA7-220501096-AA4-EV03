import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CircleCheck, CirclePlus, Clock3, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { saleService } from '../api/services';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { useSync } from '../context/useSync';
import { useProducts } from '../hooks/useProducts';
import { formatCurrency, formatDate, getDateLabel } from '../utils/format';

const paymentOptions = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'transfer', label: 'Transferencia' },
  { value: 'nequi', label: 'Nequi' },
  { value: 'daviplata', label: 'Daviplata' }
];

export default function Sales() {
  const { products, isLoading: isLoadingProducts, error: productError } = useProducts();
  const { isOnline, pendingSales, addOfflineSale, removeOfflineSale, markOffline } = useSync();
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    saleService.list()
      .then((response) => { if (active) setSales(response.data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setIsLoadingSales(false); });
    return () => { active = false; };
  }, []);

  const cartTotal = useMemo(() => cart.reduce((total, item) => {
    const product = products.find((entry) => entry.id === item.productId);
    return total + Number(product?.price || 0) * item.quantity;
  }, 0), [cart, products]);
  const availableProducts = products.filter((product) => product.active !== false && product.active !== 0 && Number(product.stock) > 0);

  function addProduct(productId) {
    setError('');
    setSuccess('');
    const product = products.find((item) => item.id === Number(productId));
    if (!product) return;
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current.map((item) => item.productId === product.id
          ? { ...item, quantity: Math.min(item.quantity + 1, Number(product.stock)) }
          : item);
      }
      return [...current, { productId: product.id, quantity: 1 }];
    });
  }

  function changeQuantity(productId, delta) {
    setCart((current) => current.map((item) => {
      if (item.productId !== productId) return item;
      const product = products.find((entry) => entry.id === productId);
      return { ...item, quantity: Math.min(Number(product?.stock || 0), item.quantity + delta) };
    }).filter((item) => item.quantity > 0));
  }

  async function submitSale(event) {
    event.preventDefault();
    if (!cart.length) return;
    setIsSubmitting(true);
    setError('');
    setSuccess('');
    // Reuse this key when queuing a failed request so a lost response cannot duplicate the sale.
    const idempotencyKey = crypto.randomUUID();
    const data = { paymentMethod, items: cart, syncId: idempotencyKey };
    const saveLocally = async () => {
      await addOfflineSale({
        idempotencyKey,
        entityId: idempotencyKey,
        data,
        status: 'pending',
        createdAt: new Date().toISOString(),
        total: cartTotal,
        items: cart.map((item) => ({
          ...item,
          productName: products.find((product) => product.id === item.productId)?.name
        }))
      });
      setSuccess('Venta guardada en este dispositivo. Se enviará al servidor cuando vuelva la conexión.');
    };

    try {
      if (!isOnline) await saveLocally();
      else {
        const response = await saleService.create(data);
        setSales((current) => [response.data, ...current]);
        setSuccess('Venta registrada y existencias actualizadas.');
      }
      setCart([]);
    } catch (requestError) {
      if (requestError.status === 0) {
        try {
          markOffline();
          await saveLocally();
          setCart([]);
        } catch (queueError) {
          setError(queueError.message);
        }
      } else {
        setError(requestError.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function discardPendingSale(sale) {
    const detail = sale.status === 'conflict' || sale.status === 'invalid'
      ? 'El servidor no aplicó esta venta. '
      : 'La venta aún no se ha enviado al servidor. ';
    if (!window.confirm(`${detail}¿Quieres quitarla de este dispositivo?`)) return;
    try {
      await removeOfflineSale(sale.idempotencyKey);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (isLoadingProducts || isLoadingSales) return <Loader label="Preparando el módulo de ventas…" />;

  return (
    <div className="module-page">
      <div className="page-heading"><div><span className="eyebrow">REGISTRA CADA VENTA</span><h1>Ventas</h1><p>Registra una operación y deja que VenterApp actualice tu inventario.</p></div><div className="today-chip"><Clock3 size={15} />{getDateLabel()}</div></div>
      {error && <Alert type="error" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert type="success" onClose={() => setSuccess('')}>{success}</Alert>}
      {productError && <Alert type="error">{productError}</Alert>}

      <div className="sales-layout">
        <section className="panel sale-builder">
          <div className="panel__heading"><div><h2>Nueva venta</h2><p>Elige los productos y cantidades.</p></div><span className="sale-builder__step">PASO 1 DE 1</span></div>
          <div className="field">
            <label htmlFor="sale-product">Agregar producto</label>
            <div className="select-wrap"><select id="sale-product" defaultValue="" onChange={(event) => { addProduct(event.target.value); event.target.value = ''; }} disabled={!availableProducts.length}><option value="" disabled>Selecciona un producto…</option>{availableProducts.map((product) => <option key={product.id} value={product.id}>{product.name} · {formatCurrency(product.price)} · {product.stock} disponibles</option>)}</select><CirclePlus size={17} /></div>
          </div>
          <div className="cart-list">
            {cart.length ? cart.map((item) => {
              const product = products.find((entry) => entry.id === item.productId);
              return <div className="cart-item" key={item.productId}><span className="product-placeholder"><ShoppingBag size={16} /></span><div className="cart-item__details"><strong>{product?.name}</strong><small>{formatCurrency(product?.price)} c/u</small></div><div className="quantity-control"><button type="button" onClick={() => changeQuantity(item.productId, -1)} aria-label="Reducir cantidad"><Minus size={13} /></button><strong>{item.quantity}</strong><button type="button" onClick={() => changeQuantity(item.productId, 1)} disabled={item.quantity >= Number(product?.stock)} aria-label="Aumentar cantidad"><Plus size={13} /></button></div><strong className="cart-item__total">{formatCurrency(Number(product?.price) * item.quantity)}</strong><button className="icon-button icon-button--danger" type="button" onClick={() => changeQuantity(item.productId, -item.quantity)} aria-label={`Quitar ${product?.name}`}><Trash2 size={15} /></button></div>;
            }) : <div className="cart-empty"><ShoppingBag size={21} /><span>Agrega productos para comenzar la venta.</span></div>}
          </div>
          <div className="field payment-field"><label htmlFor="payment-method">Método de pago</label><select id="payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>{paymentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
          <div className="sale-total"><span>Total a cobrar</span><strong>{formatCurrency(cartTotal)}</strong></div>
          <button className="button button--primary button--large sale-submit" type="button" onClick={submitSale} disabled={!cart.length || isSubmitting}>{isSubmitting ? 'Guardando…' : !isOnline ? 'Guardar sin conexión' : 'Confirmar venta'} {!isSubmitting && <ArrowRight size={17} />}</button>
          {!isOnline && <p className="offline-note">La venta queda guardada de forma segura en este dispositivo hasta que vuelva la conexión.</p>}
        </section>

        <section className="panel sales-history">
          <div className="panel__heading"><div><h2>Últimas ventas</h2><p>Movimientos registrados recientemente.</p></div><span className="history-count">{sales.length} registros</span></div>
          <div className="sales-history__list">
            {pendingSales.map((sale) => <div className="history-item history-item--pending" key={sale.idempotencyKey}><span className="history-item__icon"><Clock3 size={16} /></span><span className="history-item__details"><strong>{sale.status === 'conflict' ? 'Venta por revisar' : sale.status === 'invalid' ? 'Venta no sincronizada' : 'Venta pendiente'}</strong><small>{sale.message || `${isOnline ? 'Esperando sincronización' : 'Sin conexión'} · ${sale.items?.length || 0} productos`}</small></span><strong>{formatCurrency(sale.total)}</strong><button className="icon-button icon-button--danger" type="button" onClick={() => discardPendingSale(sale)} aria-label="Quitar venta pendiente"><Trash2 size={15} /></button></div>)}
            {sales.slice(0, 8).map((sale) => <div className="history-item" key={sale.id}><span className="history-item__icon"><CircleCheck size={16} /></span><span className="history-item__details"><strong>Venta #{sale.id}</strong><small>{formatDate(sale.createdAt)} · {paymentOptions.find((option) => option.value === sale.paymentMethod)?.label || sale.paymentMethod}</small></span><strong>{formatCurrency(sale.total)}</strong></div>)}
            {!sales.length && !pendingSales.length && <EmptyState title="Aún no hay ventas" description="Cuando registres una venta, la verás aquí." />}
          </div>
          <a className="panel-link" href="/reportes">Ver resumen de ventas <ArrowRight size={15} /></a>
        </section>
      </div>
    </div>
  );
}
