import { notFound } from "next/navigation";
import { getRequestConfig } from "next-intl/server";
import { APP, type Locale } from "./app";

const isLocale = (value: string | undefined): value is Locale =>
  APP.locales.some((locale) => locale === value);

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;
  if (!isLocale(locale)) notFound();
  return {
    locale,
    timeZone: APP.timeZone,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
