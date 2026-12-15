import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { getImageUrl } from '../../api/axios';
import Loader from '../../components/common/Loader';
import BrandMark from '../../components/common/BrandMark';

const Home = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showSplash, setShowSplash] = useState(
        () => sessionStorage.getItem('tsininiSplashSeen') !== 'true'
    );

    useEffect(() => {
        document.body.classList.toggle('splash-open', showSplash);
        return () => document.body.classList.remove('splash-open');
    }, [showSplash]);

    const enterStore = () => {
        sessionStorage.setItem('tsininiSplashSeen', 'true');
        setShowSplash(false);
    };

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await api.get('/products');
                setProducts(response.data);
            } catch (error) {
                console.error('Error al cargar productos:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, []);

    return (
        <>
            {showSplash && (
                <section className="brand-splash" role="dialog" aria-modal="true" aria-labelledby="splash-title">
                    <div className="splash-frame">
                        <span className="splash-origin">Tradición Mazahua · Fresno Nichi</span>
                        <BrandMark className="splash-mark" />
                        <h1 id="splash-title" className="splash-name">Tsiñiñi</h1>
                        <p className="splash-tagline">Bordados con Alma Mazahua</p>
                        <span className="splash-rule" aria-hidden="true"></span>
                        <p className="splash-caption">Una tradición que pasa de generación en generación.</p>
                        <button className="splash-enter" type="button" onClick={enterStore}>
                            Entrar a la tienda <i className="bi bi-arrow-right"></i>
                        </button>
                        <span className="splash-location">San Felipe del Progreso · Estado de México</span>
                    </div>
                </section>
            )}

            <section className="story-hero">
                <div className="container story-layout">
                    <div className="story-copy">
                        <span className="story-kicker"><span></span> Bordado hecho en familia</span>
                        <h1>Bordados con <em>Alma Mazahua.</em></h1>
                        <p className="story-location"><i className="bi bi-geo-alt"></i> Fresno Nichi · San Felipe del Progreso</p>
                        <p className="story-description">
                            En Fresno Nichi, el bordado se aprende en familia. Desde pequeños, mujeres y hombres de la comunidad trabajan con hilos y colores para crear piezas que representan la cultura Mazahua y apoyan el sustento de sus hogares.
                        </p>
                        <a className="story-link" href="#catalogo">
                            Descubre las piezas <i className="bi bi-arrow-down"></i>
                        </a>
                    </div>
                    <aside className="story-promise">
                        <span className="promise-label">El valor de lo hecho a mano</span>
                        <p>Fomentemos las <strong>economías locales</strong></p>
                        <span className="promise-caption">Cada compra apoya a las familias artesanas de Fresno Nichi.</span>
                    </aside>
                </div>
            </section>

            {loading ? <Loader /> : (
                <div className="container page-shell pt-0" id="catalogo">
                    <div className="catalog-intro d-flex flex-wrap justify-content-between align-items-end mb-4 gap-2">
                        <div>
                            <span className="eyebrow mb-1">Creaciones de Fresno Nichi</span>
                            <h2 className="mb-0">Piezas disponibles</h2>
                        </div>
                        <span className="badge bg-light text-secondary border px-3 py-2" style={{ borderRadius: 'var(--radius-pill)', fontWeight: 600 }}>
                            <i className="bi bi-grid-3x3-gap me-1 text-primary"></i> {products.length} piezas disponibles
                        </span>
                    </div>

                    <div className="row g-4">
                        {products.length === 0 ? (
                            <div className="col-12">
                                <div className="card text-center py-5">
                                    <div className="card-body">
                                        <i className="bi bi-box2 display-3 text-muted mb-3 d-block"></i>
                                        <h4>No hay piezas disponibles</h4>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            products.map((product) => (
                                <div className="col-lg-3 col-md-4 col-sm-6" key={product.id}>
                                    <div className="card h-100 product-card shadow-sm">
                                        <div className="img-wrapper">
                                            <img
                                                src={getImageUrl(product.images?.[0]) || 'https://via.placeholder.com/300x200?text=Sin+Imagen'}
                                                className="card-img-top"
                                                alt={product.name}
                                            />
                                            <span className="badge-artisan">
                                                Hecho a mano
                                            </span>
                                        </div>
                                        <div className="card-body">
                                            <h5 className="card-title text-truncate" title={product.name}>{product.name}</h5>
                                            <p className="card-text text-truncate">{product.description || 'Pieza de diseño artesanal único.'}</p>

                                            <div className="mt-auto">
                                                <div className="price mb-1">${Number(product.price).toFixed(2)} <span style={{ fontSize: '0.75rem', color: 'var(--artisan-ink-muted)', fontWeight: 500 }}>MXN</span></div>

                                                <div className="seller-tag">
                                                    <i className="bi bi-person-fill"></i>
                                                    <span className="text-truncate">
                                                        Por {product.entrepreneur_name || 'Taller Artesanal'}
                                                    </span>
                                                </div>

                                                <div className="d-flex flex-column gap-2">
                                                    {product.entrepreneur_id && (
                                                        <Link to={`/entrepreneur/${product.entrepreneur_id}`} className="text-decoration-none small text-muted d-flex align-items-center gap-1">
                                                            <i className="bi bi-shop-window text-primary"></i> Conocer taller del artesano
                                                        </Link>
                                                    )}
                                                    <Link to={`/product/${product.id}`} className="btn btn-primary w-100 btn-sm">
                                                        <i className="bi bi-eye"></i> Ver Detalle
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default Home;