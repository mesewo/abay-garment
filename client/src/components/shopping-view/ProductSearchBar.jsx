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
      className="mx-auto mt-7 flex w-full max-w-xl gap-2 rounded-xl bg-white/95 p-2 shadow-lg"
    >
      <Input
        value={keyword}
        maxLength={50}
        onChange={(event) => setKeyword(event.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        className="border-0 shadow-none focus-visible:ring-0"
      />
      <Button type="submit" disabled={!keyword.trim()} aria-label="Search products">
        <Search className="mr-2 h-4 w-4" />
        Search
      </Button>
    </form>
  );
}
