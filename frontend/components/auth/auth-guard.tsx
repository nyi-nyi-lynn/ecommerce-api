"use client";
import Link from "next/link";
import { useEffect } from "react";
import { usePathname,useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
export function AuthGuard({children,admin=false,permission}:{children:React.ReactNode;admin?:boolean;permission?:string}){
 const {user,loading,hasPermission}=useAuth();const router=useRouter();const pathname=usePathname();
 const isAdminLogin=admin&&pathname==="/admin/login";
 const allowed=admin?Boolean(user&&user.role!=="CUSTOMER"&&(permission?hasPermission(permission):true)):Boolean(user);
 useEffect(()=>{if(!loading&&!user&&!isAdminLogin)router.replace(admin?`/admin/login?next=${encodeURIComponent(pathname)}`:`/login?next=${encodeURIComponent(pathname)}`)},[loading,user,router,admin,pathname,isAdminLogin]);
 if(isAdminLogin)return children;
 if(loading)return <div className="auth-guard-state">Checking your session…</div>;
 if(!user)return <div className="auth-guard-state">Redirecting to sign in…</div>;
 if(!allowed)return <main className="auth-guard-state"><h1>Access denied</h1><p>Your account does not have permission to open this page.</p><Link href="/">Return to storefront</Link></main>;
 return children;
}
