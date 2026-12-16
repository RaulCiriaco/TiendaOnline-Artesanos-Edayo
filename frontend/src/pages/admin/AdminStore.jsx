import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getImageUrl } from '../../api/axios';
import Loader from '../../components/common/Loader';

const AdminStore = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        setLoading(true);
        setError('');
        api.get('/products')
            .then((response) => setProducts(response.data))
            .catch((requestError) => {
                console.error('Error al cargar productos de la tienda:', requestError);
                setError('No se pudieron cargar los productos. Intenta nuevamente.');
            })
            .finally(() => setLoading(false));
    }, [retryCount]);

    if (loading) return <Loader />;

    return (
        <div className="container page-shell">
            <div className="page-heading">
                <div>
                    <span className="eyebrow"><i className="bi bi-palette"></i> Administración</span>
                    <h1>Productos en tienda</h1>
                    <p>Consulta las piezas disponibles y la información de cada producto.</p>
                </div>
                <Link to="/admin/dashboard" className="btn btn-outline-secondary btn-sm">
                    <i className="bi bi-arrow-left"></i> Volver al panel
                </Link>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                    <button className="btn btn-sm btn-outline-danger ms-3" onClick={() => setRetryCount((count) => count + 1)}>
                        Reintentar
                    </button>
                </div>
            )}

            {!error && products.length === 0 ? (
                <div className="card text-center py-5">
                    <div className="card-body">
                        <i className="bi bi-box2 display-3 text-muted mb-3 d-block"></i>
                        <h2 className="h4">No hay productos disponibles</h2>
                    </div>
                </div>
            ) : (
                <div className="row g-4">
                    {products.map((product) => (
                        <div className="col-lg-3 col-md-4 col-sm-6" key={product.id}>
                            <article className="card h-100 product-card shadow-sm">
                                <div className="img-wrapper">
                                    <img
                                        src={getImageUrl(product.images?.[0]) || 'https://via.placeholder.com/300x200?text=Sin+Imagen'}
                                        className="card-img-top"
                                        alt={product.name}
                                    />
                                    <span className="badge-artisan">Disponible</span>
                                </div>
                                <div className="card-body d-flex flex-column">
                                    <span className="small text-muted mb-1">{product.category_name || 'Pieza artesanal'}</span>
                                    <h2 className="h5 card-title">{product.name}</h2>
                                    <p className="card-text text-muted flex-grow-1">
                                        {product.description || 'Pieza artesanal elaborada en la comunidad.'}
                                    </p>
                                    <div className="price mb-2">
                                        ${Number(product.price).toFixed(2)} <span className="small text-muted">MXN</span>
                                    </div>
                                    <div className="small text-muted mb-3">
                                        <div><i className="bi bi-person me-1"></i>{product.entrepreneur_name || 'Taller artesanal'}</div>
                                        <div><i className="bi bi-box-seam me-1"></i>Existencias: {product.stock}</div>
                                    </div>
                                    <Link to={`/product/${product.id}`} className="btn btn-outline-primary w-100">
                                        <i className="bi bi-eye me-1"></i> Ver información
                                    </Link>
                                </div>
                            </article>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminStore;
