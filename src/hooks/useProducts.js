import { useCallback, useEffect, useState } from 'react';
import { productService } from '../api/services';
import { offlineQueue } from '../data/offlineQueue';
import { useAuth } from '../context/useAuth';

async function fetchProducts(search, tenantId) {
  try {
    const response = await productService.list(search);
    let warning = '';
    if ('indexedDB' in window) {
      try {
        await offlineQueue.cacheProducts(tenantId, response.data);
      } catch (cacheError) {
        warning = `El inventario se cargó, pero no se pudo guardar su copia sin conexión: ${cacheError.message}`;
      }
    }
    return { products: response.data, warning };
  } catch (requestError) {
    if (requestError.status !== 0 || !('indexedDB' in window)) throw requestError;
    const cachedProducts = await offlineQueue.getProducts(tenantId);
    if (!cachedProducts.length) throw requestError;
    return {
      products: cachedProducts.filter((product) => (
      !search || product.name.toLowerCase().includes(search.toLowerCase())
      )),
      warning: ''
    };
  }
}

export function useProducts(search = '') {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchProducts(search, user.tenantId)
      .then((result) => {
        if (active) {
          setProducts(result.products);
          setError(result.warning);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [search, user.tenantId]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await fetchProducts(search, user.tenantId);
      setProducts(result.products);
      setError(result.warning);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }, [search, user.tenantId]);

  return { products, setProducts, isLoading, error, reload };
}
