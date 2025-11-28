'use client';

import { useEffect, useState } from 'react';
import { Timestamp, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig'; // Adjust to your path
import { getData, getUserByUid } from '@/lib/utils'; // Your Firestore fetcher
import Linker from '@/components/ui/linker';
import getUser from '@/lib/helpers2/getUser';
import getUserById from '@/lib/helpers2/getUserById';
import { ArrowLeftFromLine, ArrowRightFromLine } from 'lucide-react';


export default function ReportsPage() {
  const [reports, setReports] = useState<(IReports & { seen?: boolean })[] | null>(null);
  const [selectedReport, setSelectedReport] = useState<IReports | null>(null);
  const [selectedUser, setSelectedUser] = useState<IUser | null | undefined>(null);

  // console.log(reports?.map((report) =>report.uid))
  console.log(selectedUser)
  useEffect(() => {
    async function fetchReports() {
      const userReports = await getData<IReports>('userReports');

      const processed = userReports?.map((report) => ({
        ...report,
        createdAt:
          report.createdAt instanceof Timestamp
            ? report.createdAt
            : Timestamp.fromMillis(report.createdAt?.seconds * 1000 || Date.now()),
        seen: false,
      })) || [];

      setReports(processed);
    }

    fetchReports();
  }, []);

  const handleSelect = async (index: number) => {
    const updated = reports?.map((r, i) =>
      i === index ? { ...r, seen: true } : r
    ) || [];

    const report = updated[index];
    console.log(report.uid)
    setReports(updated);
    setSelectedReport(report);
    console.log(report.uid)
    try {
      const user = await getUserByUid(report.email);
      console.log('User from Firestore:', user); // ✅ Check this
      setSelectedUser(user);
    } catch (err) {
      console.error('Error fetching user:', err);
      setSelectedUser(null);
    }
  };


  const handleDelete = async (id: string) => {
    try {
      const confirm = window.confirm('Are you sure you want to delete this report?');
      if (!confirm) return;

      await deleteDoc(doc(db, 'userReports', id));
      setReports(prev => prev?.filter(report => report.id !== id) || null);
      setSelectedReport(null);
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const handleToggleResolved: any = async (id: string, currentStatus: boolean) => {
    try {
      const docRef = doc(db, 'userReports', id);
      await updateDoc(docRef, {
        resolved: !currentStatus,
      });

      setReports(prev =>
        prev?.map(report =>
          report.id === id ? { ...report, resolved: !currentStatus } : report
        ) || null
      );

      if (selectedReport?.id === id) {
        setSelectedReport({ ...selectedReport, resolved: !currentStatus });
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold">User Reports</h1>

      {reports === null ? (
        <p>Loading...</p>
      ) : reports.length === 0 ? (
        <p>No reports found.</p>
      ) : (
        <ul className=" flex justify-start items-start flex-row flex-wrap gap-5">
          {reports.map((report: any, index) => (
            <li
              key={report.id}
              onClick={() => handleSelect(index)}
              className={`
                border p-4 rounded-md cursor-pointer transition relative
                ${report.seen ? 'bg-gray-100 text-gray-600' : 'bg-blue-50 hover:bg-blue-100'}
              `}
            >
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold">{report.username ?? 'Anonymous'}</span>
                <span className="text-sm text-gray-500">
                  {report.createdAt.toDate().toLocaleString()}
                </span>
              </div>
              <p className="text-sm line-clamp-1">{report.message}</p>

              <div className="flex items-center justify-between mt-2">
                <span
                  className={`text-xs font-medium px-2 py-1 rounded
                    ${report.resolved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}
                  `}
                >
                  {report.resolved ? 'Resolved' : 'Pending'}
                </span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleResolved(report.id, report.resolved);
                  }}
                  className="text-xs text-indigo-600 hover:underline"
                >
                  {report.resolved ? 'Mark Unresolved' : 'Mark Resolved'}
                </button>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(report.id);
                }}
                className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-sm bg-blue-500 px-3 py-1 rounded"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Report Details */}
      {selectedReport && (
        <div className="border-t pt-6 space-y-2 text-sm">
          <h2 className="text-xl font-semibold mb-4">Report Details</h2>
          <p><span className="font-medium">UID:</span> {selectedReport.uid}</p>
          <p><span className="font-medium">Email:</span> {selectedReport.email || 'N/A'}</p>
          <p><span className="font-medium">Username:</span> {selectedReport.username || 'Anonymous'}</p>
          <p><span className="font-medium">Message:</span> {selectedReport.message}</p>
          <p><span className="font-medium">Created:</span> {selectedReport.createdAt.toDate().toLocaleString()}</p>
          <p>
            <span className="font-medium">Status:</span>{' '}
            <span
              className={`px-2 py-0.5 text-xs rounded 
                ${selectedReport.resolved ? 'bg-green-200 text-green-900' : 'bg-yellow-100 text-yellow-800'}`}
            >
              {selectedReport.resolved ? 'Resolved' : 'Pending'}
            </span>
          </p>

          <button
            onClick={() =>
              handleToggleResolved(selectedReport.id, selectedReport.resolved)
            }
            className="mt-2 px-3 py-1 text-sm rounded bg-indigo-100 text-indigo-800 hover:bg-indigo-200 transition"
          >
            {selectedReport.resolved ? 'Mark as Unresolved' : 'Mark as Resolved'}
          </button>
          {selectedUser?.id && (
            <div className="w-[200px] h-[30px] mt-4 text-blue-500 flex justify-around items-center ">
            <ArrowRightFromLine />
              <Linker
                href={`/admin/usermanagements/users/${selectedUser.id}`}
                className="text-red-600 hover:underline text-[1rem]"
              >
                Fix User reports
              </Linker>
              <ArrowLeftFromLine />
            </div>
          )}
        </div>
      )}
    </div>
  );
}


