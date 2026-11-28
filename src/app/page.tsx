import { SearchForm } from "@/components/search-form";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Lusic</h1>
        <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
          Rate, review and discover albums and artists.
        </p>
      </div>
      <div className="w-full max-w-md">
        <SearchForm />
      </div>
    </main>
  );
}
