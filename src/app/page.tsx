import { redirect } from "next/navigation";
import { APP } from "@/config/app";

export default function RootPage() {
  redirect(`/${APP.defaultLocale}`);
}
