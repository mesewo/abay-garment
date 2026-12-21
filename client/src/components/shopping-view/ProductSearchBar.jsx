import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProductSearchBar() {
  const [keyword, setKeyword] = useState("");
  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();
    const normalizedKeyword = keyword.trim().slice(0, 50);
    if (!normalizedKeyword) return;
    navigate(`/shop/search?keyword=${encodeURIComponent(normalizedKeyword)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="mx-auto mt-7 flex w-full max-w-xl gap-2 rounded-xl bg-white p-2 shadow-lg ring-1 ring-black/5 dark:ring-white/10"
    >
      <Input
        value={keyword}
        maxLength={50}
        onChange={(event) => setKeyword(event.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        className="h-10 border-0 bg-transparent text-gray-900 shadow-none placeholder:text-gray-500 focus-visible:ring-0 dark:bg-transparent dark:text-gray-100 dark:placeholder:text-gray-400"
      />
      <Button
        type="submit"
        disabled={!keyword.trim()}
        aria-label="Search products"
        className="bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        <Search className="mr-2 h-4 w-4" aria-hidden="true" />
        Search
      </Button>
    </form>
  );
}
