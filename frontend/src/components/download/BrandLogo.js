import React from "react";

const BrandLogo = () => (
	<div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 flex justify-center items-center">
		<div
			style={{
				width: '80px',
				height: '80px',
				backgroundImage: 'var(--brand-logo-url, none)',
				backgroundSize: 'contain',
				backgroundRepeat: 'no-repeat',
				backgroundPosition: 'center',
				borderRadius: '1rem',
			}}
		/>
	</div>
);

export default BrandLogo;