import { useState } from "react";
import { api } from "@/App";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";

export default function AuthPage({ setIsAuthenticated }) {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const payload = isLogin
        ? { username: formData.username, password: formData.password }
        : formData;

      const response = await api.post(endpoint, payload);
      
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      
      toast.success(isLogin ? "Welcome back!" : "Account created successfully!");
      setIsAuthenticated(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" data-testid="auth-page">
      <div className="glass-effect rounded-2xl shadow-2xl p-8 w-full max-w-md fade-in">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[#8b4513] mb-2" data-testid="auth-title">
            BookShelf Buddy
          </h1>
          <p className="text-gray-600">Your personal library companion</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
          <div>
            <Label htmlFor="username" data-testid="username-label">Username</Label>
            <Input
              id="username"
              data-testid="username-input"
              className="input-field mt-2"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          {!isLogin && (
            <div>
              <Label htmlFor="email" data-testid="email-label">Email</Label>
              <Input
                id="email"
                type="email"
                data-testid="email-input"
                className="input-field mt-2"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          )}

          <div>
            <Label htmlFor="password" data-testid="password-label">Password</Label>
            <Input
              id="password"
              type="password"
              data-testid="password-input"
              className="input-field mt-2"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <Button
            type="submit"
            data-testid="auth-submit-button"
            className="btn-primary w-full"
            disabled={loading}
          >
            {loading ? "Processing..." : isLogin ? "Login" : "Register"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            data-testid="toggle-auth-mode"
            onClick={() => setIsLogin(!isLogin)}
            className="text-[#8b4513] hover:underline font-medium"
          >
            {isLogin ? "Need an account? Register" : "Already have an account? Login"}
          </button>
          
          {isLogin && (
            <div className="mt-3">
              <button
                data-testid="forgot-password-link"
                onClick={() => navigate("/forgot-password")}
                className="text-gray-600 hover:text-[#8b4513] hover:underline text-sm"
              >
                Forgot your password?
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
