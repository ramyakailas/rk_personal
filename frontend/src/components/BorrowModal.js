import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { X, User, Calendar } from "lucide-react";

export default function BorrowModal({ book, onClose, onSuccess }) {
  const [borrowHistory, setBorrowHistory] = useState([]);
  const [currentBorrower, setCurrentBorrower] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBorrowData();
  }, [book.id]);

  const fetchBorrowData = async () => {
    try {
      const [historyRes, currentRes] = await Promise.all([
        api.get(`/books/${book.id}/borrow-history`),
        api.get(`/books/${book.id}/current-borrower`),
      ]);
      setBorrowHistory(historyRes.data);
      setCurrentBorrower(currentRes.data);
    } catch (error) {
      console.error("Failed to fetch borrow data");
    }
  };

  const handleBorrow = async () => {
    setLoading(true);
    try {
      await api.post(`/books/${book.id}/borrow`);
      toast.success("Book borrowed successfully!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to borrow book");
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = async () => {
    setLoading(true);
    try {
      await api.patch(`/books/${book.id}/return`);
      toast.success("Book returned successfully!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to return book");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="borrow-modal">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-[#8b4513]" data-testid="borrow-modal-title">
            Borrow: {book.title}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" data-testid="close-borrow-modal">
            <X size={24} />
          </button>
        </div>

        {/* Current Status */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold mb-3">Current Status</h3>
          {currentBorrower ? (
            <div className="space-y-2" data-testid="current-borrower-info">
              <div className="flex items-center gap-2">
                <User size={18} className="text-gray-600" />
                <span data-testid="current-borrower-name">Borrowed by: <strong>{currentBorrower.borrowed_by_username}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-gray-600" />
                <span data-testid="borrow-date">Since: {formatDate(currentBorrower.borrowed_at)}</span>
              </div>
              <Button
                data-testid="return-book-button"
                onClick={handleReturn}
                className="btn-primary w-full mt-3"
                disabled={loading}
              >
                {loading ? "Returning..." : "Return Book"}
              </Button>
            </div>
          ) : (
            <div data-testid="book-available-info">
              <p className="text-green-600 font-medium mb-3">✓ Available for borrowing</p>
              <Button
                data-testid="borrow-book-button"
                onClick={handleBorrow}
                className="btn-primary w-full"
                disabled={loading}
              >
                {loading ? "Borrowing..." : "Borrow This Book"}
              </Button>
            </div>
          )}
        </div>

        {/* Borrow History */}
        {borrowHistory.length > 0 && (
          <div data-testid="borrow-history">
            <h3 className="font-semibold mb-3">Borrow History</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {borrowHistory.map((record) => (
                <div
                  key={record.id}
                  className="p-3 bg-gray-50 rounded-lg"
                  data-testid={`history-record-${record.id}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium" data-testid={`history-borrower-${record.id}`}>
                        {record.borrowed_by_username}
                      </p>
                      <p className="text-sm text-gray-600" data-testid={`history-dates-${record.id}`}>
                        Borrowed: {formatDate(record.borrowed_at)}
                      </p>
                      {record.returned_at && (
                        <p className="text-sm text-gray-600" data-testid={`history-return-date-${record.id}`}>
                          Returned: {formatDate(record.returned_at)}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        record.status === "borrowed"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-green-100 text-green-700"
                      }`}
                      data-testid={`history-status-${record.id}`}
                    >
                      {record.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
