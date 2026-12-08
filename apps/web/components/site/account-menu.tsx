"use client";

import { ChevronDownIcon, LibraryIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiRequestError, request } from "@/lib/api";

export interface SessionUser {
  name: string;
  email: string;
  role: "ADMIN" | "BUYER";
}

/** The signed-in user's menu: library, admin (for the seller) and log out. */
export function AccountMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const firstName = user.name.split(" ")[0] || user.name;

  async function logOut() {
    try {
      // TODO(Step 5a): switch to api.auth.logout() once Step 2's schemas are in.
      await request("/auth/logout", { method: "POST" });
      toast.success("Logged out");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof ApiRequestError ? error.message : "Couldn't log out. Try again.",
      );
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="gap-1 px-3" />}>
        <span className="max-w-28 truncate">{firstName}</span>
        <ChevronDownIcon aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-semibold text-foreground">
              {user.name}
            </span>
            <span className="block truncate">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/library" />}>
          <LibraryIcon aria-hidden />
          My library
        </DropdownMenuItem>
        {user.role === "ADMIN" && (
          <DropdownMenuItem render={<Link href="/admin" />}>
            <SettingsIcon aria-hidden />
            Manage store
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logOut}>
          <LogOutIcon aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
