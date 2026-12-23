import React from 'react';
import { Helmet } from 'react-helmet-async';

const JsonLdProduct = ({ product, isAvailable }) => {
  const imageUrl = !product.image
    ? ""
    : product.image.startsWith("http")
      ? product.image
      : `https://www.hematnni.com${product.image}`;

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": imageUrl,
    "description": product.description || product.shortDescription,
    "offers": {
      "@type": "Offer",
      "priceCurrency": "USD",
      "price": product.price,
      "availability": isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    }
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(jsonLd)}
      </script>
    </Helmet>
  );
};

export default JsonLdProduct;
