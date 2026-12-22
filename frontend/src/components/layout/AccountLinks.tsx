import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { GithubIcon } from "@/components/common";
import { useAuthStore } from "@/store/authStore";
import { accountLinks, isActivePath } from "./nav-links";

const row =
  "flex items-center gap-3 w-full min-h-12 sm:min-h-10 px-3 rounded-lg text-left font-medium hover:bg-accent transition-colors [&_svg]:w-5 [&_svg]:h-5 [&_svg]:shrink-0";

/** Settings, administration and sign out: the account menu and the mobile sheet. */
export default function AccountLinks({ onNavigate }: { onNavigate: () => void }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  return (
    <div className="-mx-3 sm:mx-0">
      {accountLinks(user?.role).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={isActivePath(pathname, href) ? "page" : undefined}
          className={`${row} aria-[current=page]:text-primary`}
        >
          <Icon />
          {t(`nav.${label}`)}
        </Link>
      ))}
      <a
        href="https://github.com/Eylexander/BlurayManager"
        target="_blank"
        rel="noopener noreferrer"
        className={row}
      >
        <GithubIcon />
        {t("nav.source")}
      </a>
      <button
        type="button"
        onClick={() => {
          onNavigate();
          logout();
        }}
        className={`${row} text-destructive`}
      >
        <LogOut />
        {t("nav.logout")}
      </button>
    </div>
  );
}
