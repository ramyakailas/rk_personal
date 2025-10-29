import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckCircle, Circle, User } from "lucide-react";

export default function BookCard({ book, onRefresh, onBorrowClick, users }) {
  const [currentBorrower, setCurrentBorrower] = useState(null);

  useEffect(() => {
    fetchCurrentBorrower();
  }, [book.id]);

  const fetchCurrentBorrower = async () => {
    try {
      const response = await api.get(`/books/${book.id}/current-borrower`);
      setCurrentBorrower(response.data);
    } catch (error) {
      console.error("Failed to fetch borrower");
    }
  };

  const toggleReadStatus = async () => {
    try {
      await api.patch(`/books/${book.id}/read-status`, {
        is_read: !book.is_read,
      });
      toast.success(book.is_read ? "Marked as unread" : "Marked as read!");
      onRefresh();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const addedByUser = users.find((u) => u.id === book.added_by);

  return (
    <div className="book-card rounded-xl shadow-lg overflow-hidden" data-testid={`book-card-${book.id}`}>
      {/* Book Cover */}
      <div className="h-64 bg-gradient-to-br from-[#8b4513] to-[#cd853f] flex items-center justify-center p-4">
        {book.cover_image ? (
          <img
            src={book.cover_image}
            alt={book.title}
            className="h-full w-auto object-contain rounded shadow-lg"
            data-testid={`book-cover-${book.id}`}
          />
        ) : (
          <div className="text-white text-center">
            <div className="text-6xl mb-2">📚</div>
            <p className="text-sm font-semibold">No Cover</p>
          </div>
        )}
      </div>

      {/* Book Details */}
      <div className="p-5">
        <div className="mb-3">
          <h3 className="font-bold text-lg text-gray-800 mb-1 line-clamp-2" data-testid={`book-title-${book.id}`}>
            {book.title}
          </h3>
          <p className="text-sm text-gray-600" data-testid={`book-author-${book.id}`}>by {book.author}</p>
        </div>

        {book.description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-3" data-testid={`book-description-${book.id}`}>
            {book.description}
          </p>
        )}

        {/* Badges */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="category-badge" data-testid={`book-category-${book.id}`}>{book.category}</span>
          {book.is_read && <span className="read-badge" data-testid={`book-read-badge-${book.id}`}>Read</span>}
          {currentBorrower && (
            <span className="borrowed-badge" data-testid={`book-borrowed-badge-${book.id}`}>
              Borrowed by {currentBorrower.borrowed_by_username}
            </span>
          )}
        </div>

        {/* Added by */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
          <User size={14} />
          <span data-testid={`book-added-by-${book.id}`}>Added by {addedByUser?.username || "Unknown"}</span>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            data-testid={`toggle-read-status-${book.id}`}
            onClick={toggleReadStatus}
            className="flex-1 btn-secondary flex items-center justify-center gap-2 text-sm"
          >
            {book.is_read ? <CheckCircle size={16} /> : <Circle size={16} />}
            {book.is_read ? "Unread" : "Mark Read"}
          </Button>
          <Button
            data-testid={`borrow-button-${book.id}`}
            onClick={() => onBorrowClick(book)}
            className="flex-1 btn-primary text-sm"
          >
            Borrow
          </Button>
        </div>
      </div>
    </div>
  );
}
