import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, Users, LogOut, Plus, Search } from "lucide-react";
import BookCard from "@/components/BookCard";
import AddBookModal from "@/components/AddBookModal";
import InviteModal from "@/components/InviteModal";
import BorrowModal from "@/components/BorrowModal";
import FriendsModal from "@/components/FriendsModal";

export default function Dashboard({ setIsAuthenticated }) {
  const [user, setUser] = useState(null);
  const [books, setBooks] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddBook, setShowAddBook] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showBorrow, setShowBorrow] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [users, setUsers] = useState([]);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddResults, setQuickAddResults] = useState([]);
  const [searchingBooks, setSearchingBooks] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchBooks();
    fetchCategories();
    fetchUsers();
  }, []);

  useEffect(() => {
    filterBooks();
  }, [books, selectedCategory, searchTerm]);

  useEffect(() => {
    // Close quick add dropdown when clicking outside
    const handleClickOutside = (e) => {
      if (showQuickAdd && !e.target.closest('.quick-add-dropdown') && !e.target.closest('[data-testid="search-books-input"]')) {
        setShowQuickAdd(false);
        setQuickAddResults([]);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showQuickAdd]);

  const fetchBooks = async () => {
    try {
      const response = await api.get("/books");
      setBooks(response.data);
    } catch (error) {
      toast.error("Failed to fetch books");
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/books/categories");
      setCategories(response.data);
    } catch (error) {
      console.error("Failed to fetch categories");
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get("/users");
      setUsers(response.data);
    } catch (error) {
      console.error("Failed to fetch users");
    }
  };

  const filterBooks = () => {
    let filtered = books;

    if (selectedCategory !== "all") {
      filtered = filtered.filter((book) => book.category === selectedCategory);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (book) =>
          book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          book.author.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredBooks(filtered);
    
    // If no results in library and search term exists (at least 3 chars), show option to search online
    if (filtered.length === 0 && searchTerm.trim().length >= 3) {
      setShowQuickAdd(true);
    } else {
      setShowQuickAdd(false);
      setQuickAddResults([]);
    }
  };

  const searchOnlineBooks = async () => {
    if (!searchTerm.trim()) return;
    
    setSearchingBooks(true);
    try {
      const response = await api.get(`/books/search?q=${encodeURIComponent(searchTerm)}`);
      setQuickAddResults(response.data);
    } catch (error) {
      toast.error("Failed to search books");
    } finally {
      setSearchingBooks(false);
    }
  };

  const handleQuickAddBook = async (book, e) => {
    e.stopPropagation();
    
    try {
      // Use category from search result if available, otherwise leave empty for later
      let category = "";
      
      if (book.categories && book.categories.length > 0) {
        category = book.categories[0]; // Use first category from search
      } else {
        category = "Uncategorized"; // Default placeholder - can be changed later
      }
      
      // Ask if they own the book
      const ownBook = window.confirm("Do you physically own this book?\n\nClick 'OK' if you own it (can lend to friends)\nClick 'Cancel' if you've just read it (read-only tracking)");
      
      toast.info("Adding book...");
      
      await api.post("/books", {
        google_book_id: book.id,
        title: book.title,
        author: book.authors.join(", "),
        description: book.description,
        cover_image: book.thumbnail,
        category: category,
        owned: ownBook
      });
      
      const ownershipMsg = ownBook ? "added to your collection" : "added to your reading history";
      toast.success(`Book ${ownershipMsg}! You can edit details anytime.`);
      
      // Reset everything
      setSearchTerm("");
      setShowQuickAdd(false);
      setQuickAddResults([]);
      
      // Refresh books
      await fetchBooks();
      await fetchCategories();
    } catch (error) {
      console.error("Error adding book:", error);
      toast.error(error.response?.data?.detail || "Failed to add book");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsAuthenticated(false);
    toast.success("Logged out successfully");
  };

  const handleBookAdded = () => {
    fetchBooks();
    fetchCategories();
    setShowAddBook(false);
  };

  const handleBorrowClick = (book) => {
    setSelectedBook(book);
    setShowBorrow(true);
  };

  const handleBorrowUpdate = () => {
    fetchBooks();
    setShowBorrow(false);
    setSelectedBook(null);
  };

  return (
    <div className="min-h-screen" data-testid="dashboard-page">
      {/* Header */}
      <div className="dashboard-header">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <BookOpen size={32} />
            <div>
              <h1 className="text-3xl font-bold" data-testid="dashboard-title">BookShelf Buddy</h1>
              <p className="text-sm opacity-90" data-testid="user-welcome">Welcome, {user?.username}!</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              data-testid="add-book-button"
              onClick={() => setShowAddBook(true)}
              className="btn-secondary flex items-center gap-2"
            >
              <Plus size={18} />
              Add Book
            </Button>
            {user?.role === "owner" && (
              <Button
                data-testid="invite-friends-button"
                onClick={() => setShowInvite(true)}
                className="btn-secondary flex items-center gap-2"
              >
                <Users size={18} />
                Invite Friends
              </Button>
            )}
            <Button
              data-testid="logout-button"
              onClick={handleLogout}
              className="btn-secondary flex items-center gap-2"
            >
              <LogOut size={18} />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Search and Filters */}
        <div className="glass-effect rounded-xl p-6 mb-8 fade-in" style={{ marginBottom: showQuickAdd ? '400px' : '2rem' }}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none z-20">
                <Search className="text-gray-400" size={20} />
              </div>
              <Input
                data-testid="search-books-input"
                placeholder="Search your library or find new books to add..."
                className="w-full pl-12 pr-4 py-2 border-2 border-[#d4c5a9] rounded-lg focus:outline-none focus:border-[#8b4513] focus:ring-2 focus:ring-[#8b4513]/20 transition-all"
                style={{ paddingLeft: '2.75rem' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              
              {/* Quick Add Dropdown */}
              {showQuickAdd && (
                <div className="quick-add-dropdown absolute top-full mt-2 left-0 right-0 bg-white rounded-xl shadow-2xl border-2 border-[#8b4513] p-4 z-50" style={{ maxWidth: '100%' }}>
                  <button
                    onClick={() => {
                      setShowQuickAdd(false);
                      setQuickAddResults([]);
                      setSearchTerm("");
                    }}
                    className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-xl font-bold w-6 h-6 flex items-center justify-center"
                    aria-label="Close"
                    data-testid="close-quick-add"
                  >
                    ✕
                  </button>
                  
                  <div className="mb-3">
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>"{searchTerm}"</strong> not found in your library. Search online?
                    </p>
                    <Button
                      onClick={searchOnlineBooks}
                      className="btn-primary w-full"
                      disabled={searchingBooks}
                      data-testid="search-online-button"
                    >
                      {searchingBooks ? "Searching..." : "🔍 Search Open Library"}
                    </Button>
                  </div>
                  
                  {quickAddResults.length > 0 && (
                    <div className="border-t pt-3 max-h-80 overflow-y-auto">
                      <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>Found {quickAddResults.length} books - Click to add:</span>
                      </p>
                      {quickAddResults.map((book) => (
                        <button
                          key={book.id}
                          type="button"
                          className="w-full flex gap-3 p-3 mb-2 hover:bg-amber-50 rounded-lg cursor-pointer border border-gray-200 hover:border-[#8b4513] transition-all hover:shadow-md text-left"
                          onClick={(e) => handleQuickAddBook(book, e)}
                          data-testid={`quick-add-result-${book.id}`}
                        >
                          {book.thumbnail ? (
                            <img src={book.thumbnail} alt={book.title} className="w-12 h-16 object-cover rounded shadow flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-16 bg-gradient-to-br from-[#8b4513] to-[#cd853f] rounded flex items-center justify-center text-white text-xs flex-shrink-0">
                              📚
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm text-gray-800 line-clamp-2">{book.title}</h4>
                            <p className="text-xs text-gray-600 mt-1">{book.authors.join(", ")}</p>
                            {book.categories && book.categories.length > 0 && (
                              <p className="text-xs text-gray-500 mt-1">Category: {book.categories[0]}</p>
                            )}
                            <p className="text-xs text-[#8b4513] font-medium mt-2">✚ Click to add</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button
                data-testid="filter-all"
                onClick={() => setSelectedCategory("all")}
                className={`${
                  selectedCategory === "all" ? "btn-primary" : "btn-secondary"
                } transition-all`}
              >
                All Books
              </Button>
              {categories.map((category) => (
                <Button
                  key={category}
                  data-testid={`filter-${category.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => setSelectedCategory(category)}
                  className={`${
                    selectedCategory === category ? "btn-primary" : "btn-secondary"
                  } transition-all`}
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="glass-effect rounded-xl p-6 fade-in">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Books</h3>
            <p className="text-4xl font-bold text-[#8b4513]" data-testid="total-books-count">{books.length}</p>
          </div>
          <div className="glass-effect rounded-xl p-6 fade-in">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Books Read</h3>
            <p className="text-4xl font-bold text-[#2e7d32]" data-testid="read-books-count">
              {books.filter((b) => b.is_read || b.reading_status === "read").length}
            </p>
          </div>
          <div 
            className="glass-effect rounded-xl p-6 fade-in cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => setShowFriends(true)}
            data-testid="friends-card"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-2">Friends</h3>
                <p className="text-4xl font-bold text-[#1976d2]" data-testid="friends-count">
                  {users.filter((u) => u.role === "friend").length}
                </p>
              </div>
              <Users size={32} className="text-[#1976d2] opacity-50" />
            </div>
            <p className="text-xs text-gray-500 mt-2">Click to view all friends</p>
          </div>
        </div>

        {/* Book Grid */}
        <div className="bookshelf-container">
          {filteredBooks.length === 0 ? (
            <div className="text-center py-12" data-testid="no-books-message">
              <BookOpen size={64} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">Your bookshelf is empty</h3>
              <p className="text-gray-600 mb-4">Start building your library by adding books!</p>
              <Button onClick={() => setShowAddBook(true)} className="btn-primary">
                Add Your First Book
              </Button>
            </div>
          ) : (
            <div data-testid="books-grid">
              <div className="bookshelf-section">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 px-4">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onRefresh={fetchBooks}
                      onBorrowClick={handleBorrowClick}
                      users={users}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showAddBook && <AddBookModal onClose={() => setShowAddBook(false)} onSuccess={handleBookAdded} />}
      {showInvite && <InviteModal onClose={() => setShowInvite(false)} />}
      {showBorrow && selectedBook && (
        <BorrowModal book={selectedBook} onClose={() => setShowBorrow(false)} onSuccess={handleBorrowUpdate} />
      )}
      {showFriends && <FriendsModal onClose={() => setShowFriends(false)} />}
    </div>
  );
}
