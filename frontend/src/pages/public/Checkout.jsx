import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import Swal from 'sweetalert2';
import { downloadOrderReceipt } from '../../utils/orderReceipt';

const Checkout = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [cart, setCart] = useState([]);
    const [cartLoaded, setCartLoaded] = useState(false);
    const [sellerLocations, setSellerLocations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        address: '',
        phone: '',
        payment_method: 'Efectivo contra entrega'
    });

    useEffect(() => {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
            const savedItems = JSON.parse(savedCart);
            Promise.all(savedItems.map(async (item) => {
                if (item.entrepreneur_location) return item;
                try {
                    const { data } = await api.get(`/products/${item.id}`);
                    return { ...item, entrepreneur_id: data.entrepreneur_id, entrepreneur_name: data.entrepreneur_name, entrepreneur_location: data.entrepreneur_location, entrepreneur_maps_url: data.entrepreneur_maps_url };
                } catch {
                    return item;
                }
            })).then((items) => {
                setCart(items);
                const locations = [...new Set(items.map((item) => item.entrepreneur_location).filter(Boolean))];
                setSellerLocations(locations);
                setFormData((current) => ({ ...current, address: locations.join(' | ') }));
                setCartLoaded(true);
            });
        } else {
            setCartLoaded(true);
            navigate('/cart');
        }
    }, [navigate]);

    const getTotal = () => {
        return cart.reduce((total, item) => total + (Number(item.price) * Number(item.quantity)), 0);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!sellerLocations.length) {
            Swal.fire('Ubicación pendiente', 'El vendedor no ha agregado su ubicación.', 'error');
            return;
        }

        setLoading(true);
        try {
            const orderData = {
                products: cart.map(item => ({
                    product_id: item.id,
                    quantity: item.quantity,
                    price: item.price
                })),
                total: getTotal(),
                shipping_address: sellerLocations.join(' | '),
                payment_method: 'Pago en tienda'
            };

            const response = await api.post('/orders/create', orderData);
            const orderId = response.data.order_id;
            localStorage.removeItem('cart');

            let receiptDownloaded = true;
            try {
                await downloadOrderReceipt({
                    order: response.data.order,
                    customer: user
                });
            } catch (receiptError) {
                receiptDownloaded = false;
                console.error('No se pudo generar el comprobante:', receiptError);
            }

            await Swal.fire(
                receiptDownloaded ? 'Pedido exitoso' : 'Pedido creado',
                receiptDownloaded
                    ? `Tu pedido #${orderId} está listo. Se descargó el comprobante.`
                    : `Tu pedido #${orderId} está listo. Puedes descargar el comprobante desde Mis pedidos.`,
                receiptDownloaded ? 'success' : 'info'
            );
            navigate('/clientes/orders');
        } catch (error) {
            Swal.fire('Error', error.response?.data?.error || 'Error al crear el pedido', 'error');
        } finally {
            setLoading(false);
        }
    };

    if (!cartLoaded) return <div className="container page-shell text-center"><p className="text-muted">Preparando tu comprobante...</p></div>;
    if (cart.length === 0) {
        return (
            <div className="container mt-5 text-center">
                <h2>Carrito vacío</h2>
                <Link to="/" className="btn btn-primary">Volver a la tienda</Link>
            </div>
        );
    }

    return (
        <div className="container page-shell">
            <div className="page-heading">
                <div>
                    <span className="eyebrow">
                        <i className="bi bi-shield-check"></i> Proceso Seguro
                    </span>
                    <h1>Finalizar Pedido Artesanal</h1>
                    <p>Revisa tus datos y confirma el pedido.</p>
                </div>
                <Link to="/cart" className="btn btn-outline-secondary btn-sm">
                    <i className="bi bi-arrow-left"></i> Volver a la bolsa
                </Link>
            </div>

            <div className="row g-4">
                <div className="col-lg-7">
                    <div className="card shadow-sm">
                        <div className="card-body p-4">
                            <h4 className="mb-3 d-flex align-items-center gap-2">
                                <i className="bi bi-person-lines-fill text-primary"></i> Datos del Comprador
                            </h4>
                            <p className="text-muted small mb-4">Estos datos aparecerán en tu comprobante.</p>

                            <form onSubmit={handleSubmit}>
                                <div className="row g-3 mb-3">
                                    <div className="col-md-6">
                                        <label className="form-label">Nombre completo</label>
                                        <input type="text" className="form-control bg-light" value={user?.name || ''} disabled />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Correo electrónico</label>
                                        <input type="email" className="form-control bg-light" value={user?.email || ''} disabled />
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="form-label"><i className="bi bi-geo-alt-fill text-danger me-1"></i> Ubicación para recoger tu pedido</label>
                                    <div className="form-control bg-light" style={{ minHeight: '76px' }}>
                                        {sellerLocations.length ? sellerLocations.join(' | ') : 'Ubicación pendiente.'}
                                    </div>
                                    <small className="text-muted">Paga y recoge tu pedido en el taller.</small>
                                    {[...new Set(cart.map((item) => item.entrepreneur_maps_url).filter(Boolean))].map((mapsUrl) => (
                                        <a key={mapsUrl} className="btn btn-sm btn-outline-success mt-2 me-2" href={mapsUrl} target="_blank" rel="noreferrer"><i className="bi bi-map me-1"></i> Abrir ubicación en Google Maps</a>
                                    ))}
                                </div>

                                <div className="p-3 mb-4 rounded border bg-light">
                                    <div className="d-flex align-items-start gap-3">
                                        <div style={{ width: 40, height: 40, borderRadius: '8px', background: 'var(--artisan-sage)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '1.2rem', flexShrink: 0 }}>
                                            <i className="bi bi-shop"></i>
                                        </div>
                                        <div>
                                            <strong className="d-block text-dark">Pago en tienda EDAYO</strong>
                                            <p className="small text-muted mb-0">
                                                Presenta el comprobante al recoger y pagar tu pedido.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <button type="submit" className="btn btn-primary w-100 py-3 fs-6" disabled={loading}>
                                    <i className="bi bi-file-earmark-pdf-fill"></i>
                                    {loading ? 'Generando pedido...' : 'Confirmar pedido'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                <div className="col-lg-5">
                    <div className="card shadow-sm sticky-top" style={{ top: '2rem' }}>
                        <div className="card-body p-4">
                            <h4 className="mb-3 d-flex align-items-center gap-2">
                                <i className="bi bi-receipt text-warning"></i> Resumen de Piezas
                            </h4>
                            <hr className="my-2" />
                            <div className="d-flex flex-column gap-2 my-3" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                                {cart.map((item) => (
                                    <div key={item.id} className="d-flex justify-content-between align-items-center py-1">
                                        <div>
                                            <div className="fw-semibold text-dark">{item.name}</div>
                                            <small className="text-muted">{item.quantity} x ${Number(item.price).toFixed(2)}</small>
                                        </div>
                                        <span className="fw-bold text-dark">${(Number(item.price) * Number(item.quantity)).toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>
                            <hr className="my-2" />
                            <div className="d-flex justify-content-between py-1 text-muted">
                                <span>Costo de envío:</span>
                                <span className="text-success fw-bold">Gratis (Retiro en taller)</span>
                            </div>
                            <hr className="my-2" />
                            <div className="d-flex justify-content-between align-items-baseline py-2">
                                <span className="fw-bold fs-5">Total a pagar:</span>
                                <div>
                                    <span className="price fs-3">${getTotal().toFixed(2)}</span>
                                    <small className="text-muted ms-1">MXN</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;