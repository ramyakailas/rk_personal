import { useState } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Search } from "lucide-react";

export default function AddBookModal({ onClose, onSuccess }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);

  const searchBooks = async () => {
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const response = await api.get(`/books/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(response.data);
      if (response.data.length === 0) {
        toast.info("No books found. Adding manual entry form below.");
        // Enable manual entry with search query as title
        setSelectedBook({
          google_book_id: null,
          title: searchQuery,
          author: "",
          description: "",
          cover_image: "",
        });
      }
    } catch (error) {
      toast.error("Search unavailable. Please add book manually.");
      // Enable manual entry on error with search query as title
      setSelectedBook({
        google_book_id: null,
        title: searchQuery,
        author: "",
        description: "",
        cover_image: "",
      });
    } finally {
      setSearching(false);
    }
  };

  const handleSelectBook = (book) => {
    setSelectedBook({
      google_book_id: book.id,
      title: book.title,
      author: book.authors.join(", "),
      description: book.description,
      cover_image: book.thumbnail,
    });
    setCategory(book.categories[0] || "");
    setSearchResults([]);
  };

  const handleAddBook = async () => {
    if (!category) {
      toast.error("Please enter a category");
      return;
    }

    if (!selectedBook.title || !selectedBook.author) {
      toast.error("Please enter book title and author");
      return;
    }

    setLoading(true);
    try {
      await api.post("/books", {
        ...selectedBook,
        category,
      });
      toast.success("Book added to your library!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add book");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      searchBooks();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="add-book-modal">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-[#8b4513]" data-testid="add-book-modal-title">Add a Book</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" data-testid="close-modal-button">
            <X size={24} />
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="search" data-testid="search-label">Search Google Books</Label>
            <span className="text-xs text-gray-500">(or add manually below)</span>
          </div>
          <div className="flex gap-2">
            <Input
              id="search"
              data-testid="search-input"
              placeholder="Enter book title or author..."
              className="input-field flex-1"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <Button
              data-testid="search-button"
              onClick={searchBooks}
              className="btn-primary flex items-center gap-2"
              disabled={searching}
            >
              <Search size={18} />
              {searching ? "Searching..." : "Search"}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Note: Google Books search may be unavailable in some regions. You can always add books manually.
          </p>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mb-6 max-h-64 overflow-y-auto border rounded-lg" data-testid="search-results">
            {searchResults.map((book) => (
              <div
                key={book.id}
                className="search-result-item flex gap-3 border-b last:border-b-0"
                onClick={() => handleSelectBook(book)}
                data-testid={`search-result-${book.id}`}
              >
                {book.thumbnail && (
                  <img src={book.thumbnail} alt={book.title} className="w-12 h-16 object-cover rounded" />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold text-sm" data-testid={`result-title-${book.id}`}>{book.title}</h4>
                  <p className="text-xs text-gray-600" data-testid={`result-author-${book.id}`}>
                    {book.authors.join(", ")}
                  </p>
                  {book.categories.length > 0 && (
                    <p className="text-xs text-gray-500" data-testid={`result-category-${book.id}`}>
                      {book.categories[0]}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Selected Book */}
        {selectedBook && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg" data-testid="selected-book-preview">
            <h3 className="font-semibold mb-2">Selected Book:</h3>
            <div className="flex gap-3 mb-4">
              {selectedBook.cover_image && (
                <img
                  src={selectedBook.cover_image}
                  alt={selectedBook.title}
                  className="w-16 h-24 object-cover rounded"
                  data-testid="selected-book-cover"
                />
              )}
              <div className="flex-1">
                <Label htmlFor="book-title" className="text-sm">Title</Label>
                <Input
                  id="book-title"
                  data-testid="manual-book-title"
                  className="input-field mt-1 mb-2"
                  value={selectedBook.title}
                  onChange={(e) => setSelectedBook({...selectedBook, title: e.target.value})}
                  placeholder="Book title"
                />
                <Label htmlFor="book-author" className="text-sm">Author</Label>
                <Input
                  id="book-author"
                  data-testid="manual-book-author"
                  className="input-field mt-1"
                  value={selectedBook.author}
                  onChange={(e) => setSelectedBook({...selectedBook, author: e.target.value})}
                  placeholder="Author name"
                />
              </div>
            </div>

            <div className="mt-4">
              <Label htmlFor="category" data-testid="category-label">Category</Label>
              <Input
                id="category"
                data-testid="category-input"
                placeholder="e.g., Fiction, Science, Biography"
                className="input-field mt-2"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Add Button or Manual Entry Option */}
        {!selectedBook && (
          <div className="text-center">
            <p className="text-gray-600 mb-3">Or</p>
            <Button
              data-testid="manual-entry-button"
              onClick={() => setSelectedBook({
                google_book_id: null,
                title: "",
                author: "",
                description: "",
                cover_image: "",
              })}
              className="btn-secondary"
            >
              Add Book Manually
            </Button>
          </div>
        )}

        {selectedBook && (
          <Button
            data-testid="add-book-submit-button"
            onClick={handleAddBook}
            className="btn-primary w-full"
            disabled={loading || !category || !selectedBook.title || !selectedBook.author}
          >
            {loading ? "Adding..." : "Add to Library"}
          </Button>
        )}
      </div>
    </div>
  );
}
