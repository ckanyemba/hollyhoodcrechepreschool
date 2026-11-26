// A simple hollyhock flower mark.
export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="18.5" y="22" width="3" height="16" rx="1.5" fill="#4f9a5e" />
      <ellipse cx="13" cy="30" rx="5" ry="2.6" fill="#4f9a5e" transform="rotate(-25 13 30)" />
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="20" cy="10" rx="5.2" ry="7.5" fill="#f07a8a" transform={`rotate(${r} 20 17)`} />
      ))}
      <circle cx="20" cy="17" r="4" fill="#ffc94a" />
    </svg>
  );
}
