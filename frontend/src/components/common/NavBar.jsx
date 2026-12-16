import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandMark from './BrandMark';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/');
        setMobileMenuOpen(false);
    };

    const closeMobileMenu = () => setMobileMenuOpen(false);

    return (
        <nav className="navbar navbar-expand-lg navbar-dark shadow-sm">
            <div className="container">
                <Link className="navbar-brand" to="/">
                    <span className="brand-badge">
                        <BrandMark className="brand-mark" />
                    </span>
                    <span className="brand-name">Tsiñiñi</span>
                    <span className="brand-tagline">Bordados con Alma Mazahua</span>
                    <span className="badge text-uppercase ms-1 brand-affiliation">EDAYO</span>
                </Link>
                <button
                    className="navbar-toggler"
                    type="button"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    aria-controls="navbarNav"
                    aria-expanded={mobileMenuOpen}
                    aria-label="Abrir navegacion"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>
                <div className={`navbar-collapse${mobileMenuOpen ? ' is-open' : ''}`} id="navbarNav">
                    <ul className="navbar-nav ms-auto align-items-center gap-1">
                        {!['admin', 'registro_artesanos'].includes(user?.role) && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/" onClick={closeMobileMenu}>
                                        <i className="bi bi-shop"></i> Inicio
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/cart" onClick={closeMobileMenu}>
                                        <i className="bi bi-cart3"></i> Carrito
                                    </Link>
                                </li>
                            </>
                        )}
                        {user && ['cliente', 'empleador'].includes(user.role) && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/clientes/orders" onClick={closeMobileMenu}>
                                    <i className="bi bi-box2-heart"></i> Mis compras
                                </Link>
                            </li>
                        )}
                        {user?.role === 'registro_artesanos' && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/admin/artisans" onClick={closeMobileMenu}>
                                    <i className="bi bi-person-vcard"></i> Padrón de artesanos
                                </Link>
                            </li>
                        )}
                        {user?.role === 'admin' && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/admin/dashboard" onClick={closeMobileMenu}>
                                        <i className="bi bi-speedometer2"></i> Panel Principal
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/admin/store" onClick={closeMobileMenu}>
                                        <i className="bi bi-palette"></i> Productos en tienda
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/admin/artisans" onClick={closeMobileMenu}>
                                        <i className="bi bi-person-vcard"></i> Padrón de artesanos
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/admin/reports" onClick={closeMobileMenu}>
                                        <i className="bi bi-graph-up"></i> Reportes Generales
                                    </Link>
                                </li>
                            </>
                        )}
                        {user ? (
                            <>
                                {user.role === 'empleador' && (
                                    <li className={`nav-item dropdown${adminMenuOpen ? ' show' : ''}`}>
                                        <button 
                                            className="nav-link dropdown-toggle btn btn-link" 
                                            type="button" 
                                            onClick={() => setAdminMenuOpen(!adminMenuOpen)} 
                                            aria-expanded={adminMenuOpen}
                                        >
                                            <i className="bi bi-briefcase"></i> Mi Taller
                                        </button>
                                        <ul className={`dropdown-menu dropdown-menu-end${adminMenuOpen ? ' show' : ''}`}>
                                            <li>
                                                <Link onClick={() => setAdminMenuOpen(false)} className="dropdown-item" to="/emprendedor/dashboard">
                                                    <i className="bi bi-speedometer2 text-primary"></i> Panel Principal
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setAdminMenuOpen(false)} className="dropdown-item" to="/emprendedor/products">
                                                    <i className="bi bi-palette text-success"></i> Catálogo de Productos
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setAdminMenuOpen(false)} className="dropdown-item" to="/emprendedor/orders">
                                                    <i className="bi bi-clipboard-check text-warning"></i> Pedidos Recibidos
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setAdminMenuOpen(false)} className="dropdown-item" to="/admin/profile">
                                                    <i className="bi bi-person-badge text-info"></i> Mi Perfil Artesanal
                                                </Link>
                                            </li>
                                            <li>
                                                <Link onClick={() => setAdminMenuOpen(false)} className="dropdown-item" to="/emprendedor/reports">
                                                    <i className="bi bi-graph-up text-secondary"></i> Estadísticas y Reportes
                                                </Link>
                                            </li>
                                        </ul>
                                    </li>
                                )}
                                <li className="nav-item ms-lg-2">
                                    <span className="user-chip">
                                        <i className="bi bi-person-circle"></i> {user.name}
                                    </span>
                                </li>
                                <li className="nav-item">
                                    <button className="btn btn-outline-light btn-sm ms-lg-1" onClick={handleLogout} title="Cerrar Sesión">
                                        <i className="bi bi-box-arrow-right"></i> Salir
                                    </button>
                                </li>
                            </>
                        ) : (
                            <>
                                <li className="nav-item ms-lg-2">
                                    <Link className="nav-link" to="/login" onClick={closeMobileMenu}>
                                        <i className="bi bi-box-arrow-in-right"></i> Iniciar Sesión
                                    </Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="btn btn-sm btn-primary ms-lg-2" to="/register" onClick={closeMobileMenu} style={{ borderRadius: 'var(--radius-pill)', padding: '0.45rem 1rem' }}>
                                        <i className="bi bi-person-plus"></i> Registrarse
                                    </Link>
                                </li>
                            </>
                        )}
                    </ul>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
