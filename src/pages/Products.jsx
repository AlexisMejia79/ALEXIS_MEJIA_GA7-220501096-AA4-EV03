import { useEffect, useMemo, useState } from 'react';
import { Boxes, Edit3, MoreHorizontal, PackagePlus, Search, Trash2 } from 'lucide-react';
import { productService, settingsService } from '../api/services';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import { useAuth } from '../context/useAuth';
import { useProducts } from '../hooks/useProducts';
import { formatCurrency } from '../utils/format';

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  cost: '',
  stock: '',
  unit: 'unidad',
  imageUrl: '',
  imageAttribution: ''
};

function ProductForm({ product, onClose, onSaved }) {
  const [form, setForm] = useState(product ? {
    name: product.name,
    description: product.description || '',
    price: product.price,
    cost: product.cost ?? '',
    stock: product.stock,
    unit: product.unit || 'unidad',
    imageUrl: product.imageUrl || '',
    imageAttribution: product.imageAttribution || ''
  } : emptyProduct);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    const data = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      cost: form.cost === '' ? null : Number(form.cost),
      stock: Number(form.stock),
      unit: form.unit.trim() || 'unidad',
      imageUrl: form.imageUrl.trim() || null,
      imageAttribution: form.imageAttribution.trim() || null
    };

    try {
      if (product) await productService.update({ id: product.id, version: product.version, ...data });
      else await productService.create(data);
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="form modal__body" onSubmit={handleSubmit}>
      {error && <Alert type="error">{error}</Alert>}
      <label className="field"><span>Nombre del producto *</span><input name="name" value={form.name} onChange={updateField} minLength={2} maxLength={100} placeholder="Ej. Café molido" required /></label>
      <label className="field"><span>Descripción</span><textarea name="description" value={form.description} onChange={updateField} maxLength={500} rows={2} placeholder="Detalles que quieras recordar" /></label>
      <div className="form-row">
        <label className="field"><span>Precio de venta *</span><input name="price" type="number" min="1" step="1" value={form.price} onChange={updateField} placeholder="0" required /></label>
        <label className="field"><span>Costo (opcional)</span><input name="cost" type="number" min="0" step="1" value={form.cost} onChange={updateField} placeholder="0" /></label>
      </div>
      <div className="form-row">
        <label className="field"><span>Existencias *</span><input name="stock" type="number" min="0" step="1" value={form.stock} onChange={updateField} placeholder="0" required /></label>
        <label className="field"><span>Unidad</span><input name="unit" value={form.unit} onChange={updateField} maxLength={30} placeholder="unidad" required /></label>
      </div>
      <details className="optional-fields">
        <summary>Imagen y atribución (opcional)</summary>
        <div className="optional-fields__content">
          <label className="field"><span>URL de imagen con licencia libre</span><input name="imageUrl" type="url" value={form.imageUrl} onChange={updateField} placeholder="https://…" /></label>
          <label className="field"><span>Crédito de la imagen</span><input name="imageAttribution" value={form.imageAttribution} onChange={updateField} maxLength={255} placeholder="Autor y fuente" /></label>
        </div>
      </details>
      <div className="modal__actions"><button className="button button--outline" type="button" onClick={onClose}>Cancelar</button><button className="button button--primary" type="submit" disabled={isSaving}>{isSaving ? 'Guardando…' : product ? 'Guardar cambios' : 'Agregar producto'}</button></div>
    </form>
  );
}

export default function Products() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [search, setSearch] = useState('');
  const { products, isLoading, error, reload } = useProducts(search);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    let active = true;
    settingsService.get()
      .then((response) => {
        if (active) setLowStockThreshold(Number(response.data.lowStockThreshold ?? 5));
      })
      .catch((requestError) => {
        if (active) setSettingsError(`No se pudo consultar la configuración; se usa el umbral predeterminado de 5 unidades. ${requestError.message}`);
      });
    return () => { active = false; };
  }, []);

  const activeProducts = useMemo(() => products.filter((product) => product.active !== false && product.active !== 0), [products]);

  async function confirmDelete() {
    setIsDeleting(true);
    setActionError('');
    try {
      await productService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await reload();
    } catch (requestError) {
      setActionError(requestError.message);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  function editProduct(product) {
    setSelectedProduct(product);
    setIsFormOpen(true);
  }

  function openCreateForm() {
    setSelectedProduct(null);
    setIsFormOpen(true);
  }

  if (isLoading) return <Loader label="Cargando inventario…" />;

  return (
    <div className="module-page">
      <div className="page-heading">
        <div><span className="eyebrow">TU NEGOCIO, EN ORDEN</span><h1>Inventario</h1><p>Administra tus productos y mantén tus existencias al día.</p></div>
        {isAdmin && <button className="button button--primary" type="button" onClick={openCreateForm}><PackagePlus size={17} /> Agregar producto</button>}
      </div>
      {error && <Alert type="error">{error}</Alert>}
      {settingsError && <Alert type="info" onClose={() => setSettingsError('')}>{settingsError}</Alert>}
      {actionError && <Alert type="error" onClose={() => setActionError('')}>{actionError}</Alert>}

      <section className="panel inventory-table-panel">
        <div className="inventory-toolbar">
          <div className="inventory-toolbar__summary"><span className="inventory-toolbar__icon"><Boxes size={18} /></span><span><strong>{activeProducts.length} productos</strong><small>en tu inventario</small></span></div>
          <label className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar producto…" aria-label="Buscar producto" /></label>
        </div>
        {activeProducts.length ? (
          <div className="table-scroll"><table className="data-table product-table">
            <thead><tr><th>PRODUCTO</th><th>PRESENTACIÓN</th><th>PRECIO DE VENTA</th><th>EXISTENCIAS</th><th>ESTADO</th>{isAdmin && <th aria-label="Acciones" />}</tr></thead>
            <tbody>{activeProducts.map((product) => {
              const isLow = Number(product.stock) <= lowStockThreshold;
              return (
                <tr key={product.id}>
                  <td><div className="table-product"><span className="product-placeholder"><Boxes size={17} /></span><span><strong>{product.name}</strong><small>{product.description || `Código #${product.id}`}</small></span></div></td>
                  <td><span className="unit-tag">{product.unit || 'unidad'}</span></td>
                  <td className="table-amount">{formatCurrency(product.price)}</td>
                  <td><strong className={isLow ? 'stock-low' : 'stock-normal'}>{product.stock}</strong> <span className="table-muted">{product.unit || 'und.'}</span></td>
                  <td><span className={`status-tag ${isLow ? 'status-tag--warning' : 'status-tag--active'}`}><i />{isLow ? 'Stock bajo' : 'Disponible'}</span></td>
                  {isAdmin && <td><div className="row-actions"><button className="icon-button" type="button" onClick={() => editProduct(product)} aria-label={`Editar ${product.name}`}><Edit3 size={16} /></button><button className="icon-button icon-button--danger" type="button" onClick={() => setDeleteTarget(product)} aria-label={`Eliminar ${product.name}`}><Trash2 size={16} /></button><MoreHorizontal size={17} className="row-actions__more" /></div></td>}
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <EmptyState title={search ? 'No encontramos resultados' : 'Tu inventario está vacío'} description={search ? 'Prueba con otro nombre de producto.' : 'Agrega tu primer producto para empezar a organizar tus existencias.'} action={isAdmin && !search ? <button className="button button--primary" type="button" onClick={openCreateForm}><PackagePlus size={16} /> Agregar producto</button> : null} />}
        <div className="table-footer"><span>Mostrando <strong>{activeProducts.length}</strong> de <strong>{activeProducts.length}</strong> productos</span><span>Existencias actualizadas desde el servidor</span></div>
      </section>

      {isFormOpen && <Modal title={selectedProduct ? 'Editar producto' : 'Agregar producto'} onClose={() => setIsFormOpen(false)}><ProductForm product={selectedProduct} onClose={() => setIsFormOpen(false)} onSaved={reload} /></Modal>}
      {deleteTarget && <Modal title="Retirar producto" onClose={() => setDeleteTarget(null)} size="small"><div className="modal__body"><p>¿Quieres retirar <strong>{deleteTarget.name}</strong> del inventario? Esta acción conserva el historial de ventas y no se puede deshacer desde esta pantalla.</p><div className="modal__actions"><button className="button button--outline" type="button" onClick={() => setDeleteTarget(null)}>Cancelar</button><button className="button button--danger" type="button" onClick={confirmDelete} disabled={isDeleting}>{isDeleting ? 'Retirando…' : 'Retirar producto'}</button></div></div></Modal>}
    </div>
  );
}
