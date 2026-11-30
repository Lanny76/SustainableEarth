import { LayoutDashboard, History, LineChart, CircleDollarSign, TrendingUp } from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export default function MobileNav() {
  const [location] = useLocation();
  
  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/transactions", label: "Transactions", icon: History },
    { path: "/insights", label: "Insights", icon: LineChart },
    { path: "/rewards", label: "Rewards", icon: CircleDollarSign },
    { path: "/investments", label: "Invest", icon: TrendingUp },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 z-10">
      <div className="flex justify-around">
        {navItems.map((item) => (
          <Link key={item.path} href={item.path}>
            <a aria-current={location === item.path ? "page" : undefined} className={cn(
              "flex flex-col items-center p-3",
              location === item.path ? "text-primary" : "text-neutral-600"
            )}>
              <item.icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs mt-1">{item.label}</span>
            </a>
          </Link>
        ))}
      </div>
    </nav>
  );
}
