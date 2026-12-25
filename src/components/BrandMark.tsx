interface BrandMarkProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md';
}

export function BrandMark({ variant = 'dark', size = 'md' }: BrandMarkProps) {
  const isDarkBg = variant === 'dark';
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-[16px]' : 'text-[18px]';

  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        className={iconSize}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={isDarkBg ? '#FFFFFF' : '#0B1B34'}
        />
        <path
          d="M9.5 25.5V10.5H13.4L18 17.7L22.6 10.5H26.5V25.5H23V16.2L18.9 22.4H17.1L13 16.2V25.5H9.5Z"
          fill={isDarkBg ? '#0B1B34' : '#FFFFFF'}
          opacity="0.96"
        />
        <path
          d="M23.5 9.5L27.5 13.5M27.5 9.5L23.5 13.5"
          stroke="#E84D24"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`${textSize} font-bold tracking-[-0.025em] ${
          isDarkBg ? 'text-white' : 'text-[#0B1B34]'
        }`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Mentor <span className="text-[#E84D24]">X</span>
      </span>
    </div>
  );
}
