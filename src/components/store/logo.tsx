// Logo de MiTurno: un calendario con las manecillas del reloj sobre un
// degradado esmeralda/teal, el sello propio de la app. Se renderiza DENTRO
// de la aplicación (cabecera y accesos a los paneles); el favicon del
// navegador (public/logo.svg) usa el mismo dibujo.

export function MiTurnoLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="MiTurno"
      focusable="false"
    >
      <defs>
        <linearGradient id="miturno-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#miturno-logo-g)" />
      {/* Anillas del calendario */}
      <rect x="21" y="9" width="4" height="11" rx="2" fill="#fff" />
      <rect x="39" y="9" width="4" height="11" rx="2" fill="#fff" />
      {/* Cuerpo del calendario */}
      <rect x="15" y="17" width="34" height="37" rx="7" fill="none" stroke="#fff" strokeWidth="3.5" />
      <path d="M15 26.5 H49" stroke="#fff" strokeWidth="3.5" />
      {/* Manecillas del reloj dentro del calendario */}
      <path d="M32 40 V33.5" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M32 40 H38" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}
