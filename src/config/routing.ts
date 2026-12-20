import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";
import { APP } from "./app";

export const routing = defineRouting({
  locales: APP.locales,
  defaultLocale: APP.defaultLocale,
});

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
