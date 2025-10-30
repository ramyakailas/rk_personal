import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await api.get(`/auth/validate-reset-token/${token}`);
      setEmail(response.data.email);
      setIsValid(true);
    } catch (error) {
      toast.error("Invalid or expired reset link");
      setTimeout(() => navigate("/"), 2000);
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/reset-password", {
        token,
        new_password: formData.password,
      });

      toast.success("Password reset successful! Redirecting to login...");
      setTimeout(() => navigate("/"), 2000);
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
          <p className="text-center text-gray-600">Validating reset link...</p>
        </div>
      </div>
    );
  }

  if (!isValid) {
    return null;
  }

  return (
    <div className="auth-container" data-testid="reset-password-page">
      <div className="glass-effect rounded-2xl shadow-2xl p-8 w-full max-w-md fade-in">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[#8b4513] mb-2" data-testid="reset-password-title">
            Reset Password
          </h1>
          <p className="text-gray-600 mb-4">Enter your new password</p>
          <p className="text-sm text-gray-500" data-testid="reset-email">For: {email}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="reset-password-form">
          <div>
            <Label htmlFor="password" data-testid="password-label">New Password</Label>
            <Input
              id="password"
              type="password"
              data-testid="password-input"
              className="input-field mt-2"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              minLength={6}
              placeholder="At least 6 characters"
            />
          </div>

          <div>
            <Label htmlFor="confirmPassword" data-testid="confirm-password-label">
              Confirm New Password
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              data-testid="confirm-password-input"
              className="input-field mt-2"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              required
              minLength={6}
              placeholder="Re-enter your password"
            />
          </div>

          <Button
            type="submit"
            data-testid="submit-button"
            className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={loading}
          >
            <Lock size={18} />
            {loading ? "Resetting..." : "Reset Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
