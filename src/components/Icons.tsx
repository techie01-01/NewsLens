import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconRefresh = (p: IconProps) => (
  <Base {...p}>
    <path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1" />
    <path d="M20.8 4.6v4.9h-4.9" />
  </Base>
);

export const IconCluster = (p: IconProps) => (
  <Base {...p}>
    <circle cx="6" cy="6.5" r="2.4" />
    <circle cx="17.5" cy="5.5" r="1.9" />
    <circle cx="12" cy="17.5" r="2.6" />
    <circle cx="19" cy="14" r="1.6" />
    <path d="M7.8 8.1 10.5 15M13.9 6.4l-.9 8.6M14.4 16.6l3.2-2M8.3 7.1l7.6-1.2" />
  </Base>
);

export const IconUser = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="8.2" r="3.6" />
    <path d="M4.8 20c.9-3.7 3.7-5.6 7.2-5.6s6.3 1.9 7.2 5.6" />
  </Base>
);

export const IconPipeline = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 6.5h4l2.5 5.5L12 4l2.5 12 2-5.5h4.5" />
  </Base>
);

export const IconFeed = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 5.5h16M4 12h16M4 18.5h10" />
  </Base>
);

export const IconBookmark = (p: IconProps) => (
  <Base {...p}>
    <path d="M6.5 4.5h11v15l-5.5-4-5.5 4z" />
  </Base>
);

export const IconClose = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);

export const IconExternal = (p: IconProps) => (
  <Base {...p}>
    <path d="M14 4.5h5.5V10" />
    <path d="M19 5 11 13" />
    <path d="M18.5 14v4.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 6 5.5h4.6" />
  </Base>
);

export const IconSearch = (p: IconProps) => (
  <Base {...p}>
    <circle cx="10.8" cy="10.8" r="5.6" />
    <path d="m15 15 4.5 4.5" />
  </Base>
);

export const IconClock = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 7.5V12l3 1.8" />
  </Base>
);

export const IconCheck = (p: IconProps) => (
  <Base {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Base>
);

export const IconAlert = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 4.8 21 19.5H3z" />
    <path d="M12 10v4M12 16.8v.2" />
  </Base>
);

export const IconGlobe = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M3.9 12h16.2M12 3.8c2.2 2.4 3.3 5.2 3.3 8.2S14.2 17.8 12 20.2c-2.2-2.4-3.3-5.2-3.3-8.2S9.8 6.2 12 3.8z" />
  </Base>
);

export const IconTag = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 11V4.5H11l8.5 8.5-6.5 6.5z" />
    <circle cx="8.2" cy="8.2" r="1.2" />
  </Base>
);

export const IconSliders = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 4v6M5 14v6M12 4v3M12 11v9M19 4v10M19 18v2" />
    <circle cx="5" cy="12" r="1.9" />
    <circle cx="12" cy="9" r="1.9" />
    <circle cx="19" cy="16" r="1.9" />
  </Base>
);

export const IconSpark = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3.5l1.7 4.9 4.8 1.6-4.8 1.7L12 16.5l-1.7-4.8-4.8-1.7 4.8-1.6z" />
    <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
  </Base>
);

export const IconLayers = (p: IconProps) => (
  <Base {...p}>
    <path d="m12 3.8 8.2 4.3-8.2 4.3-8.2-4.3z" />
    <path d="m4 12.6 8 4.2 8-4.2M4 16.9l8 4.2 8-4.2" />
  </Base>
);

export const IconChevron = (p: IconProps) => (
  <Base {...p}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </Base>
);

export const IconLoader = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3.5v3.2M12 17.3v3.2M3.5 12h3.2M17.3 12h3.2M6 6l2.2 2.2M15.8 15.8 18 18M18 6l-2.2 2.2M8.2 15.8 6 18" />
  </Base>
);

export const IconLogo = ({ size = 28, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
    <rect x="1" y="1" width="30" height="30" rx="9" stroke="#3a332a" strokeWidth="1.4" />
    <circle cx="11" cy="11" r="3.1" fill="#f2a33c" />
    <circle cx="21.5" cy="9.5" r="2" fill="#5fd3c4" />
    <circle cx="16" cy="21.5" r="3.6" fill="#f6f2e9" />
    <circle cx="24" cy="19" r="1.6" fill="#e5674e" />
    <path
      d="M12.9 13.2 14.6 18M19.8 10.6 17.4 18.2M18.9 20.6 22.6 19.3M12.4 12.6 19.8 10"
      stroke="#7a6f5f"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);
