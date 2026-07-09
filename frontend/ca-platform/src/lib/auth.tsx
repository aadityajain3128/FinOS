import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";
import { User, LoginInput, RegisterInput, useLogin, useRegister, useGetMe, setAuthTokenGetter, getGetMeQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

// Wire auth token into every API call globally
setAuthTokenGetter(() => localStorage.getItem("ca_token"));

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginInput) => void;
  register: (data: RegisterInput) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("ca_token"));
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: user, isLoading: isUserLoading, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: !!token,
      retry: false,
    }
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("ca_token");
      setToken(null);
      setLocation("/");
    }
  }, [isError, setLocation]);

  const handleLogin = (data: LoginInput) => {
    loginMutation.mutate({ data }, {
      onSuccess: (res) => {
        localStorage.setItem("ca_token", res.token);
        setToken(res.token);
        toast({ title: "Logged in successfully" });
        setLocation("/dashboard");
      },
      onError: (err: any) => {
        toast({ title: "Login failed", description: err.message || "An error occurred", variant: "destructive" });
      }
    });
  };

  const handleRegister = (data: RegisterInput) => {
    registerMutation.mutate({ data }, {
      onSuccess: (res) => {
        localStorage.setItem("ca_token", res.token);
        setToken(res.token);
        toast({ title: "Registered successfully" });
        setLocation("/dashboard");
      },
      onError: (err: any) => {
        toast({ title: "Registration failed", description: err.message || "An error occurred", variant: "destructive" });
      }
    });
  };

  const logout = () => {
    localStorage.removeItem("ca_token");
    setToken(null);
    setLocation("/");
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isUserLoading || loginMutation.isPending || registerMutation.isPending,
        login: handleLogin,
        register: handleRegister,
        logout,
        isAuthenticated: !!user && !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
