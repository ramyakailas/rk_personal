import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, Circle, User, Trash2, Edit2 } from "lucide-react";

export default function BookCard({ book, onRefresh, onBorrowClick, users }) {
  const [currentBorrower, setCurrentBorrower] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: book.title,
    author: book.author,
    category: book.category,
    cover_image: book.cover_image || "",
    owned: book.owned !== false  // Default to true if undefined
  });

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
      // Cycle through: no status -> reading -> read -> no status
      const currentStatus = book.reading_status || (book.is_read ? "read" : "none");
      let nextStatus;
      
      if (currentStatus === "none" || currentStatus === "unread") {
        nextStatus = "reading";
      } else if (currentStatus === "reading") {
        nextStatus = "read";
      } else {
        nextStatus = "unread"; // Back to no badge shown
      }
      
      await api.patch(`/books/${book.id}/read-status`, {
        reading_status: nextStatus,
      });
      
      const statusMessages = {
        unread: "Reading status cleared",
        reading: "Started reading! 📖",
        read: "Marked as read! ✓"
      };
      
      toast.success(statusMessages[nextStatus]);
      onRefresh();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const getStatusBadge = () => {
    const status = book.reading_status || (book.is_read ? "read" : "unread");
    
    // Only show badges for "reading" and "read", not for "unread"
    const statusConfig = {
      reading: {
        label: "◐ Reading",
        className: "bg-gradient-to-r from-orange-500 to-yellow-500 text-white",
        title: "Mark as read",
        show: true
      },
      read: {
        label: "✓ Read",
        className: "bg-gradient-to-r from-green-600 to-green-500 text-white",
        title: "Clear reading status",
        show: true
      },
      unread: {
        label: "Start Reading",
        className: "bg-gray-600 text-white",
        title: "Mark as reading",
        show: false  // Don't show badge for unread
      }
    };
    
    return statusConfig[status] || statusConfig.unread;
  };

  const handleDeleteBook = async () => {
    try {
      await api.delete(`/books/${book.id}`);
      toast.success("Book deleted from your library");
      setShowDetails(false);
      setShowDeleteConfirm(false);
      onRefresh();
    } catch (error) {
      toast.error("Failed to delete book");
    }
  };

  const handleUpdateBook = async () => {
    try {
      await api.patch(`/books/${book.id}`, editData);
      toast.success("Book updated successfully!");
      setIsEditing(false);
      setShowDetails(false);
      onRefresh();
    } catch (error) {
      toast.error("Failed to update book");
    }
  };

  const statusBadge = getStatusBadge();

  const addedByUser = users.find((u) => u.id === book.added_by);

  return (
    <div 
      className="book-spine-card group cursor-pointer" 
      data-testid={`book-card-${book.id}`}
      onClick={() => setShowDetails(true)}
      style={{ opacity: book.owned === false ? 0.7 : 1 }}
    >
      {/* Book Spine View */}
      <div className="relative h-80 w-full rounded-lg shadow-xl overflow-hidden transform transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl">
        {book.cover_image ? (
          <div className="h-full w-full relative">
            <img
              src={book.cover_image}
              alt={book.title}
              className="h-full w-full object-cover"
              data-testid={`book-cover-${book.id}`}
              onError={(e) => {
                // If image fails to load, hide it and show placeholder
                e.target.style.display = 'none';
                e.target.nextElementSibling.style.display = 'flex';
              }}
            />
            {/* Fallback placeholder (hidden by default) */}
            <div 
              className="h-full w-full bg-gradient-to-br from-[#8b4513] to-[#cd853f] flex flex-col items-center justify-center p-4 text-white"
              style={{ display: 'none' }}
            >
              <div className="text-6xl mb-3">📚</div>
              <h3 className="font-bold text-center text-lg mb-1 line-clamp-3">{book.title}</h3>
              <p className="text-sm text-center opacity-90">{book.author}</p>
            </div>
            {/* Overlay with book info on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
              <h3 className="text-white font-bold text-lg mb-1 line-clamp-2">{book.title}</h3>
              <p className="text-white/90 text-sm">{book.author}</p>
            </div>
          </div>
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#8b4513] to-[#cd853f] flex flex-col items-center justify-center p-4 text-white">
            <div className="text-6xl mb-3">📚</div>
            <h3 className="font-bold text-center text-lg mb-1 line-clamp-3">{book.title}</h3>
            <p className="text-sm text-center opacity-90">{book.author}</p>
          </div>
        )}
        
        {/* Status badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          {/* Ownership Badge */}
          {book.owned === false ? (
            <span className="bg-gradient-to-r from-blue-600 to-blue-500 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg" data-testid={`book-read-only-badge-${book.id}`}>
              📖 Read Only
            </span>
          ) : (
            <span className="bg-gradient-to-r from-green-600 to-green-500 text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg" data-testid={`book-owned-badge-${book.id}`}>
              ✓ Owned
            </span>
          )}
          
          {/* Reading Status Toggle - Only show badge if reading or read */}
          {statusBadge.show && (
            <button
              onClick={(e) => { e.stopPropagation(); toggleReadStatus(); }}
              className={`${statusBadge.className} px-3 py-1 rounded-full text-xs font-medium shadow-lg cursor-pointer hover:scale-110 transition-transform`}
              data-testid={`quick-toggle-read-${book.id}`}
              title={statusBadge.title}
            >
              {statusBadge.label}
            </button>
          )}
          
          {/* Click to add status for unread books */}
          {!statusBadge.show && (
            <button
              onClick={(e) => { e.stopPropagation(); toggleReadStatus(); }}
              className="bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-medium shadow-lg cursor-pointer hover:scale-110 transition-all border border-white/30"
              data-testid={`quick-toggle-read-${book.id}`}
              title={statusBadge.title}
            >
              + Add Status
            </button>
          )}
          
          {currentBorrower && (
            <span className="borrowed-badge shadow-lg" data-testid={`book-borrowed-badge-${book.id}`}>
              Borrowed
            </span>
          )}
        </div>
        
        {/* Category badge at bottom */}
        <div className="absolute bottom-3 left-3">
          <span className="category-badge shadow-lg" data-testid={`book-category-${book.id}`}>
            {book.category}
          </span>
        </div>
      </div>

      {/* Details Modal */}
      {showDetails && (
        <div className="modal-overlay" onClick={(e) => { e.stopPropagation(); setShowDetails(false); }}>
          <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-6">
              {/* Book Cover */}
              <div className="w-48 flex-shrink-0">
                {book.cover_image ? (
                  <img
                    src={book.cover_image}
                    alt={book.title}
                    className="w-full rounded-lg shadow-2xl"
                  />
                ) : (
                  <div className="w-full h-72 bg-gradient-to-br from-[#8b4513] to-[#cd853f] rounded-lg flex items-center justify-center text-white text-6xl">
                    📚
                  </div>
                )}
              </div>

              {/* Book Info */}
              <div className="flex-1">
                {!isEditing ? (
                  <>
                    <div className="flex items-start justify-between mb-2">
                      <h2 className="text-3xl font-bold text-[#8b4513]" data-testid={`book-title-${book.id}`}>
                        {book.title}
                      </h2>
                      <Button
                        onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
                        className="btn-secondary flex items-center gap-2 text-sm"
                        data-testid={`edit-book-${book.id}`}
                      >
                        <Edit2 size={16} />
                        Edit
                      </Button>
                    </div>
                    <p className="text-xl text-gray-600 mb-4" data-testid={`book-author-${book.id}`}>
                      by {book.author}
                    </p>
                  </>
                ) : (
                  <div className="space-y-4 mb-4">
                    <div>
                      <Label>Title</Label>
                      <Input
                        value={editData.title}
                        onChange={(e) => setEditData({...editData, title: e.target.value})}
                        className="input-field mt-1"
                      />
                    </div>
                    <div>
                      <Label>Author</Label>
                      <Input
                        value={editData.author}
                        onChange={(e) => setEditData({...editData, author: e.target.value})}
                        className="input-field mt-1"
                      />
                    </div>
                    <div>
                      <Label>Category</Label>
                      <Input
                        value={editData.category}
                        onChange={(e) => setEditData({...editData, category: e.target.value})}
                        className="input-field mt-1"
                        placeholder="e.g., Fiction, Science, Biography"
                      />
                    </div>
                    <div>
                      <Label>Cover Image URL (optional)</Label>
                      <Input
                        value={editData.cover_image}
                        onChange={(e) => setEditData({...editData, cover_image: e.target.value})}
                        className="input-field mt-1"
                        placeholder="https://example.com/cover.jpg"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        You can find book covers on Google Images or Amazon
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={`owned-${book.id}`}
                          checked={editData.owned}
                          onChange={(e) => setEditData({...editData, owned: e.target.checked})}
                          className="w-4 h-4 text-[#8b4513] border-gray-300 rounded focus:ring-[#8b4513]"
                        />
                        <Label htmlFor={`owned-${book.id}`} className="cursor-pointer">
                          I own this book physically
                        </Label>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Uncheck for books you've read but don't own (no lending option)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={(e) => { e.stopPropagation(); handleUpdateBook(); }}
                        className="btn-primary"
                      >
                        Save Changes
                      </Button>
                      <Button
                        onClick={(e) => { e.stopPropagation(); setIsEditing(false); setEditData({title: book.title, author: book.author, category: book.category, cover_image: book.cover_image || ""}); }}
                        className="btn-secondary"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {book.description && (
                  <p className="text-sm text-gray-600 mb-4" data-testid={`book-description-${book.id}`}>
                    {book.description}
                  </p>
                )}

                {/* Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="category-badge">{book.category}</span>
                  <span className={`${statusBadge.className} px-3 py-1 rounded-full text-xs font-medium`}>
                    {statusBadge.label}
                  </span>
                  {currentBorrower && (
                    <span className="borrowed-badge">
                      Borrowed by {currentBorrower.borrowed_by_username}
                    </span>
                  )}
                </div>

                {/* Added by */}
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                  <User size={16} />
                  <span data-testid={`book-added-by-${book.id}`}>
                    Added by {addedByUser?.username || "Unknown"}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <Button
                    data-testid={`toggle-read-status-${book.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleReadStatus(); }}
                    className="flex-1 btn-secondary flex items-center justify-center gap-2"
                  >
                    {!statusBadge.show && <Circle size={18} />}
                    {statusBadge.label === "◐ Reading" && "📖"}
                    {statusBadge.label === "✓ Read" && <CheckCircle size={18} />}
                    {statusBadge.show ? "Change Status" : "Start Reading"}
                  </Button>
                  {(book.owned !== false) && (
                    <Button
                      data-testid={`borrow-button-${book.id}`}
                      onClick={(e) => { e.stopPropagation(); setShowDetails(false); onBorrowClick(book); }}
                      className="flex-1 btn-primary"
                    >
                      Manage Borrowing
                    </Button>
                  )}
                </div>

                {/* Delete Button */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  {!showDeleteConfirm ? (
                    <Button
                      data-testid={`delete-book-button-${book.id}`}
                      onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(true); }}
                      className="w-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-2"
                    >
                      <Trash2 size={18} />
                      Delete Book
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm text-red-600 font-medium text-center">
                        Are you sure? This will permanently delete this book and all lending records.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          data-testid={`confirm-delete-${book.id}`}
                          onClick={(e) => { e.stopPropagation(); handleDeleteBook(); }}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                        >
                          Yes, Delete
                        </Button>
                        <Button
                          data-testid={`cancel-delete-${book.id}`}
                          onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(false); }}
                          className="flex-1 btn-secondary"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
