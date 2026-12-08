"use client";

import { DownloadIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Menus, dialogs and toasts open in a portal on <body>, so they follow the page's theme
 * (use the switch in the header), not the panel they were opened from.
 */
export function InteractiveDemos() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="outline"
        onClick={() =>
          toast.success("Download started", {
            description: "DSA Patterns: 30 Days to Interview Ready",
          })
        }
      >
        <DownloadIcon data-icon="inline-start" aria-hidden />
        Download
      </Button>

      <Dialog>
        <DialogTrigger render={<Button variant="destructive" />}>Delete PDF</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “GATE CS Formula Sheet”?</DialogTitle>
            <DialogDescription>
              It will be removed from the store. Buyers who already own it keep it in their library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep it</DialogClose>
            <DialogClose
              render={<Button variant="destructive" />}
              onClick={() => toast("PDF deleted")}
            >
              Delete PDF
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label="More actions" />}
        >
          <MoreHorizontalIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuItem>
            <PencilIcon aria-hidden />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DownloadIcon aria-hidden />
            Download
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">
            <Trash2Icon aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
