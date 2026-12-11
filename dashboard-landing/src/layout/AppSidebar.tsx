"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import { AnimatedDashboardIcon } from "@/shared/components/ui/logo/AnimatedDashboardIcon";
import { useSidebar } from "../context/SidebarContext";
import {
  CalenderIcon,
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PlugInIcon,
  UserCircleIcon,
} from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  superAdminOnly?: boolean;
  subItems?: {
    name: string;
    path: string;
    pro?: boolean;
    new?: boolean;
    permission?: string;
    anyPermissions?: string[];
  }[];
};

const navItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    subItems: [
      { name: "Home", path: "/admin", pro: false },
      { name: "Catalog", path: "/products", pro: false, anyPermissions: ["products.read", "products.manage", "categories.read", "categories.manage"] },
    ],
  },
  { icon: <CalenderIcon />, name: "Calendar", path: "/calendar" },
  {
    icon: <ListIcon />,
    name: "Support",
    subItems: [
      { name: "Support Dashboard", path: "/admin/support", pro: false },
      { name: "Inbox", path: "/inbox", pro: false },
    ],
  },
  {
    name: "Analytics",
    icon: <ListIcon />,
    subItems: [
      { name: "Sales & Earnings", path: "/sales", pro: false, permission: "orders.read" },
      { name: "Users", path: "/users", pro: false, permission: "customers.read" },
      { name: "Orders", path: "/orders", pro: false, permission: "orders.read" },
    ],
  },
];

const othersItems: NavItem[] = [
  { icon: <PlugInIcon />, name: "Access Control", path: "/admin/access", superAdminOnly: true },
  { icon: <UserCircleIcon />, name: "Profile", path: "/profile" },
  { icon: <PlugInIcon />, name: "Sign In", path: "/signin" },
];

const AppSidebar: React.FC<{ isSuperAdmin: boolean; permissionCodes: string[] }> = ({ isSuperAdmin, permissionCodes }) => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const visibleOthersItems = useMemo(
    () => othersItems.filter((item) => !item.superAdminOnly || isSuperAdmin),
    [isSuperAdmin],
  );

  const visibleNavItems = useMemo(
    () => navItems.map((item) => ({
      ...item,
      subItems: item.subItems?.filter((subItem) =>
        isSuperAdmin || (!subItem.permission && !subItem.anyPermissions) || (!!subItem.permission && permissionCodes.includes(subItem.permission)) || !!subItem.anyPermissions?.some((permission) => permissionCodes.includes(permission)),
      ),
    })).filter((item) => !item.subItems || item.subItems.length > 0),
    [isSuperAdmin, permissionCodes],
  );

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button onClick={() => handleSubmenuToggle(index, menuType)} className={`menu-item group ${openSubmenu?.type === menuType && openSubmenu?.index === index ? "menu-item-active" : "menu-item-inactive"} cursor-pointer ${!isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"}`}>
              <span className={`${openSubmenu?.type === menuType && openSubmenu?.index === index ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>{nav.icon}</span>
              {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
              {(isExpanded || isHovered || isMobileOpen) && <ChevronDownIcon className={`ml-auto h-5 w-5 transition-transform duration-200 ${openSubmenu?.type === menuType && openSubmenu?.index === index ? "rotate-180 text-brand-500" : ""}`} />}
            </button>
          ) : nav.path ? (
            <Link href={nav.path} className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"}`}>
              <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>{nav.icon}</span>
              {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
            </Link>
          ) : null}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div ref={(el) => { subMenuRefs.current[`${menuType}-${index}`] = el; }} className="overflow-hidden transition-all duration-300" style={{ height: openSubmenu?.type === menuType && openSubmenu?.index === index ? `${subMenuHeight[`${menuType}-${index}`]}px` : "0px" }}>
              <ul className="ml-9 mt-2 space-y-1">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}><Link href={subItem.path} className={`menu-dropdown-item ${isActive(subItem.path) ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"}`}>{subItem.name}<span className="ml-auto flex items-center gap-1">{subItem.new && <span className="menu-dropdown-badge">new</span>}{subItem.pro && <span className="menu-dropdown-badge">pro</span>}</span></Link></li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{ type: "main" | "others"; index: number } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  useEffect(() => {
    let matched = false;
    (["main", "others"] as const).forEach((menuType) => {
      const items = menuType === "main" ? visibleNavItems : visibleOthersItems;
      items.forEach((nav, index) => nav.subItems?.forEach((subItem) => {
        if (isActive(subItem.path)) {
          setOpenSubmenu({ type: menuType, index });
          matched = true;
        }
      }));
    });
    if (!matched) setOpenSubmenu(null);
  }, [pathname, isActive, visibleNavItems, visibleOthersItems]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      setSubMenuHeight((previous) => ({ ...previous, [key]: subMenuRefs.current[key]?.scrollHeight || 0 }));
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((previous) => previous?.type === menuType && previous.index === index ? null : { type: menuType, index });
  };

  return (
    <aside className={`fixed left-0 top-0 z-50 mt-16 flex h-screen flex-col border-r border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 lg:mt-0 ${isExpanded || isMobileOpen ? "w-72.5" : isHovered ? "w-72.5" : "w-22.5"} ${isMobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`} onMouseEnter={() => !isExpanded && setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
      <div className={`flex py-8 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/admin">{isExpanded || isHovered || isMobileOpen ? <AnimatedDashboardIcon size={140} className="ml-12" /> : <Image src="/images/logo/logo-icon.svg" alt="Logo" width={82} height={82} />}</Link>
      </div>
      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mb-6"><div className="flex flex-col gap-4">
          <div><h2 className={`mb-4 flex text-xs uppercase leading-5 text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>{isExpanded || isHovered || isMobileOpen ? "Menu" : <HorizontaLDots />}</h2>{renderMenuItems(visibleNavItems, "main")}</div>
          <div><h2 className={`mb-4 flex text-xs uppercase leading-5 text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>{isExpanded || isHovered || isMobileOpen ? "Others" : <HorizontaLDots />}</h2>{renderMenuItems(visibleOthersItems, "others")}</div>
        </div></nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
