import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { X, User, Mail, Calendar, UserCheck } from "lucide-react";

export default function FriendsModal({ onClose }) {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setCurrentUser(JSON.parse(userData));
    }
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const response = await api.get("/users");
      // Filter to show only friends (not self)
      const userData = JSON.parse(localStorage.getItem("user"));
      const friendsList = response.data.filter(
        (u) => u.id !== userData.id
      );
      setFriends(friendsList);
    } catch (error) {
      toast.error("Failed to fetch friends");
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
    <div className="modal-overlay" onClick={onClose} data-testid="friends-modal">
      <div className="modal-content max-w-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#8b4513]" data-testid="friends-modal-title">
              Friends List
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {friends.length} {friends.length === 1 ? "friend" : "friends"} in your library
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" data-testid="close-friends-modal">
            <X size={24} />
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Loading friends...</p>
          </div>
        ) : friends.length === 0 ? (
          <div className="text-center py-12" data-testid="no-friends-message">
            <UserCheck size={64} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No friends yet</h3>
            <p className="text-gray-600">Invite friends to share your book collection!</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="friends-list">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className="p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border-2 border-amber-100 hover:border-amber-200 transition-colors"
                data-testid={`friend-card-${friend.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#8b4513] to-[#cd853f] rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {friend.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-gray-800" data-testid={`friend-username-${friend.id}`}>
                          {friend.username}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail size={14} />
                          <span data-testid={`friend-email-${friend.id}`}>{friend.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <User size={14} />
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          friend.role === "owner" 
                            ? "bg-purple-100 text-purple-700" 
                            : "bg-blue-100 text-blue-700"
                        }`} data-testid={`friend-role-${friend.id}`}>
                          {friend.role === "owner" ? "Owner" : "Friend"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar size={14} />
                        <span data-testid={`friend-joined-${friend.id}`}>
                          Joined {formatDate(friend.created_at)}
                        </span>
                      </div>
                    </div>

                    {friend.created_by && currentUser && friend.created_by === currentUser.id && (
                      <div className="mt-2 text-xs text-green-600 font-medium">
                        ✓ Invited by you
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
