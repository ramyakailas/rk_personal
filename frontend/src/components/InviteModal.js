import { useState, useEffect } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Copy, Mail } from "lucide-react";

export default function InviteModal({ onClose }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [invites, setInvites] = useState([]);

  useEffect(() => {
    fetchInvites();
  }, []);

  const fetchInvites = async () => {
    try {
      const response = await api.get("/invites");
      setInvites(response.data);
    } catch (error) {
      console.error("Failed to fetch invites");
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/invites", { email });
      const inviteLink = `${window.location.origin}/invite/${response.data.token}`;
      
      // Try to copy to clipboard
      try {
        await navigator.clipboard.writeText(inviteLink);
        toast.success("Invitation created! Link copied to clipboard.");
      } catch (clipboardError) {
        // Fallback if clipboard fails
        toast.success(`Invitation created! Link: ${inviteLink}`);
      }
      
      setEmail("");
      fetchInvites();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to send invitation");
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = async (token) => {
    const inviteLink = `${window.location.origin}/invite/${token}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      toast.success("Invite link copied to clipboard!");
    } catch (error) {
      // Fallback: show link in toast
      toast.success(`Link: ${inviteLink}`, { duration: 10000 });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} data-testid="invite-modal">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-[#8b4513]" data-testid="invite-modal-title">Invite Friends</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" data-testid="close-invite-modal">
            <X size={24} />
          </button>
        </div>

        {/* Send Invite Form */}
        <form onSubmit={handleSendInvite} className="mb-8">
          <Label htmlFor="email" data-testid="invite-email-label">Friend's Email</Label>
          <div className="flex gap-2 mt-2">
            <Input
              id="email"
              type="email"
              data-testid="invite-email-input"
              placeholder="friend@example.com"
              className="input-field flex-1"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button
              type="submit"
              data-testid="send-invite-button"
              className="btn-primary flex items-center gap-2"
              disabled={loading}
            >
              <Mail size={18} />
              {loading ? "Sending..." : "Send Invite"}
            </Button>
          </div>
          <p className="text-sm text-gray-600 mt-2">The invite link will be copied to your clipboard to share.</p>
        </form>

        {/* Pending Invites */}
        {invites.length > 0 && (
          <div data-testid="pending-invites-list">
            <h3 className="font-semibold text-lg mb-3">Pending Invitations</h3>
            <div className="space-y-2">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                  data-testid={`invite-item-${invite.id}`}
                >
                  <div>
                    <p className="font-medium" data-testid={`invite-email-${invite.id}`}>{invite.email}</p>
                    <p className="text-xs text-gray-500">
                      Status: <span className={invite.status === "pending" ? "text-orange-600" : "text-green-600"} data-testid={`invite-status-${invite.id}`}>
                        {invite.status}
                      </span>
                    </p>
                  </div>
                  {invite.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        data-testid={`copy-invite-link-${invite.id}`}
                        onClick={() => copyInviteLink(invite.token)}
                        className="btn-secondary flex items-center gap-2 text-sm"
                      >
                        <Copy size={16} />
                        Copy Link
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
