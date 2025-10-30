import { useState } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLink, setResetLink] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/auth/forgot-password", { email });
      
      // Generate reset link
      const link = `${window.location.origin}/reset-password/${response.data.token}`;
      setResetLink(link);
      
      toast.success("Password reset link generated!");
    } catch (error) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(resetLink);
      toast.success("Link copied to clipboard!");
    } catch (error) {
      toast.info(`Link: ${resetLink}`, { duration: 10000 });
    }
  };

  return (
    <div className="auth-container" data-testid="forgot-password-page">
      <div className="glass-effect rounded-2xl shadow-2xl p-8 w-full max-w-md fade-in">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-[#8b4513] hover:underline mb-6"
          data-testid="back-to-login"
        >
          <ArrowLeft size={18} />
          Back to Login
        </button>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[#8b4513] mb-2" data-testid="forgot-password-title">
            Forgot Password?
          </h1>
          <p className="text-gray-600">Enter your email to reset your password</p>
        </div>

        {!resetLink ? (
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="forgot-password-form">
            <div>
              <Label htmlFor="email" data-testid="email-label">Email Address</Label>
              <Input
                id="email"
                type="email"
                data-testid="email-input"
                className="input-field mt-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
              />
            </div>

            <Button
              type="submit"
              data-testid="submit-button"
              className="btn-primary w-full flex items-center justify-center gap-2"
              disabled={loading}
            >
              <Mail size={18} />
              {loading ? "Processing..." : "Get Reset Link"}
            </Button>
          </form>
        ) : (
          <div className="space-y-4" data-testid="reset-link-display">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium mb-2">✓ Reset link generated!</p>
              <p className="text-sm text-gray-600 mb-3">
                Copy and use this link to reset your password:
              </p>
              <div className="bg-white p-3 rounded border border-gray-200 break-all text-sm text-gray-700 mb-3">
                {resetLink}
              </div>
              <Button
                onClick={copyLink}
                className="btn-primary w-full"
                data-testid="copy-link-button"
              >
                Copy Link
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center">
              Link expires in 1 hour
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
