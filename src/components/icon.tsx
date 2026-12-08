import type { SVGProps } from 'react';

const paths = {
  volume: (
    <>
      <path d="M11 5.5 6.5 9H3.5v6h3L11 18.5v-13Z" />
      <path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M11 5.5 6.5 9H3.5v6h3L11 18.5v-13Z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </>
  ),
  external: <path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m15.8 15.8 4.2 4.2" />
    </>
  ),
  chevron: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  left: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  right: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  arrow: <path d="M19.5 12H5m5.5-5.5L5 12l5.5 5.5" />,
  down: <path d="M12 4.5v15m-5-5 5 5 5-5" />,
  mic: (
    <>
      <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
      <path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v2.5M9.5 20.5h5" />
    </>
  ),
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  pause: <path d="M9 6v12m6-12v12" />,
  play: <path d="m8.5 6 9.5 6-9.5 6V6Z" />,
};

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="24"
      height="24"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
