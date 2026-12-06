import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { BooksHall } from "@/components/books/BooksHall";

export const Route = createFileRoute("/books")({ component: BooksPage });

function BooksPage() {
  return (
    <AppShell>
      <BooksHall />
    </AppShell>
  );
}
