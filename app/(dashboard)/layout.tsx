import Link from "next/link";
import type {ReactNode} from "react";
import {getCurrentUser} from "../lib/auth";
import LogoutButton from "../logout-button";

export default async function DashboardLayout({
    children,
}:{
    children:ReactNode;

}) {
    const user = await getCurrentUser();
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
            <aside className="w-full border-b bg-white p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
                <Link href="/dashboard" className="text-2xl font-bold">
                    Receiptry
                </Link>

                <nav className="mt-8 space-y-2">
                    <Link href="/dashboard" className="block rounded-lg bg-slate-100 px-4 py-3 font-medium">
                        Documents
                    </Link>
                </nav>
            </aside>

           <div className="min-w-0 flex-1">
            <header className="flex items-cennter justify-between gap-4 border-b bg-white px-6 py-4">
                <div>
                    <h1 className="font-semibold">Invoice workspace</h1>
                    <p className="text-sm text-slate-500">
                        Manage and review your documents
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <span className="hidden text-sm sm:inline">
                        {user.email}
                    </span>
                    <LogoutButton />
                </div>
            </header>

            <main className="p-6">{children}</main>
           </div>
        </div>

    );
}
