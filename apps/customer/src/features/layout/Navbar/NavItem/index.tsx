import Link from "next/link";
import type { ReactElement } from "react";

type Props = {
  icon: ReactElement;
  count?: number;
  href: string;
  loading?: boolean;
  label?: string;
};

const NavItem = ({ icon, count, href, loading, label }: Props) => {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="inline-flex items-center justify-center rounded-md p-1 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
    >
      <div className="relative inline-flex align-middle">
        {icon}
        {loading
          ? null
          : count !== undefined &&
            count > 0 && (
              <div className="absolute -top-1 -right-1 rounded-full h-2 w-2 bg-red-600" />
            )}
      </div>
    </Link>
  );
};

export default NavItem;
