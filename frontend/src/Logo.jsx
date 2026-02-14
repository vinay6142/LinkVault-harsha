const Logo = ({ className = "h-8 w-8" }) => {
  return (
    <svg 
      viewBox="0 0 200 200" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Vault/Shield background */}
      <path 
        d="M100 20 L170 50 L170 110 C170 150 140 175 100 180 C60 175 30 150 30 110 L30 50 Z" 
        fill="url(#gradient1)"
        stroke="#3b82f6"
        strokeWidth="4"
      />
      
      {/* Keyhole */}
      <circle cx="100" cy="85" r="18" fill="white"/>
      <path 
        d="M92 100 L92 130 C92 135 96 140 100 140 C104 140 108 135 108 130 L108 100" 
        fill="white"
      />
      
      <defs>
        <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default Logo;
