import React from 'react';
import BrandMark from './BrandMark';

const Footer = () => {
    return (
        <footer>
            <div className="container text-center">
                <div className="footer-crest d-flex align-items-center justify-content-center gap-2">
                    <BrandMark className="footer-brand-mark" />
                    <span>Tsiñiñi <small>Bordados con Alma Mazahua</small></span>
                </div>
                <p className="mb-3">
                    Hecho a mano en Fresno Nichi, San Felipe del Progreso. Cada compra mantiene viva una tradición y apoya a las familias artesanas.
                </p>
                <div className="d-flex justify-content-center flex-wrap gap-2 mb-4">
                    <span className="footer-badge">
                        <i className="bi bi-shield-check text-success"></i> Pago Seguro en Tienda
                    </span>
                    <span className="footer-badge">
                        <i className="bi bi-geo-alt text-warning"></i> Fresno Nichi, Edo. Méx.
                    </span>
                </div>
                <div className="footer-copyright pt-3 border-top border-secondary border-opacity-25">
                    &copy; {new Date().getFullYear()} Tsiñiñi · Bordados con Alma Mazahua
                </div>
            </div>
        </footer>
    );
};

export default Footer;