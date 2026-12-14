import React, { useState } from 'react';

interface ResilientImageProps {
  primarySrc: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  primarySrc,
  fallbackSrc,
  alt,
  className = '',
}) => {
  const [src, setSrc] = useState(primarySrc);
  const [failedBoth, setFailedBoth] = useState(false);

  const handleError = () => {
    if (src !== fallbackSrc) {
      setSrc(fallbackSrc);
    } else {
      setFailedBoth(true);
    }
  };

  if (failedBoth) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-light-surface-container-low text-light-primary ${className}`}
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
          account_balance_wallet
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
};
