import React, { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebaseCon";

// promote function (same as previously explained).
const promote = async (id: string, userType: "student" | "instructor" | "admin", setUsers: Function) => {
  await updateDoc(doc(db, "users", id), { role: userType });

  setUsers((prev: any) =>
    prev.map((u: any) =>
      u.id === id ? { ...u, role: userType } : u
    )
  );
};

export default function UserRoleManager({ user, setUsers }: { user: any, setUsers: Function }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>(user.role || "student");

  const handleConfirm = async () => {
    await promote(user.id, selectedRole as "student" | "instructor" | "admin", setUsers);
    setIsOpen(false);
  };

  return (
    <div>
      {/* Button to Open Modal */}
      <button onClick={() => setIsOpen(true)}>Change Role</button>

      {/* Modal (simple) */}
      {isOpen && (
        <div
          style={{ 
            position:'fixed',
            top:'0',
            left:'0',
            bottom:'0',
            right:'0',
            background:'rgba(0,0,0,0.5)', 
            display:'flex',
            alignItems:'center',
            justifyContent:'center'
          }}
        >
          <div style={{ background:'white', padding:'20px', borderRadius:'8px' }}>
            <h2>Change role for {user?.name}</h2>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
            >
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
            </select>

            <br /><br />
            <button onClick={handleConfirm}>
              Confirm
            </button>
            <button onClick={() => setIsOpen(false)}>Cancel</button>
          </div>
        </div>
      )}

    </div>
  )
}
