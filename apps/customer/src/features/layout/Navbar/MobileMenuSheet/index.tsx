"use client";

import { MapPin, Package, Store, Truck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { FiPackage } from "react-icons/fi";
import { MdFavoriteBorder, MdOutlineShoppingCart } from "react-icons/md";
import { TbCategory } from "react-icons/tb";
import type { StaffRole } from "@/common/types/user.types";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { hasRole } from "@/hooks/staff/staff.types";

interface MobileMenuSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wishlistIsLoading?: boolean;
  wishlistCount?: number;
  cartIsLoading?: boolean;
  cartCount?: number;
  orderCount?: number;
  orderIsLoading?: boolean;
  isSeller?: boolean;
  staffRoles?: StaffRole[];
}

export function MobileMenuSheet({
  open,
  onOpenChange,
  wishlistCount,
  wishlistIsLoading,
  cartCount,
  cartIsLoading,
  orderCount,
  orderIsLoading,
  isSeller,
  staffRoles = [],
}: MobileMenuSheetProps) {
  const t = useTranslations("nav");
  const { setTheme, theme } = useTheme();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className=" text-gray-900 dark:text-white">
        <SheetHeader>
          <SheetTitle>{t("menuTitle")}</SheetTitle>
          <SheetDescription>{t("menuDescription")}</SheetDescription>
        </SheetHeader>
        <div className="grid flex-1 auto-rows-min gap-6">
          <div className="flex-1 space-y-2 p-2">
            <Link
              href="/categories"
              className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
              onClick={() => onOpenChange(false)}
            >
              <TbCategory size={24} />
              <span>{t("categories")}</span>
            </Link>

            <button
              type="button"
              className="p-2 rounded-md hover:bg-muted transition flex items-center space-x-3"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              <ThemeSwitcher size={24} />
              <span>{t("theme")}</span>
            </button>

            <Link
              href="/wishlist"
              className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
              onClick={() => onOpenChange(false)}
            >
              <MdFavoriteBorder size={24} />
              <span>{t("wishlist")}</span>
              {wishlistIsLoading
                ? null
                : wishlistCount !== undefined &&
                  wishlistCount > 0 && (
                    <span className="ml-auto bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {wishlistCount}
                    </span>
                  )}
            </Link>

            <Link
              href="/cart"
              className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
              onClick={() => onOpenChange(false)}
            >
              <MdOutlineShoppingCart size={24} />
              <span>{t("cart")}</span>
              {cartIsLoading
                ? null
                : cartCount !== undefined &&
                  cartCount > 0 && (
                    <span className="ml-auto bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
            </Link>

            <Link
              href="/orders"
              className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
              onClick={() => onOpenChange(false)}
            >
              <FiPackage size={24} />
              <span>{t("orders")}</span>
              {orderIsLoading
                ? null
                : orderCount !== undefined &&
                  orderCount > 0 && (
                    <span className="ml-auto bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {orderCount}
                    </span>
                  )}
            </Link>

            {isSeller && (
              <>
                <Link
                  href="/seller/orders"
                  className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
                  onClick={() => onOpenChange(false)}
                >
                  <Store size={24} />
                  <span>{t("sales")}</span>
                </Link>
                <Link
                  href="/seller/products"
                  className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
                  onClick={() => onOpenChange(false)}
                >
                  <Package size={24} />
                  <span>{t("products")}</span>
                </Link>
              </>
            )}

            {hasRole(staffRoles, "POINT_WORKER") && (
              <Link
                href="/point"
                className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
                onClick={() => onOpenChange(false)}
              >
                <MapPin size={24} />
                <span>{t("point")}</span>
              </Link>
            )}

            {hasRole(staffRoles, "COURIER") && (
              <Link
                href="/courier"
                className="flex w-full items-center space-x-3 p-2 rounded-md hover:bg-muted transition"
                onClick={() => onOpenChange(false)}
              >
                <Truck size={24} />
                <span>{t("courier")}</span>
              </Link>
            )}

            <Link
              href="/profile"
              className="flex w-full items-center space-x-2 p-2 rounded-md hover:bg-muted transition"
              onClick={() => onOpenChange(false)}
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback>JH</AvatarFallback>
              </Avatar>
              <span>{t("profile")}</span>
            </Link>

            <div className="flex w-full items-center space-x-3 p-2 rounded-md">
              <LocaleSwitcher />
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
