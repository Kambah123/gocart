'use client'
import AdminNavbar from "./AdminNavbar"
import AdminSidebar from "./AdminSidebar"

// Authorization is enforced on the server in app/admin/layout.jsx (requireRole),
// so this shell only renders the chrome. It previously ran a client-side check
// that always returned true, which was misleading dead code.
const AdminLayout = ({ children }) => {
    return (
        <div className="flex flex-col h-screen">
            <AdminNavbar />
            <div className="flex flex-1 items-start h-full overflow-y-scroll no-scrollbar">
                <AdminSidebar />
                <div className="flex-1 h-full p-5 lg:pl-12 lg:pt-12 overflow-y-scroll">
                    {children}
                </div>
            </div>
        </div>
    )
}

export default AdminLayout
