import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Leaf, LayoutDashboard, History, LineChart, Compass, Search, CircleDollarSign, TrendingUp, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const [location] = useLocation();
  
  const { data: user } = useQuery<{ name: string | null; username: string }>({
    queryKey: ['/api/user'],
  });

  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/transactions", label: "Transactions", icon: History },
    { path: "/insights", label: "Insights", icon: LineChart },
    { path: "/recommendations", label: "Recommendations", icon: Compass },
    { path: "/eco-search", label: "Eco Search", icon: Search },
    { path: "/rewards", label: "Eco Rewards", icon: CircleDollarSign },
    { path: "/investments", label: "Investments", icon: TrendingUp },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white shadow-md z-10">
      <div className="p-4 flex items-center border-b border-neutral-200">
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center mr-3">
          <Leaf className="text-white h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold font-heading text-primary">EcoFinance</h1>
      </div>
      
      <nav className="flex-1 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.path}>
              <Link href={item.path}>
                <a
                  aria-current={location === item.path ? "page" : undefined}
                  className={cn(
                    "flex items-center px-4 py-3 rounded-r-lg border-l-4 border-transparent",
                    location === item.path 
                      ? "text-primary bg-primary/10 border-primary font-medium"
                      : "text-neutral-600 hover:bg-neutral-100"
                  )}
                >
                  <item.icon className="mr-3 h-5 w-5 shrink-0" aria-hidden="true" />
                  {item.label}
                </a>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-neutral-200">
        <div className="flex items-center">
          <img 
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=80&q=80" 
            alt="User profile" 
            className="w-8 h-8 rounded-full mr-3"
          />
          <div>
            <p className="text-sm font-medium">{user?.name || "Account"}</p>
            <p className="text-xs text-neutral-600">{user?.username || ""}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
