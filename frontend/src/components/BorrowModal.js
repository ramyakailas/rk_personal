import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, User, Calendar, BookOpen, CheckCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function BorrowModal({ book, onClose, onSuccess }) {
  const [borrowHistory, setBorrowHistory] = useState([]);
  const [currentBorrower, setCurrentBorrower] = useState(null);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [manualName, setManualName] = useState("");
  const [useManual, setUseManual] = useState(false);

  useEffect(() => {
    fetchBorrowData();
    fetchUsers();
  }, [book.id]);

  const fetchUsers = async () => {
    try {
      const response = await api.get("/users");
      // Filter out current user
      const currentUser = JSON.parse(localStorage.getItem("user"));
      const otherUsers = response.data.filter(u => u.id !== currentUser.id);
      setUsers(otherUsers);
    } catch (error) {
      console.error("Failed to fetch users");
    }
  };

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

  const handleLendBook = async () => {
    if (!useManual && !selectedUser) {
      toast.error("Please select a person");
      return;
    }
    
    if (useManual && !manualName.trim()) {
      toast.error("Please enter a name");
      return;
    }

    setLoading(true);
    try {
      if (useManual) {
        // Create manual borrow record
        await api.post("/books/borrow-manual", {
          book_id: book.id,
          borrower_name: manualName.trim()
        });
      } else {
        await api.post(`/books/${book.id}/borrow`);
      }
      
      toast.success(`Book lent successfully!`);
      setManualName("");
      setSelectedUser("");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to lend book");
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async () => {
    setLoading(true);
    try {
      await api.patch(`/books/${book.id}/return`);
      toast.success("Book marked as returned!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to mark as returned");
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
      <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#8b4513]" data-testid="borrow-modal-title">
              Lending Tracker
            </h2>
            <p className="text-sm text-gray-600 mt-1">{book.title}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" data-testid="close-borrow-modal">
            <X size={24} />
          </button>
        </div>

        {/* Current Status */}
        <div className="mb-6 p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border-2 border-amber-200">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={20} className="text-[#8b4513]" />
            <h3 className="font-semibold text-gray-800">Current Status</h3>
          </div>
          
          {currentBorrower ? (
            <div className="space-y-3" data-testid="current-borrower-info">
              <div className="bg-white/60 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <User size={18} className="text-[#8b4513]" />
                  <span className="font-semibold text-gray-800" data-testid="current-borrower-name">
                    {currentBorrower.borrowed_by_username}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} />
                  <span data-testid="borrow-date">Borrowed on {formatDate(currentBorrower.borrowed_at)}</span>
                </div>
              </div>
              <Button
                data-testid="return-book-button"
                onClick={handleReturnBook}
                className="btn-primary w-full flex items-center justify-center gap-2"
                disabled={loading}
              >
                <CheckCircle size={18} />
                {loading ? "Processing..." : "Mark as Returned"}
              </Button>
            </div>
          ) : (
            <div data-testid="book-available-info">
              <p className="text-green-700 font-medium mb-4 flex items-center gap-2">
                <CheckCircle size={18} />
                Available - Not currently lent out
              </p>
              
              {/* Lend Book Form */}
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">Lend to:</Label>
                  <div className="flex gap-2 mb-3">
                    <Button
                      type="button"
                      onClick={() => setUseManual(false)}
                      className={`flex-1 ${!useManual ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Select Friend
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setUseManual(true)}
                      className={`flex-1 ${useManual ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Enter Name
                    </Button>
                  </div>
                  
                  {useManual ? (
                    <Input
                      data-testid="manual-borrower-input"
                      placeholder="Enter person's name..."
                      className="input-field"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                    />
                  ) : (
                    <Select value={selectedUser} onValueChange={setSelectedUser}>
                      <SelectTrigger className="input-field" data-testid="borrower-select">
                        <SelectValue placeholder="Select a friend..." />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.username} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                
                <Button
                  data-testid="lend-book-button"
                  onClick={handleLendBook}
                  className="btn-primary w-full"
                  disabled={loading || (!useManual && !selectedUser) || (useManual && !manualName.trim())}
                >
                  {loading ? "Recording..." : "Record Lending"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Lending History */}
        {borrowHistory.length > 0 && (
          <div data-testid="borrow-history">
            <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
              <Calendar size={18} className="text-[#8b4513]" />
              Lending History
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {borrowHistory.map((record) => (
                <div
                  key={record.id}
                  className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                  data-testid={`history-record-${record.id}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-medium text-gray-800" data-testid={`history-borrower-${record.id}`}>
                        {record.borrowed_by_username}
                      </p>
                      <p className="text-sm text-gray-600 mt-1" data-testid={`history-dates-${record.id}`}>
                        Borrowed: {formatDate(record.borrowed_at)}
                      </p>
                      {record.returned_at && (
                        <p className="text-sm text-green-600" data-testid={`history-return-date-${record.id}`}>
                          Returned: {formatDate(record.returned_at)}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-medium ${
                        record.status === "borrowed"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-green-100 text-green-700"
                      }`}
                      data-testid={`history-status-${record.id}`}
                    >
                      {record.status === "borrowed" ? "Out" : "Returned"}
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
