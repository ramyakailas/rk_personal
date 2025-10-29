import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AcceptInvite({ setIsAuthenticated }) {
  const { token } = useParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    validateInvite();
  }, [token]);

  const validateInvite = async () => {
    try {
      const response = await api.get(`/invites/validate/${token}`);
      setEmail(response.data.email);
      setIsValid(true);
    } catch (error) {
      toast.error("Invalid or expired invitation");
      setTimeout(() => navigate("/"), 2000);
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/auth/accept-invite", {
        token,
        username: formData.username,
        password: formData.password,
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      toast.success("Welcome! Your account has been created.");
      setIsAuthenticated(true);
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.detail || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  if (validating) {
    return (
      <div className="auth-container">
        <div className="glass-effect rounded-2xl shadow-2xl p-8">
          <p className="text-center text-gray-600">Validating invitation...</p>
        </div>
      </div>
    );
  }

  if (!isValid) {
    return null;
  }

  return (
    <div className="auth-container" data-testid="accept-invite-page">
      <div className="glass-effect rounded-2xl shadow-2xl p-8 w-full max-w-md fade-in">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[#8b4513] mb-2" data-testid="invite-title">
            Join BookShelf Buddy
          </h1>
          <p className="text-gray-600 mb-4">You've been invited to join!</p>
          <p className="text-sm text-gray-500" data-testid="invite-email">Email: {email}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="invite-form">
          <div>
            <Label htmlFor="username" data-testid="invite-username-label">Choose a Username</Label>
            <Input
              id="username"
              data-testid="invite-username-input"
              className="input-field mt-2"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="password" data-testid="invite-password-label">Create a Password</Label>
            <Input
              id="password"
              type="password"
              data-testid="invite-password-input"
              className="input-field mt-2"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <Button
            type="submit"
            data-testid="invite-submit-button"
            className="btn-primary w-full"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>
      </div>
    </div>
  );
}
