import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, UserLoginInput, UserRegisterInput } from "@workspace/api-client-react";
import { useLogin, useRegister, useLogout, useGetMe } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: UserLoginInput) => Promise<void>;
  register: (data: UserRegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();
  
  const { data: meData, isLoading: meLoading, isError: meError } = useGetMe({
    query: {
      queryKey: ["me"],
      enabled: !!token,
      retry: false,
    }
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  useEffect(() => {
    if (meData) {
      setUser(meData);
      setIsLoading(false);
    } else if (meError || !token) {
      setUser(null);
      if (meError) {
        setToken(null);
      }
      setIsLoading(false);
    }
  }, [meData, meError, token]);

  const login = async (data: UserLoginInput) => {
    try {
      const res = await loginMutation.mutateAsync({ data });
      setToken(res.token);
      setUser(res.user);
      toast({ title: "Logged in successfully", description: "Welcome back to DriveEase!" });
      setLocation("/dashboard");
    } catch (err: any) {
      toast({ title: "Login failed", description: err.message || "Invalid credentials", variant: "destructive" });
      throw err;
    }
  };

  const registerFn = async (data: UserRegisterInput) => {
    try {
      const res = await registerMutation.mutateAsync({ data });
      setToken(res.token);
      setUser(res.user);
      toast({ title: "Registered successfully", description: "Welcome to DriveEase!" });
      setLocation("/dashboard");
    } catch (err: any) {
      toast({ title: "Registration failed", description: err.message || "Failed to register", variant: "destructive" });
      throw err;
    }
  };

  const logoutFn = async () => {
    try {
      if (token) {
        await logoutMutation.mutateAsync();
      }
    } catch (e) {}
    setToken(null);
    setUser(null);
    toast({ title: "Logged out", description: "You have been logged out successfully" });
    setLocation("/");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading: isLoading || (!!token && meLoading),
        login,
        register: registerFn,
        logout: logoutFn,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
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
