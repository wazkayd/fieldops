"use client";

import type { Role } from "@fieldops/api-types";
import { CircleUser, History, House, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/account/SignOutButton";
import { Logo } from "@/components/Logo";
import { roleLabels } from "@/lib/labels";
import styles from "./Sidebar.module.css";

const everyone: Role[] = ["technician", "dispatcher", "administrator"];

/** Which links to show. The API makes the real decision about who may open what. */
const links: { href: string; label: string; icon: typeof House; roles: Role[] }[] = [
  { href: "/", label: "Home", icon: House, roles: everyone },
  { href: "/team", label: "Team", icon: Users, roles: ["administrator"] },
  { href: "/history", label: "Change history", icon: History, roles: ["administrator"] },
  { href: "/account", label: "My account", icon: CircleUser, roles: everyone },
];

export function Sidebar({ name, role }: { name: string; role: Role }) {
  const pathname = usePathname();
  return (
    <div className={styles.sidebar}>
      <div className={styles.brand}>
        <Logo />
      </div>
      <nav aria-label="Main" className={styles.nav}>
        {links
          .filter((link) => link.roles.includes(role))
          .map(({ href, label, icon: Icon }) => {
            const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={styles.link} aria-current={current ? "page" : undefined}>
                <Icon size={20} aria-hidden />
                {label}
              </Link>
            );
          })}
      </nav>
      <div className={styles.person}>
        <p>
          <strong>{name}</strong>
          <br />
          {roleLabels[role]}
        </p>
        <SignOutButton />
      </div>
    </div>
  );
}
