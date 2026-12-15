import React from 'react';
import logo from '../../assets/tsinini-logo.png';

const BrandMark = ({ className = '' }) => (
    <img className={className} src={logo} alt="" aria-hidden="true" />
);

export default BrandMark;
